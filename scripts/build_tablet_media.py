"""Builds the lighter photos used in the tablet flipbook, Collection and Fabrics pages (public/tablet-media).

Run after adding or replacing a catalogue photo or fabric swatch: python3 scripts/build_tablet_media.py
Requires Pillow. A photo with no tablet copy falls back to the original.
"""
import io
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/tablet-media"
MAX_SIDE = 1200
SWATCH_MAX_SIDE = 800


def jobs():
    for src in sorted((ROOT / "public/catalogue-media").glob("*.jpg")):
        yield src, OUT / "catalogue-media" / src.name, MAX_SIDE
    swatches = ROOT / "public/assets/fabric-swatches"
    for src in sorted(swatches.glob("*/*.jpg")):
        yield src, OUT / "fabric-swatches" / src.relative_to(swatches), SWATCH_MAX_SIDE
    # Illustrations and hero shots: the same set that has phone copies
    for folder, src_dir in (("atelier", "src/assets/images"), ("aistudio", "public/assets/aistudio")):
        for phone in sorted((ROOT / "public/mobile-media" / folder).glob("*.jpg")):
            yield ROOT / src_dir / phone.name, OUT / folder / phone.name, MAX_SIDE


def convert(job):
    src, dest, max_side = job
    with Image.open(src) as im:
        icc = im.info.get("icc_profile")
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=82, optimize=True, progressive=True, icc_profile=icc)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(buf.getvalue())


if __name__ == "__main__":
    todo = list(jobs())
    with ThreadPoolExecutor() as pool:
        list(pool.map(convert, todo))
    print(f"{len(todo)} photos written to {OUT.relative_to(ROOT)}")
