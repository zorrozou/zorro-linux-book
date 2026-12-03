"""Give the public IP and canonical site a shared entry, retaining the IP certificate."""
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

def probe(url, expected, location=""):
    args = ["curl", "--noproxy", "*", "--silent", "--show-error", "--max-time", "8",
            "--resolve", "175.27.210.206:443:127.0.0.1",
            "--resolve", "175.27.210.206:80:127.0.0.1", "--output", "/dev/null",
            "--write-out", "%{http_code} %{redirect_url}", url]
    for i in range(7):
        result = subprocess.run(args, capture_output=True, text=True)
        if result.returncode == 0 and result.stdout == f"{expected} {location}":
            return
        if i < 6:
            time.sleep(.25)
    raise RuntimeError(f"Unexpected response for {url}: {result.stdout}")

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
           plain: (sources / "ip-entry-http.conf").read_bytes(), tls: updated.encode()}
    prior = {p: p.read_bytes() if p.is_file() else None for p in new}
    changed = [p for p in new if new[p] != prior[p]]
    if not changed:
        print("IP entry already installed")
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
        for scheme in ("http", "https"):
            source = scheme + "://175.27.210.206"
            probe(source + "/", 308, "https://zorrozou.online/")
            probe(source + "/posts/?topic=test", 308, "https://zorrozou.online/posts/?topic=test")
            probe(source + "/vocab/", 200)
        probe("https://175.27.210.206/home-orbit/type/han-v1.css", 200)
    except BaseException:
        for p in reversed(written):
            if prior[p] is None:
                p.unlink(missing_ok=True)
            else:
                write(p, prior[p])
        reload_nginx()
        raise
    print("Installed public IP entry. Backup", backup)

if __name__ == "__main__":
    backups.mkdir(mode=0o700, exist_ok=True)
    with (backups / "ip-entry.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        install()
