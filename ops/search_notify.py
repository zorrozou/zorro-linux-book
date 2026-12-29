"""Notify only updated, public HTML pages after a verified publish. No login required."""
import hashlib
import json
import os
import re
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote, unquote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

HOST = "zorrozou.online"
BASE = "https://" + HOST
APPS = {"/ceer/", "/solar-system/", "/earth-sun-seasons/", "/chemical-bleaching/"}
ROOT = Path(__file__).resolve().parents[1]
BAIDU = Path("/var/lib/parallax-blog-sync/baidu-token")
INDEXNOW = "https://api.indexnow.org/indexnow"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def http(url, data=None, mime="text/plain"):
    request = Request(url, data=data, headers={"User-Agent": "Parallax-Publisher/1.0",
                                               "Content-Type": mime + "; charset=utf-8"})
    try:
        with build_opener(NoRedirect).open(request, timeout=10) as response:
            if "noindex" in response.headers.get("X-Robots-Tag", "").lower():
                raise ValueError("noindex")
            return response.status, response.read(4_000_000)
    except HTTPError as error:
        return error.code, b""


def path_for(url):
    parts = urlsplit(url)
    path = unquote(parts.path)
    if (parts.scheme != "https" or parts.netloc != HOST or parts.query or parts.fragment
            or not path.startswith("/") or "//" in path or not path.endswith(("/", ".html"))
            or any(x.startswith(".") or x in {"api", "app", "originals", "weibo", "admin", "login"}
                   for x in path.split("/")) or re.search(r"[\\?#%\x00-\x20]", path)
            or (path.startswith("/ceer/") and path != "/ceer/")):
        raise ValueError("unexpected sitemap URL")
    return path


class Content(HTMLParser):
    """Exclude runtime JS, CSP nonces, asset fingerprints and layout styles."""
    def __init__(self):
        super().__init__()
        self.canonicals, self.words = [], []
        self.blocked = self.skip = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {"style", "script"}:
            self.skip = attrs.get("type") != "application/ld+json"
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(unquote(attrs.get("href", "")))
        if tag == "meta":
            name = attrs.get("name", "").lower()
            value = attrs.get("content", "")
            if name in {"robots", "bingbot", "baiduspider", "googlebot"} and "noindex" in value.lower():
                self.blocked = True
            if name == "description":
                self.words.append(value)
        if tag == "a" and attrs.get("href", "").startswith("/"):
            self.words.append(attrs["href"].split("?")[0])
        if tag == "img" and attrs.get("alt"):
            self.words.append(attrs["alt"])

    def handle_endtag(self, tag):
        if tag in {"script", "style"}:
            self.skip = False

    def handle_data(self, value):
        if not self.skip:
            self.words.extend(value.split())

    def digest(self, path, raw):
        self.feed(raw.decode("utf-8"))
        self.close()
        if self.blocked or self.canonicals != [BASE + path] or not self.words:
            return None
        return hashlib.sha256(" ".join(self.words).encode()).hexdigest()


def snapshot(root, previous=False):
    pages = {}
    for loc in ET.parse(root / "sitemap.xml").iterfind(".//{*}loc"):
        path = path_for(loc.text)
        url = BASE + quote(path, safe="/-_.~")
        if url in pages:
            raise ValueError("duplicate sitemap URL")
        pages[url] = None
        if path in APPS:
            if previous:
                continue
            try:
                status, raw = http(url)
                if status != 200:
                    continue
            except (OSError, ValueError):
                continue
        else:
            file = root / path[1:]
            if path.endswith("/"):
                file /= "index.html"
            raw = file.read_bytes()
        pages[url] = Content().digest(path, raw)
    if not pages:
        raise ValueError("empty sitemap")
    return pages


def delta(current, saved, removals):
    changes = {url: digest for url, digest in current.items() if digest and saved.get(url) != digest}
    if removals:
        for url in saved.keys() - current.keys():
            path_for(url)
            # Omission from the sitemap alone is not evidence of deletion.
            if saved[url] and http(url)[0] in (404, 410):
                changes[url] = None
    return changes


def send(provider, urls, root):
    if provider == "indexnow":
        keyfile, = [p for p in root.glob("*.txt") if re.fullmatch(r"[0-9a-f]{32}", p.stem)]
        key = keyfile.stem
        if keyfile.read_text().strip() != key or http(BASE + "/" + keyfile.name) != (200, key.encode()):
            raise ValueError("public key unavailable")
        body = json.dumps({"host": HOST, "key": key, "urlList": urls}).encode()
        status, _ = http(INDEXNOW, body, "application/json")
        return status, status in (200, 202)
    token = BAIDU.read_text().strip()
    if not re.fullmatch("[A-Za-z0-9_-]+", token) or BAIDU.stat().st_mode & 0o077:
        raise ValueError("invalid private credential")
    status, raw = http("https://data.zz.baidu.com/urls?site=" + BASE + "&token=" + token,
                       "\n".join(urls).encode())
    return status, status == 200 and json.loads(raw).get("success") == len(urls)


def save(file, state):
    tmp = file.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, indent=2, sort_keys=True) + "\n")
    os.replace(tmp, file)


def notify(root, deploy):
    current = snapshot(root)
    print("可提交", sum(bool(x) for x in current.values()), "/", len(current), flush=True)
    for provider in ("indexnow", "baidu"):
        if provider == "baidu" and not BAIDU.is_file():
            print("baidu 未配置，跳过")
            continue
        statefile = deploy / ("search-" + provider + ".json")
        try:
            # Pin the baseline even if the very first delivery fails.
            if not statefile.exists():
                old = deploy / "previous"
                previous = snapshot(old, True) if (old / "sitemap.xml").exists() else {}
                save(statefile, {k: v for k, v in previous.items() if v})
            state = json.loads(statefile.read_text())
            changes = delta(current, state, provider == "indexnow")
            if not changes:
                print(provider, "无变更")
                continue
            urls = sorted(changes)[:(10000 if provider == "indexnow" else 100)]
            status, accepted = send(provider, urls, root)
            print(provider, "HTTP", status, "网址数", len(urls), "已受理" if accepted else "待重试")
            if accepted:
                for url in urls:
                    if changes[url] is None:
                        state.pop(url, None)
                    else:
                        state[url] = changes[url]
                save(statefile, state)
        except Exception as error:
            # Never print request URLs, server response bodies or credentials.
            print(provider, "待重试", type(error).__name__)


if __name__ == "__main__":
    notify(ROOT / "public", ROOT / ".deploy")
