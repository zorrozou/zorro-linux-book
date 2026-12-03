"""Serve the site over TLS and retain HTTP access for ACME challenges."""
from datetime import datetime, timezone
from pathlib import Path
import fcntl
import os
import re
import shutil
import subprocess
import tempfile
import time

sources = Path(__file__).resolve().parent
conf = Path("/etc/nginx/conf.d")
tls = conf / "vocab-ip-https.conf"
plain = conf / "parallax-ip-http.conf"
site = Path("/etc/nginx/sites-enabled/default").resolve()
snippet = Path("/etc/nginx/snippets/parallax-ip-entry.conf")
include = f"    include {snippet};"
backups = Path("/var/backups/parallax-site")

def write(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
        staging = Path(f.name)
    try:
        staging.chmod(path.stat().st_mode & 0o777 if path.exists() else 0o644)
        os.replace(staging, path)
    finally:
        staging.unlink(missing_ok=True)

def reload_nginx():
    subprocess.run(["/usr/sbin/nginx", "-t"], check=True)
    subprocess.run(["systemctl", "reload", "nginx"], check=True)

def migrate_http(text):
    # Preserve all TLS blocks verbatim. The versioned file takes ownership of port 80.
    pattern = re.compile(r"(?ms)^(?:#[^\n]*\n)*server[ \t]*\{.*?^\}")
    legacy_names = {"zorrozou.online www.zorrozou.online", "blog.zorrozou.online", "_"}
    seen = set()

    def migrate(match):
        block = match[0]
        if not re.search(r"(?m)^\s*listen\s+80(?:\s|;)", block):
            return block
        name = re.search(r"(?m)^\s*server_name\s+([^;]+);", block)
        if not name or name[1] not in legacy_names or name[1] in seen:
            raise ValueError("Unexpected HTTP virtual host in sites-enabled/default")
        if re.search(r"(?m)^\s*listen\s+(?!80[ ;])", block):
            raise ValueError("HTTP virtual host also binds another port")
        seen.add(name[1])
        return ""

    updated = pattern.sub(migrate, text)
    if seen and seen != legacy_names:
        raise ValueError("Incomplete legacy HTTP configuration")
    return updated


def probe(url, expected, location="", method="GET"):
    from urllib.parse import urlsplit
    target = urlsplit(url)
    port = 443 if target.scheme == "https" else 80
    args = ["curl", "--noproxy", "*", "--silent", "--show-error", "--max-time", "8",
            "--resolve", f"{target.hostname}:{port}:127.0.0.1", "--output", "/dev/null",
            "--write-out", "%{http_code} %{redirect_url}", "--request", method, url]
    for i in range(7):
        result = subprocess.run(args, capture_output=True, text=True)
        if result.returncode == 0 and result.stdout == f"{expected} {location}":
            return
        if i < 6:
            time.sleep(.25)
    raise RuntimeError(f"Unexpected response for {method} {url}: {result.stdout}")


def verify():
    domain = "https://zorrozou.online"
    ip = "https://175.27.210.206"
    for host in ("zorrozou.online", "www.zorrozou.online", "blog.zorrozou.online",
                 "175.27.210.206", "unmatched.invalid"):
        source = "http://" + host
        app = ip if host == "175.27.210.206" else domain
        for path in ("/", "/posts/?topic=test", "/solar-system/", "/home-orbit/type/han-v1.css"):
            probe(source + path, 308, domain + path)
        probe(source + "/vocab/?next=read", 308, app + "/vocab/?next=read")
        probe(source + "/vocab/api/https-route-check", 308, app + "/vocab/api/https-route-check", "POST")
        probe(source + "/.well-known/acme-challenge/https-route-check-missing", 404)
    probe(ip + "/posts/?topic=test", 308, domain + "/posts/?topic=test")
    for source in (domain, ip):
        probe(source + "/vocab/", 200)
        probe(source + "/home-orbit/type/han-v1.css", 200)
    probe(domain + "/", 200)


def install():
    if not Path("/etc/nginx/snippets/parallax-vocab.conf").is_file():
        raise SystemExit("Install the main domain vocabulary route first")
    original = tls.read_text()
    if original.count("server_name 175.27.210.206;") != 1 or "listen 443 ssl" not in original:
        raise SystemExit("Unexpected IP HTTPS virtual host")
    if include in original:
        updated = original
    else:
        block = re.compile(r"(?ms)^    location /vocab/ \{\n.*?^    \}\n    location / \{\n.*?^    \}$")
        matches = list(block.finditer(original))
        if len(matches) != 1 or original.count("    location ") != 2 or "proxy_pass http://127.0.0.1:8000/;" not in matches[0][0] or "proxy_pass http://127.0.0.1:80;" not in matches[0][0]:
            raise SystemExit("Review the existing IP routing before replacing it")
        updated = block.sub(include, original, count=1)
    new = {snippet: (sources / "ip-entry.conf").read_bytes(),
           plain: (sources / "ip-entry-http.conf").read_bytes(), tls: updated.encode(),
           site: migrate_http(site.read_text()).encode()}
    prior = {p: p.read_bytes() if p.is_file() else None for p in new}
    changed = [p for p in new if new[p] != prior[p]]
    if not changed:
        verify()
        print("HTTPS entry already installed and verified")
        return
    tag = datetime.now(timezone.utc).strftime("ip-entry-%Y%m%dT%H%M%S%fZ")
    backup = backups / tag
    backup.mkdir(mode=0o700)
    for p in changed:
        if prior[p] is not None:
            shutil.copy2(p, backup / p.name)
    written = []
    try:
        for p in changed:
            if (p.read_bytes() if p.exists() else None) != prior[p]:
                raise RuntimeError("Configuration changed during installation")
            write(p, new[p])
            written.append(p)
        reload_nginx()
        verify()
    except BaseException:
        for p in reversed(written):
            if prior[p] is None:
                p.unlink(missing_ok=True)
            else:
                write(p, prior[p])
        reload_nginx()
        raise
    print("Installed and verified HTTPS-only application routes. Backup", backup)

if __name__ == "__main__":
    backups.mkdir(mode=0o700, exist_ok=True)
    with (backups / "ip-entry.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        install()
