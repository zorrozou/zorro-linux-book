"""Revalidate the observatory entry points while retaining long-lived texture caches."""
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from datetime import datetime, timezone

config = Path('/etc/nginx/sites-enabled/default').resolve()
original = config.read_text()
pattern = re.compile(r'(location /earth-sun-seasons/\s*\{\s*'
                     r'alias /var/www/earth-sun-seasons/;\s*index index.html;\s*expires )'
                     r'(?:1h|-1)(;\s*\})')
updated, count = pattern.subn(r'\g<1>-1\2', original)
if count != 1:
    raise SystemExit('Expected one seasons site in the HTTPS-only site configuration')


# The directory index is internally redirected to index.html. Revalidate the
# shell so a returning browser receives the matching, versioned module graph.
solar_index = """    location = /solar-system/index.html {
        alias /var/www/solar-system/index.html;
        expires -1;
    }
"""
if solar_index not in updated:
    anchor = '    location /solar-system/ {'
    if updated.count(anchor) != 1 or 'location = /solar-system/index.html' in updated:
        raise SystemExit('Review the existing solar simulator entry before updating cache policy')
    updated = updated.replace(anchor, solar_index + anchor, 1)


def write(text):
    with tempfile.NamedTemporaryFile(mode='w', dir=config.parent, delete=False) as handle:
        handle.write(text)
        temp = Path(handle.name)
    try:
        shutil.copymode(config, temp)
        os.replace(temp, config)
    finally:
        temp.unlink(missing_ok=True)


def reload_nginx():
    subprocess.run(['/usr/sbin/nginx', '-t'], check=True)
    subprocess.run(['systemctl', 'reload', 'nginx'], check=True)


def verify():
    import time
    for route, cache in [('solar-system/', 'no-cache'), ('solar-system/index.html', 'no-cache'),
                         ('earth-sun-seasons/', 'no-cache'), ('earth-sun-seasons/js/main.js', 'no-cache'),
                         ('earth-sun-seasons/textures/Moon_2k.jpg', 'max-age=2592000')]:
        for _ in range(10):
            headers = subprocess.check_output([
                'curl','--silent','--show-error','--fail','--head','--noproxy','*','--max-time','8',
                '--resolve','zorrozou.online:443:127.0.0.1',
                'https://zorrozou.online/'+route
            ], text=True).lower().splitlines()
            if 'cache-control: ' + cache in headers:
                break
            time.sleep(.2)
        else:
            raise RuntimeError('Unexpected Cache-Control for '+route)


if updated != original:
    backup_dir = Path('/var/backups/parallax-site') / datetime.now(timezone.utc).strftime('seasons-cache-%Y%m%dT%H%M%S%fZ')
    backup_dir.mkdir(mode=0o700, parents=True)
    shutil.copy2(config, backup_dir / 'default')
    if config.read_text() != original:
        raise SystemExit('Site configuration changed during installation')
    write(updated)
    try:
        reload_nginx()
        verify()
    except BaseException:
        write(original)
        reload_nginx()
        raise
    print('Updated observatory cache headers. Backup', backup_dir)
else:
    verify()
    print('Observatory cache headers verified')
