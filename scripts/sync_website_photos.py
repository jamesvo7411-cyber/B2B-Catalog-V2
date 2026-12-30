"""Compares the catalogue's product photos with dtuniforms.com and copies over the ones you approve.

1. python scripts/sync_website_photos.py
   Changes no photos. Writes website-sync/report.html; open it, pick photos, copy the command it builds.
2. python scripts/sync_website_photos.py --apply "MLPA28:hero=6971"
   Downloads the picked photos, makes their phone and tablet copies and updates productStudioAssets.ts.
3. python scripts/sync_website_photos.py --reviewed
   Remembers everything now on the website, so the next report marks only later additions as new.

Requires Pillow. Uses the website's public pages only, so it needs no login and never changes the website.
"""
import argparse
import html
import io
import json
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, urlsplit

from PIL import Image

from build_tablet_media import MAX_SIDE, OUT as TABLET, ROOT, convert

SITE = "https://dtuniforms.com"
PHOTOS = ROOT / "public/catalogue-media"
PHONE = ROOT / "public/mobile-media/catalogue-media"
PHONE_MAX_SIDE = 640
GARMENTS_TS = ROOT / "src/data/garments.ts"
STUDIO_TS = ROOT / "src/data/productStudioAssets.ts"
SEEN = ROOT / "scripts/website_photos_seen.json"
REPORT = ROOT / "website-sync/report.html"

SLOTS = {"hero": "Hero", "pocket": "Closeup1", "seam": "Closeup2", "custom": "Closeup3", "fabric": "Fabric"}
LABELS = {"hero": "Main photo", "pocket": "Close-up 1", "seam": "Close-up 2", "custom": "Close-up 3", "fabric": "Fabric"}
# Copies of one photo score about 1.0, different photos of one garment well below
SAME_PHOTO = 0.97


def fetch(url):
    if urlsplit(url).scheme != "https" or urlsplit(url).hostname != urlsplit(SITE).hostname:
        raise ValueError(f"Refusing to download from outside {SITE}: {url}")
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (catalogue photo sync)"})
    with urllib.request.urlopen(request, timeout=40) as response:
        return response.read()


# --- Website -----------------------------------------------------------------

def website_products():
    products, page = [], 1
    while True:
        batch = json.loads(fetch(f"{SITE}/wp-json/wc/store/v1/products?per_page=100&page={page}"))
        products += batch
        if len(batch) < 100:
            return products
        page += 1


def product_for(sku, products):
    # The website has no SKU field filled in; the style code is part of the product name
    code = re.compile(rf"(?<![\w-]){re.escape(sku)}(?![\w-])", re.I)
    return next((p for p in products if code.search(html.unescape(p["name"]))), None)


def small_version(srcset, fallback):
    match = re.search(r"(\S+) 768w", srcset or "")
    return match[1] if match else fallback


def website_photos(product):
    """Every photo of a product, from its gallery and from its colour options."""
    photos = {i["id"]: {"id": i["id"], "url": i["src"], "small": small_version(i.get("srcset"), i["src"]), "colour": ""}
              for i in product["images"]}
    page = fetch(product["permalink"]).decode("utf-8", "replace")
    found = re.search(r'data-product_variations="([^"]+)"', page)
    # WooCommerce writes "false" here when a product has too many options to list
    for option in (json.loads(html.unescape(found[1])) or []) if found else []:
        colour = (option.get("attributes") or {}).get("attribute_pa_color", "")
        main = {**(option.get("image") or {}), "image_id": option.get("image_id")}
        for image in [main, *(option.get("variation_gallery_images") or [])]:
            image_id, url = image.get("image_id"), image.get("full_src") or image.get("url")
            if not image_id or not url:
                continue
            photo = photos.setdefault(int(image_id), {
                "id": int(image_id), "url": url, "colour": "",
                "small": small_version(image.get("srcset"), image.get("src") or url)})
            photo["colour"] = photo["colour"] or colour
    return list(photos.values())


# --- Catalogue ---------------------------------------------------------------

def catalogue_skus():
    return list(dict.fromkeys(re.findall(r"^    sku: '([^']+)'", GARMENTS_TS.read_text(encoding="utf-8"), re.M)))


def entry_pattern(sku):
    return re.compile(rf"^  '?{re.escape(sku)}'?: \{{\n(.*?)^  \}},\n", re.M | re.S)


def catalogue_files(sku, studio_ts):
    """{slot: file name} from productStudioAssets.ts."""
    entry = entry_pattern(sku).search(studio_ts)
    pairs = re.findall(r"(heroFile|pocket|seam|custom|fabricFile): '([^']+)'", entry[1]) if entry else []
    return {key.removesuffix("File"): name for key, name in pairs}


