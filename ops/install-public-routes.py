#!/usr/bin/env python3
"""Install the main virtual host's redirects, retirement routes and cache policy."""

from datetime import datetime, timezone
import os
from pathlib import Path
import shutil
import subprocess
import tempfile


DEFAULT_SITE = Path("/etc/nginx/sites-enabled/default").resolve()
MAIN_SITE = Path("/etc/nginx/snippets/parallax-main-site.conf")
SITE = MAIN_SITE if f"include {MAIN_SITE};" in DEFAULT_SITE.read_text() else DEFAULT_SITE
SNIPPET = Path("/etc/nginx/snippets/parallax-public-routes.conf")
ROOT_LINE = "    root /var/www/zorro-linux-book/public;\n"
INCLUDE = f"    include {SNIPPET};\n"
INSERT_BEFORE = "    location / {\n"
RETIRED = ("/weibo-helper/", "/reports/weibo/", "/weibo/")


def load_candidate(current):
    if current.count(ROOT_LINE) != 1:
        raise RuntimeError("Expected exactly one Parallax virtual host")
    if INCLUDE in current:
        return current
    for route in RETIRED:
        start = current.index(f"    location {route} {{\n")
        end = current.index("\n    }\n", start) + len("\n    }\n")
        current = current[:start] + current[end:]
    insert_at = current.index(INSERT_BEFORE, current.index(ROOT_LINE))
    return current[:insert_at] + INCLUDE + current[insert_at:]


def write_atomically(target, content):
    with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as temp:
        pending = Path(temp.name)
        temp.write(content)
    try:
        pending.chmod(target.stat().st_mode & 0o777 if target.exists() else 0o644)
        os.replace(pending, target)
    finally:
        pending.unlink(missing_ok=True)


def nginx(*args):
    subprocess.run(args, check=True)


def main():
    original_site = SITE.read_bytes()
    original_snippet = SNIPPET.read_bytes() if SNIPPET.exists() else None
    candidate = load_candidate(original_site.decode()).encode()
    rules = Path(__file__).with_name("public-routes.conf").read_bytes()
    if original_site == candidate and original_snippet == rules:
        print("Public routes already installed")
        return
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    backup = Path("/var/backups/parallax-site-routes") / stamp
    backup.mkdir(parents=True, mode=0o700)
    shutil.copy2(SITE, backup / SITE.name)
    if original_snippet is not None:
        shutil.copy2(SNIPPET, backup / SNIPPET.name)
    try:
        write_atomically(SNIPPET, rules)
        if original_site != candidate:
            write_atomically(SITE, candidate)
        nginx("nginx", "-t")
        nginx("nginx", "-s", "reload")
    except BaseException:
        if original_site != candidate:
            write_atomically(SITE, original_site)
        if original_snippet is not None:
            write_atomically(SNIPPET, original_snippet)
        else:
            SNIPPET.unlink(missing_ok=True)
        nginx("nginx", "-t")
        nginx("nginx", "-s", "reload")
        raise
    print(f"Installed public routes; previous configuration: {backup}")


if __name__ == "__main__":
    main()
