"""Install the vocabulary reverse proxy in the HTTPS block for zorrozou.online."""
import datetime
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

config = Path("/etc/nginx/sites-enabled/default").resolve()
snippet = Path("/etc/nginx/snippets/parallax-vocab.conf")
source = Path(__file__).with_name("vocab-location.conf").read_bytes()
directive = f"    include {snippet};"
original = config.read_bytes()
text = original.decode()
blocks = [
    match for match in re.finditer(r"(?ms)^server\s*\{.*?^\}", text)
    if re.search(r"(?m)^\s*listen\s+443\s+ssl\b", match[0]) and
    re.search(r"(?m)^\s*server_name\s+zorrozou\.online(?:\s+[^;]+)?;", match[0])
]
if len(blocks) != 1:
    raise SystemExit("Expected one HTTPS server for zorrozou.online")
match = blocks[0]
block = match[0]
if directive not in block:
    if re.search(r"(?m)^\s*location\s+(?:[=^~]+\s+)?/vocab(?:/|\s)", block):
        raise SystemExit("Review the existing vocabulary route before replacing it")
    block = block[:-1] + directive + "\n}"
updated = (text[:match.start()] + block + text[match.end():]).encode()
previous = snippet.read_bytes() if snippet.exists() else None
if updated == original and previous == source:
    print("Vocabulary route already installed")
    raise SystemExit(0)

backup = Path("/var/backups/parallax-site") / ("vocab-route-" + datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%S%fZ"))
backup.mkdir(mode=0o700, parents=True)
shutil.copy2(config, backup / "default")
if previous is not None:
    shutil.copy2(snippet, backup / snippet.name)

def replace(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as file:
        file.write(data)
        draft = Path(file.name)
    try:
        draft.chmod(path.stat().st_mode & 0o777 if path.exists() else 0o644)
        os.replace(draft, path)
    finally:
        draft.unlink(missing_ok=True)

def reload():
    subprocess.run(["/usr/sbin/nginx", "-t"], check=True)
    subprocess.run(["systemctl", "reload", "nginx"], check=True)

try:
    if config.read_bytes() != original:
        raise RuntimeError("The live Nginx configuration changed during installation")
    replace(snippet, source)
    replace(config, updated)
    reload()
    subprocess.run(["curl", "--noproxy", "*", "--fail", "--silent", "--show-error",
                    "--max-time", "12", "--retry", "3", "--retry-all-errors",
                    "--resolve", "zorrozou.online:443:127.0.0.1", "-o", "/dev/null",
                    "https://zorrozou.online/vocab/studio.css"], check=True)
except BaseException:
    replace(config, original)
    if previous is None:
        snippet.unlink(missing_ok=True)
    else:
        replace(snippet, previous)
    reload()
    raise
print("Installed vocabulary route. Backup", backup)