def with_files(studio_ts, sku, files):
    key = sku if re.fullmatch(r"[A-Za-z_]\w*", sku) else f"'{sku}'"
    details = "".join(f"      {slot}: '{files[slot]}',\n" for slot in ("pocket", "seam", "custom") if slot in files)
    lines = [f"  {key}: {{\n"]
    if "hero" in files:
        lines.append(f"    heroFile: '{files['hero']}',\n")
    lines.append(f"    detailFiles: {{\n{details}    }},\n" if details else "    detailFiles: {},\n")
    if "fabric" in files:
        lines.append(f"    fabricFile: '{files['fabric']}',\n")
    entry = "".join(lines) + "  },\n"
    if entry_pattern(sku).search(studio_ts):
        return entry_pattern(sku).sub(lambda _: entry, studio_ts, count=1)
    head, end, tail = studio_ts.rpartition("};")
    return head + entry + end + tail


# --- Comparing ---------------------------------------------------------------

def fingerprint(image):
    data = image.convert("RGB").resize((16, 16), Image.Resampling.BILINEAR).tobytes()
    mean = sum(data) / len(data)
    spread = (sum((v - mean) ** 2 for v in data) / len(data)) ** 0.5 or 1
    return [(v - mean) / spread for v in data]


def likeness(a, b):
    return sum(x * y for x, y in zip(a, b)) / len(a)


def website_fingerprint(photo):
    try:
        return fingerprint(Image.open(io.BytesIO(fetch(photo["small"]))))
    except Exception as error:
        print(f"  Could not read {photo['small']}: {error}", file=sys.stderr)
        return None


def compare(skus, products):
    studio_ts = STUDIO_TS.read_text(encoding="utf-8")
    matched = {sku: product for sku in skus if (product := product_for(sku, products))}
    with ThreadPoolExecutor(6) as pool:
        photos = dict(zip(matched, pool.map(website_photos, matched.values())))
        unique = {p["id"]: p for group in photos.values() for p in group}
        prints = dict(zip(unique, pool.map(website_fingerprint, unique.values())))

    styles = []
    for sku in skus:
        slots, used = [], set()
        for slot, name in catalogue_files(sku, studio_ts).items():
            path = PHOTOS / name
            if not path.exists():
                slots.append({"slot": slot, "file": None, "match": None})
                continue
            with Image.open(path) as image:
                own = fingerprint(image)
            scored = [(likeness(own, prints[p["id"]]), p["id"]) for p in photos.get(sku, []) if prints[p["id"]]]
            score, photo_id = max(scored, default=(0, None))
            match = photo_id if score >= SAME_PHOTO else None
            used.add(match)
            slots.append({"slot": slot, "file": name, "match": match})
        if not any(s["slot"] == "hero" for s in slots):
            slots.insert(0, {"slot": "hero", "file": None, "match": None})
        styles.append({
            "sku": sku, "on_site": sku in matched, "slots": slots,
            "link": matched[sku]["permalink"] if sku in matched else "",
            "others": [p for p in photos.get(sku, []) if p["id"] not in used],
            "all_ids": sorted(p["id"] for p in photos.get(sku, [])),
        })
    matched_ids = {p["id"] for p in matched.values()}
    extra = [p for p in products if p["id"] not in matched_ids]
    return styles, extra


# --- Remembering what was already reviewed -----------------------------------

def load_seen():
    return json.loads(SEEN.read_text(encoding="utf-8")) if SEEN.exists() else None


def save_seen(styles, extra):
    SEEN.write_text(json.dumps({
        "photos": {s["sku"]: s["all_ids"] for s in styles if s["on_site"]},
        "other_products": sorted(p["id"] for p in extra),
    }, indent=1) + "\n", encoding="utf-8", newline="\n")


# --- Report ------------------------------------------------------------------

STYLE = """
body{font:15px/1.5 system-ui,sans-serif;margin:0 auto;max-width:1180px;padding:32px 24px 130px;color:#171715;background:#fff}
h1{font-size:26px;margin:0 0 4px}h2{font-size:19px;margin:40px 0 8px}p{margin:6px 0;max-width:75ch}
.style{border-top:1px solid #ddd9d0;padding:18px 0}.style h3{margin:0 0 8px;font-size:16px}.style h3 a{font-weight:400;font-size:13px;margin-left:8px}
.row{display:flex;flex-wrap:wrap;gap:12px}.photo{width:150px;font-size:12px}
.photo img,.none{width:150px;height:150px;object-fit:cover;background:#f1f0ec;display:block}.none{display:grid;place-items:center;color:#6b6860}
.photo select{width:100%;margin-top:4px;font:inherit;padding:5px}.picked img{outline:3px solid #171715}
.label{font-weight:600;margin:12px 0 6px;font-size:13px}.warn{color:#a33a12;font-weight:600}.new{color:#0b6b43;font-weight:600}
details{margin-top:10px}summary{cursor:pointer}
#bar{position:fixed;inset:auto 0 0 0;background:#171715;color:#fff;padding:14px 24px;display:flex;gap:14px;align-items:center}
#bar code{flex:1;overflow:auto;white-space:nowrap;font-size:13px}#bar button{font:inherit;padding:8px 16px;cursor:pointer}
"""

