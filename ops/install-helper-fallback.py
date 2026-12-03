"""Connect the public Weibo helper to its read-only archive when the status API is offline."""
import datetime
import os
from pathlib import Path
import shutil
import tempfile

target = Path('/var/www/weibo-helper/index.html')
src = target.read_text()
asset = '/collection-ui/helper-status.js'
if asset in src:
    print('Already installed')
    raise SystemExit(0)
if not (Path('/var/www/zorro-linux-book/public') / asset.lstrip('/')).is_file():
    raise SystemExit('Publish the helper status asset first')
anchor = '<script>async function refreshStatus()'
start = 'refreshStatus();</script>'
if src.count(anchor) != 1 or src.count(start) != 1:
    raise SystemExit('Helper template changed; inspect the current status handler')
html = src.replace(anchor, f'<script src="{asset}"></script>' + anchor)
html = html.replace(start, 'refreshStatus().catch(window.showReportArchive);</script>')
backup = Path('/var/backups/parallax-reports') / datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ-helper')
backup.mkdir(parents=True, mode=0o700)
shutil.copy2(target, backup / 'index.html')
with tempfile.NamedTemporaryFile(dir=target.parent, delete=False, mode='w') as temp:
    temp.write(html)
path = Path(temp.name)
try:
    st = target.stat()
    os.chown(path, st.st_uid, st.st_gid)
    shutil.copymode(target, path)
    os.replace(path, target)
finally:
    path.unlink(missing_ok=True)
print('Installed. Backup', backup)
