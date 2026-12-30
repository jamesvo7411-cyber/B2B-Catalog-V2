"""Builds the ~1200px photos that tablets use in the flipbook (public/tablet-media).

Run after adding or replacing a catalogue photo: python3 scripts/build_tablet_media.py
Requires Pillow. A photo with no tablet copy falls back to the original in MediaPlate.
"""
import io
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/tablet-media"
MAX_SIDE = 1200


def jobs():
    for src in sorted((ROOT / "public/catalogue-media").glob("*.jpg")):
        yield src, OUT / "catalogue-media" / src.name
    # Illustrations and hero shots: the same set that has phone copies
    for folder, src_dir in (("atelier", "src/assets/images"), ("aistudio", "public/assets/aistudio")):
        for phone in sorted((ROOT / "public/mobile-media" / folder).glob("*.jpg")):
            yield ROOT / src_dir / phone.name, OUT / folder / phone.name


def convert(job):
    src, dest = job
    with Image.open(src) as im:
        icc = im.info.get("icc_profile")
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=82, optimize=True, progressive=True, icc_profile=icc)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(buf.getvalue())


if __name__ == "__main__":
    todo = list(jobs())
    with ThreadPoolExecutor() as pool:
        list(pool.map(convert, todo))
    print(f"{len(todo)} photos written to {OUT.relative_to(ROOT)}")