SCRIPT = """
const base='python scripts/sync_website_photos.py',code=document.querySelector('#bar code'),button=document.querySelector('#bar button');
const selects=[...document.querySelectorAll('select')];
function update(){
  const picks=selects.filter(s=>s.value).map(s=>`${s.dataset.sku}:${s.value}=${s.dataset.id}`);
  selects.forEach(s=>s.closest('.photo').classList.toggle('picked',!!s.value));
  code.textContent=picks.length?`${base} --apply ${picks.map(p=>`"${p}"`).join(' ')}`:'Pick a photo above to build the command';
  button.disabled=!picks.length;
}
selects.forEach(s=>s.addEventListener('change',()=>{
  if(s.value)selects.forEach(o=>{if(o!==s&&o.dataset.sku===s.dataset.sku&&o.value===s.value)o.value=''});
  update();
}));
button.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(code.textContent);button.textContent='Copied'}
  catch{getSelection().selectAllChildren(code);button.textContent='Press Ctrl+C'}
  setTimeout(()=>button.textContent='Copy command',1600);
});
update();
"""


def website_card(sku, photo, is_new):
    options = "".join(f'<option value="{slot}">{LABELS[slot]}</option>' for slot in SLOTS if slot != "fabric")
    note = f'<span class="new">New</span> ' if is_new else ""
    colour = html.escape(photo["colour"].replace("-", " "))
    return (f'<div class="photo"><a href="{html.escape(photo["url"])}" target="_blank" rel="noopener">'
            f'<img loading="lazy" src="{html.escape(photo["small"])}" alt="{sku} website photo {photo["id"]}"></a>'
            f'{note}{colour or "&nbsp;"}'
            f'<select data-sku="{sku}" data-id="{photo["id"]}" aria-label="Use photo {photo["id"]} for {sku} as">'
            f'<option value="">Don\'t use</option>{options}</select></div>')


def style_block(style, new_ids):
    sku = html.escape(style["sku"])
    cards = []
    for slot in style["slots"]:
        if slot["file"]:
            picture = f'<img loading="lazy" src="../public/tablet-media/catalogue-media/{quote(slot["file"])}" alt="">'
            status = "" if slot["match"] or not style["on_site"] else '<br><span class="warn">Not found on website</span>'
        else:
            picture, status = '<div class="none">No photo</div>', '<br><span class="warn">Missing</span>'
        cards.append(f'<div class="photo">{picture}{LABELS[slot["slot"]]}{status}</div>')
    others = sorted(style["others"], key=lambda p: p["id"] not in new_ids)
    link = f'<a href="{html.escape(style["link"])}" target="_blank" rel="noopener">View on website</a>' if style["link"] else ""
    website = "".join(website_card(sku, p, p["id"] in new_ids) for p in others)
    website = (f'<details{" open" if needs_attention(style, new_ids) else ""}><summary>{len(others)} other website photos</summary>'
               f'<div class="row" style="margin-top:10px">{website}</div></details>') if others else ""
    return (f'<section class="style"><h3>{sku}{link}</h3><div class="label">In the catalogue now</div>'
            f'<div class="row">{"".join(cards)}</div>{website}</section>')


def needs_attention(style, new_ids):
    return style["on_site"] and (any(not s["match"] for s in style["slots"]) or
                                 any(p["id"] in new_ids for p in style["others"]))


