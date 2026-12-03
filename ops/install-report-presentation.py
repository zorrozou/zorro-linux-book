"""Install the shared style on the legacy Weibo HTML aliases served by Nginx.

Run as root on the website host after publishing static/collection-ui. The
application and report bodies stay in their existing locations.
"""
from pathlib import Path
import argparse
import datetime
import re
import shutil
import subprocess
import tempfile

parser = argparse.ArgumentParser()
parser.add_argument('--with-site-404', action='store_true',
                    help='Use the published branded 404 for missing paths in the HTTPS blog root')
options = parser.parse_args()
config = Path('/etc/nginx/sites-enabled/default').resolve()
snippet = Path('/etc/nginx/snippets/parallax-report-presentation.conf')
source = Path(__file__).with_name('report-presentation.conf')
before = config.read_text()
directive = f'include {snippet};'

def decorate(match):
    block = match.group()
    return block if directive in block else block.replace('index index.html;', 'index index.html;\n        ' + directive)

result, count = re.subn(r'location /weibo-helper/\s*\{[^{}]*?alias /var/www/weibo-helper/;[^{}]*\}', decorate, before)
if not count:
    raise SystemExit('Could not locate Weibo helper alias')
# Prefer only the Weibo report subtree; unrelated /reports/ content keeps its own presentation.
locations = '''    location /reports/weibo/ {
        alias /var/www/reports/weibo/;
        index index.html;
        INCLUDE
    }
    location /weibo/ {
        try_files $uri $uri/ $uri.html =404;
        INCLUDE
    }
'''.replace('INCLUDE', directive)
if 'location /reports/weibo/' not in result and 'location /weibo/' not in result:
    if result.count('    location /reports/ {') != count:
        raise SystemExit('Unexpected report alias count')
    result = result.replace('    location /reports/ {', locations + '    location /reports/ {')
elif result.count(locations) != count:
    raise SystemExit('Existing custom Weibo locations require review')
if result.count(directive) != count * 3:
    raise SystemExit('Unexpected number of themed locations')
for name in ['reports.js', 'reports.css']:
    if not (Path('/var/www/zorro-linux-book/public/collection-ui') / name).is_file():
        raise SystemExit(f'Missing public presentation asset {name}')
if options.with_site_404:
    error_page = Path('/var/www/zorro-linux-book/public/404.html')
    if not error_page.is_file() or '视差手记' not in error_page.read_text():
        raise SystemExit('Publish the branded 404 before enabling its routing')
    servers = re.split(r'(?=^server\s*\{)', result, flags=re.M)
    hits = [i for i, block in enumerate(servers)
            if 'listen 443 ssl' in block and 'server_name zorrozou.online www.zorrozou.online;' in block]
    if len(hits) != 1:
        raise SystemExit('Expected one HTTPS primary blog server')
    block = servers[hits[0]]
    root_pattern = r'(location / \{\s*)(try_files \$uri \$uri/ \$uri\.html =404;)'
    if 'error_page 404 /404.html;' not in block:
        block, edits = re.subn(root_pattern, r'\1error_page 404 /404.html;\n        \2', block)
        if edits != 1:
            raise SystemExit('Unexpected blog root routing')
    servers[hits[0]] = block
    result = ''.join(servers)
if before == result and snippet.exists() and source.read_bytes() == snippet.read_bytes():
    raise SystemExit(0)
backup = Path('/var/backups/parallax-reports') / datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
backup.mkdir(parents=True, mode=0o700)
shutil.copy2(config, backup / 'nginx.conf')
if snippet.is_file():
    shutil.copy2(snippet, backup / 'report-presentation.conf')

def atomic_write(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        handle.write(data)
        staged = Path(handle.name)
    staged.chmod(path.stat().st_mode & 0o777 if path.exists() else 0o644)
    staged.replace(path)

try:
    atomic_write(snippet, source.read_bytes())
    atomic_write(config, result.encode())
    subprocess.run(['/usr/sbin/nginx', '-t'], check=True)
    subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
except BaseException:
    atomic_write(config, (backup / 'nginx.conf').read_bytes())
    if (backup / 'report-presentation.conf').exists():
        atomic_write(snippet, (backup / 'report-presentation.conf').read_bytes())
    else:
        snippet.unlink(missing_ok=True)
    subprocess.run(['/usr/sbin/nginx', '-t'], check=True)
    subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
    raise
print('Backup', backup)
