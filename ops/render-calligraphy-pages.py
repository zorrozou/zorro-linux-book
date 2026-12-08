#!/usr/bin/env python3
"""Build the browser-size pages for the calligraphy PDF reader."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess
import tempfile

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
GALLERY = ROOT / "static" / "calligraphy"


def render_book(book, source, workspace):
    slug = book["slug"]
    original = source / f"{slug}.pdf"
    if original.stat().st_size != book["bytes"]:
        raise ValueError(f"{original}: fetch the full original and verify its size in data/calligraphy.json")

    stage = workspace / slug
    stage.mkdir()
    command = ["pdftoppm", "-q", "-scale-to", "960", "-png"]
    if slug == "diamond-sutra":
        command.append("-gray")
    subprocess.run([*command, str(original), str(stage / "source")], check=True)
    scans = {int(path.stem.split("-")[-1]): path for path in stage.glob("source-*.png")}
    if set(scans) != set(range(1, book["pages"] + 1)):
        raise ValueError(f"{original}: rendered {len(scans)} pages, expected {book['pages']}")

    sizes = []
    for number, scan in sorted(scans.items()):
        output = stage / f"{number}.webp"
        with Image.open(scan) as image:
            image.save(output, "WEBP", quality=62, method=4)
        scan.unlink()
        sizes.append(output.stat().st_size)
    print(f"{slug}: {len(sizes)} pages, {sum(sizes):,} bytes", flush=True)
    return slug


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=GALLERY / "originals", help="directory with full PDFs")
    parser.add_argument("--jobs", type=int, default=3, help="number of simultaneous PDF conversions")
    options = parser.parse_args()
    books = json.loads((ROOT / "data" / "calligraphy.json").read_text(encoding="utf-8"))
    pdf_books = [book for book in books if "pages" in book]
    with tempfile.TemporaryDirectory(prefix=".calligraphy-pages-", dir=ROOT) as temporary:
        workspace = Path(temporary)
        with ThreadPoolExecutor(max_workers=options.jobs) as pool:
            slugs = list(pool.map(lambda book: render_book(book, options.source, workspace), pdf_books))
        for slug in slugs:
            target = GALLERY / "pages" / slug
            target.mkdir(parents=True, exist_ok=True)
            for page in (workspace / slug).glob("*.webp"):
                page.replace(target / page.name)


if __name__ == "__main__":
    main()