def write_report(styles, extra, seen):
    new_ids = set()
    if seen:
        for style in styles:
            new_ids |= set(style["all_ids"]) - set(seen["photos"].get(style["sku"], []))
    attention = [s for s in styles if needs_attention(s, new_ids)]
    in_step = [s for s in styles if s["on_site"] and s not in attention]
    absent = [s for s in styles if not s["on_site"]]
    known = set(seen["other_products"]) if seen else {p["id"] for p in extra}

    def section(title, note, group):
        blocks = "".join(style_block(s, new_ids) for s in group) or "<p>None.</p>"
        return f"<h2>{title} ({len(group)})</h2><p>{note}</p>{blocks}"

    absent_items = "".join(
        f'<li>{html.escape(s["sku"])}{"" if any(x["file"] for x in s["slots"]) else " (no photo in the catalogue)"}</li>'
        for s in absent)
    extra_items = "".join(
        f'<li><a href="{html.escape(p["permalink"])}" target="_blank" rel="noopener">{html.escape(html.unescape(p["name"]))}</a>'
        f'{"" if p["id"] in known else " <span class=new>New</span>"}</li>' for p in extra)
    REPORT.parent.mkdir(exist_ok=True)
    REPORT.write_text(
        f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        f"<title>Website photo sync</title><style>{STYLE}</style><h1>Website photo sync</h1>"
        "<p>Nothing has been changed. Choose where to use a website photo, then copy the command at the bottom "
        "and run it in the project folder. A pick replaces the photo now in that place.</p>"
        + section("Needs a look", "A photo is missing, is no longer on the website, or the website has new ones.", attention)
        + section("Matches the website", "Every catalogue photo is also on the website.", in_step)
        + f"<h2>Styles not on the website ({len(absent)})</h2><ul>{absent_items}</ul>"
        + f"<h2>Website products not in the catalogue ({len(extra)})</h2><ul>{extra_items}</ul>"
        + f'<div id="bar"><code></code><button type="button">Copy command</button></div><script>{SCRIPT}</script></html>',
        encoding="utf-8")

    print(f"{len(in_step)} styles match the website, {len(attention)} need a look, {len(absent)} are not on the website.")
    for style in attention:
        reasons = [f"{LABELS[s['slot']]} {'not found on website' if s['file'] else 'missing'}"
                   for s in style["slots"] if not s["match"]]
        count = sum(p["id"] in new_ids for p in style["others"])
        if count:
            reasons.append(f"{count} new website photo(s)")
        print(f"  {style['sku']}: {', '.join(reasons)}")
    print(f"Report: {REPORT.relative_to(ROOT).as_posix()}")


# --- Applying ----------------------------------------------------------------

def parse_pick(text, skus):
    match = re.fullmatch(r"(.+):(\w+)=(\d+)", text)
    if not match or match[1] not in skus or match[2] not in SLOTS:
        sys.exit(f'Cannot read "{text}". Expected STYLE:place=photo number, e.g. MLPA28:hero=6971')
    return match[1], match[2], int(match[3])


def apply(picks, skus):
    picks = [parse_pick(p, skus) for p in picks]
    if len({(sku, slot) for sku, slot, _ in picks}) != len(picks):
        sys.exit("The same place was picked twice for one style.")
    products = website_products()
    # Download and check everything first, so a failure leaves the catalogue untouched
    photos, downloads = {}, []
    for sku, slot, photo_id in picks:
        if sku not in photos:
            product = product_for(sku, products)
            if not product:
                sys.exit(f"{sku} is not on the website.")
            photos[sku] = {p["id"]: p for p in website_photos(product)}
        if photo_id not in photos[sku]:
            sys.exit(f"Photo {photo_id} is no longer on the website for {sku}. Run the report again.")
        data = fetch(photos[sku][photo_id]["url"])
        with Image.open(io.BytesIO(data)) as image:
            image.load()
            if image.format != "JPEG":
                buffer = io.BytesIO()
                image.convert("RGB").save(buffer, "JPEG", quality=90, optimize=True)
                data = buffer.getvalue()
        downloads.append((sku, slot, data))

    raw = STUDIO_TS.read_bytes().decode("utf-8")
    studio_ts = raw.replace("\r\n", "\n")
    hero_crops = GARMENTS_TS.read_text(encoding="utf-8").partition("DEFAULT_HERO_CROPS")[2].partition("\n};")[0]
    for sku, slot, data in downloads:
        files = catalogue_files(sku, studio_ts)
        name = files.setdefault(slot, f"{sku} {SLOTS[slot]}.jpg")
        (PHOTOS / name).write_bytes(data)
        convert((PHOTOS / name, TABLET / "catalogue-media" / name, MAX_SIDE))
        convert((PHOTOS / name, PHONE / name, PHONE_MAX_SIDE))
        studio_ts = with_files(studio_ts, sku, files)
        print(f"{sku}: {LABELS[slot]} updated ({name})")
        if slot == "hero" and re.search(rf"^  '?{re.escape(sku)}'?:", hero_crops, re.M):
            print(f"  Check its framing: {sku} has a saved crop in DEFAULT_HERO_CROPS (src/data/garments.ts).")
    STUDIO_TS.write_bytes((studio_ts.replace("\n", "\r\n") if "\r\n" in raw else studio_ts).encode("utf-8"))


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description="Compare catalogue photos with dtuniforms.com and copy approved ones.")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--apply", nargs="+", metavar="STYLE:place=photo")
    mode.add_argument("--reviewed", action="store_true", help="stop marking what is on the website now as new")
    args = parser.parse_args()
    skus = catalogue_skus()
    if args.apply:
        apply(args.apply, skus)
        return
    styles, extra = compare(skus, website_products())
    seen = load_seen()
    if args.reviewed:
        save_seen(styles, extra)
        print("Remembered. The next report marks only later additions as new.")
        return
    write_report(styles, extra, seen)
    if seen is None:
        save_seen(styles, extra)


if __name__ == "__main__":
    main()
