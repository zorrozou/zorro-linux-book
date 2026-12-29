#!/usr/bin/env python3
"""Update main, import missing Pages articles and atomically publish a checked Hugo build."""

import ctypes
import fcntl
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
from datetime import datetime
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit
from urllib.request import Request, urlopen

HUGO_DIR = Path(__file__).resolve().parent
POSTS_DIR = HUGO_DIR / "content" / "posts"
PUBLIC = HUGO_DIR / "public"
DEPLOY = HUGO_DIR / ".deploy"
IMPORTS = DEPLOY / "imports"
LOG_FILE = Path("/var/log/sync-blog.log")

GITHUB_RAW = "https://raw.githubusercontent.com/zorrozou/zorrozou.github.io/master/docs"
SITE_URL = "https://zorrozou.github.io"

# 分类映射
CATEGORY_MAP = {
    "cgroup": ("cgroup/容器", '"cgroup","容器","资源隔离"'),
    "tcp": ("网络/TCP", '"TCP","网络","内核"'),
    "socket": ("网络/TCP", '"TCP","网络","Socket"'),
    "进程间通信": ("进程间通信", '"IPC","进程"'),
    "进程优先级": ("进程调度", '"调度器","CFS"'),
    "eevdf": ("进程调度", '"EEVDF","调度器"'),
    "内存": ("内存/IO", '"内存","性能"'),
    "cache": ("内存/IO", '"内存","Cache"'),
    "io调度": ("内存/IO", '"IO","调度"'),
    "shell": ("Shell编程", '"Shell","Linux"'),
    "sed": ("Shell编程", '"Shell","sed"'),
    "find": ("Shell编程", '"Shell","find"'),
    "ext4": ("文件系统", '"ext4","文件系统"'),
    "xfs": ("文件系统", '"xfs","文件系统"'),
    "xfs文件": ("文件系统", '"xfs","文件系统"'),
    "raid": ("文件系统/存储", '"RAID","LVM","存储"'),
    "ceph": ("存储", '"Ceph","存储","性能"'),
    "nfs": ("文件系统/存储", '"NFS","存储","性能"'),
    "ai-coding": ("AI与工程实践", '"AI Agent","Sub-Agent","harness engineering"'),
    "subagent": ("AI与工程实践", '"AI Agent","Sub-Agent"'),
}


def log(message, *, error=False):
    line = f"[{datetime.now():%Y-%m-%d %H:%M:%S}] {message}"
    # systemd recognises the priority prefix, including on a retry.
    print(("<3>" if error else "") + line, file=sys.stderr if error else sys.stdout, flush=True)
    with LOG_FILE.open("a", encoding="utf-8") as stream:
        print(line, file=stream)


def run(*args):
    result = subprocess.run(args, cwd=HUGO_DIR, text=True, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, timeout=600)
    if result.returncode:
        raise RuntimeError(f"{args[0]} {args[1]} 失败 ({result.returncode}) {result.stdout[-1400:].strip()}")
    return result.stdout.strip()


def remote_main():
    """Only short-circuit a Git request on a verified match for this public origin."""
    if run("git", "remote", "get-url", "origin") != "https://github.com/zorrozou/zorro-linux-book.git":
        return None
    request = Request(
        "https://api.github.com/repos/zorrozou/zorro-linux-book/git/ref/heads/main",
        headers={"User-Agent": "Parallax-article-sync/1.0", "Cache-Control": "no-cache"},
    )
    try:
        with urlopen(request, timeout=12) as response:
            result = json.load(response)
        item = result["object"]
        if result["ref"] == "refs/heads/main" and item["type"] == "commit":
            if re.fullmatch("[0-9a-f]{40}", item["sha"]):
                return item["sha"]
    except (OSError, KeyError, TypeError, ValueError) as exc:
        log(f"GitHub API 暂不可用，改用 Git 检查 main。{exc}")
    return None


def update_repository():
    if run("git", "branch", "--show-current") != "main":
        raise RuntimeError("部署目录当前分支不是 main")
    if run("git", "status", "--porcelain", "--untracked-files=no"):
        raise RuntimeError("部署目录有未提交的修改，已停止更新")
    expected = remote_main()
    if expected and expected == run("git", "rev-parse", "HEAD"):
        log(f"GitHub API 已确认 main 与本地一致 {expected[:12]}")
        return expected
    run("git", "pull", "--ff-only", "origin", "main")
    revision = run("git", "rev-parse", "HEAD")
    if revision != run("git", "rev-parse", "FETCH_HEAD") or (expected and revision != expected):
        raise RuntimeError("本地 main 与本次获取的远端版本不一致")
    return revision


def fetch_url(url):
    request = Request(url, headers={"User-Agent": "Parallax-article-sync/1.0"})
    with urlopen(request, timeout=60) as response:
        content = response.read().decode("utf-8")
    if not content.strip():
        raise ValueError(f"远端内容为空 {url}")
    return content


def source_key(article):
    return unquote(article.stem.split("-", 1)[-1]).casefold()


def known_slugs():
    """The original page keys also survive in Hugo aliases after merging duplicates."""
    result = set()
    for article in POSTS_DIR.glob("*.md"):
        if article.name.startswith("_"):
            continue
        result.add(source_key(article))
        front = article.read_text(encoding="utf-8").split("---", 2)
        if len(front) == 3:
            for name in re.findall(r"/posts/\d+[a-z]*-([^/]+)/", front[1]):
                result.add(unquote(name).casefold())
    return result


def import_articles():
    paths = re.findall(r"""href=["']/docs/([^"'?#]+?)\.html["']""", fetch_url(SITE_URL))
    if not paths:
        raise ValueError("Pages 未返回文章目录")
    IMPORTS.mkdir(exist_ok=True)
    known = known_slugs() | {source_key(f) for f in IMPORTS.glob("*.md")}
    pending = {}
    for path in paths:
        slug = unquote(path)
        parts = slug.split("/")
        if any(not part or part.startswith(".") or "\\" in part or not part.isprintable()
               for part in parts):
            raise ValueError("Pages 文章路径无效")
        name = parts[-1]
        if name.casefold() in known:
            continue
        content = fetch_url(f"{GITHUB_RAW}/{quote(slug)}.md")
        content = re.sub(r"\A---\r?\n.*?\r?\n---\r?\n", "", content, count=1, flags=re.S)
        if not content.strip():
            raise ValueError(f"Pages 文章正文为空 {slug}")
        heading = re.search(r"^#\s+(.+)", content, re.M)
        title = heading[1].strip() if heading else re.sub("[-_]", " ", name)
        category, tags = next((value for key, value in CATEGORY_MAP.items()
                               if key in (slug + title).lower()), ("Linux内核", '"Linux","内核"'))
        now = datetime.now().astimezone().isoformat(timespec="seconds")
        pending[name] = f"""---
title: {json.dumps(title, ensure_ascii=False)}
date: {now}
draft: false
categories: ["{category}"]
tags: [{tags}]
---

{content}"""
        known.add(name.casefold())

    # Finish all network reads before creating any local article.
    existing = [*POSTS_DIR.glob("*.md"), *IMPORTS.glob("*.md")]
    last = max((int(m[1]) for f in existing if (m := re.match(r"(\d+)", f.name))), default=0)
    for number, (name, text) in enumerate(pending.items(), last + 1):
        dest = IMPORTS / f"{number:03d}-{name}.md"
        temp = DEPLOY / "import.tmp"
        temp.write_text(text, encoding="utf-8")
        os.replace(temp, dest)
        log(f"已导入 {dest.name}")
    log(f"Pages 目录共 {len(set(paths))} 篇，新增 {len(pending)} 篇")


def release_id(revision):
    # Even after git pull succeeded, a failed build is retried until this ID is live.
    digest = hashlib.sha256()
    for path in sorted(IMPORTS.glob("*.md")):
        digest.update(path.name.encode())
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return f"{revision} {digest.hexdigest()}"


def validate(root):
    for path in ("index.html", "posts/index.html", "calligraphy/index.html",
                 "calligraphy/preview/index.html", "home-orbit/media/earth.mp4",
                 "home-orbit/media/earth.webp", "robots.txt", "sitemap.xml"):
        if not (root / path).stat().st_size:
            raise ValueError(f"构建输出为空 {path}")
    home = (root / "index.html").read_text(encoding="utf-8")
    search = re.search(r'data-index=["\']?(/home-orbit/search\.[0-9a-f]+\.json)', home)
    if not search:
        raise ValueError("首页未关联搜索索引")
    entries = json.loads((root / search[1][1:]).read_text(encoding="utf-8"))
    posts = {unquote(item["u"]) for item in entries if item.get("dateISO")}
    feed = ET.parse(root / "index.xml").findall("./channel/item/link")
    urls = [unquote(urlsplit(item.text).path) for item in feed]
    if not posts or posts != set(urls) or len(posts) != len(urls):
        raise ValueError("RSS 与文章索引不一致")
    for url in posts:
        if not (root / url.lstrip("/") / "index.html").is_file():
            raise ValueError(f"文章构建缺失 {url}")
    # A small Git LFS pointer must never replace a download.
    for work in json.loads((HUGO_DIR / "data/calligraphy.json").read_text(encoding="utf-8")):
        slug = work["slug"]
        extension = "pdf" if work.get("pages") else "jpg"
        original = root / "calligraphy/originals" / f"{slug}.{extension}"
        if original.stat().st_size != work["bytes"]:
            raise ValueError(f"原件大小异常，请检查 Git LFS {original.name}")
        for page in range(1, work.get("pages", 0) + 1):
            if not (root / "calligraphy/pages" / slug / f"{page}.webp").stat().st_size:
                raise ValueError(f"书法预览缺页 {slug} {page}")


def exchange(left, right):
    # Linux renameat2(RENAME_EXCHANGE) keeps public/ reachable during the switch.
    rename = ctypes.CDLL(None, use_errno=True).renameat2
    if rename(-100, os.fsencode(left), -100, os.fsencode(right), 2):
        code = ctypes.get_errno()
        raise OSError(code, os.strerror(code))


def publish(version):
    stage = DEPLOY / "candidate"
    previous = DEPLOY / "previous"
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir()
    # Pages-only drafts never modify the Git checkout. A main article or its
    # historical alias always takes precedence over an imported copy.
    content = DEPLOY / "content"
    if content.exists():
        shutil.rmtree(content)
    shutil.copytree(HUGO_DIR / "content", content)
    known = known_slugs()
    for article in sorted(IMPORTS.glob("*.md")):
        if source_key(article) not in known:
            shutil.copy2(article, content / "posts" / article.name)
            known.add(source_key(article))
    run("hugo", "--minify", "--contentDir", str(content), "--destination", str(stage))
    for name in ("weibo", ".well-known"):
        if (PUBLIC / name).is_dir():
            shutil.copytree(PUBLIC / name, stage / name, symlinks=True)
    validate(stage)
    # Keep the old fingerprinted index for tabs opened before deployment.
    if (PUBLIC / "index.html").exists():
        old = (PUBLIC / "index.html").read_text(encoding="utf-8")
        index = re.search(r'/home-orbit/search\.[0-9a-f]+\.json', old)
        if index:
            path = index[0][1:]
            if (PUBLIC / path).is_file() and not (stage / path).exists():
                shutil.copy2(PUBLIC / path, stage / path)
    (stage / ".release").write_text(version + "\n", encoding="ascii")
    if previous.exists():
        shutil.rmtree(previous)
    if PUBLIC.exists():
        exchange(stage, PUBLIC)
        stage.rename(previous)
    else:
        stage.rename(PUBLIC)


def notify_search():
    # A search engine outage must never undo or delay a completed switch.
    try:
        result = subprocess.run([sys.executable, "-I", str(HUGO_DIR / "ops/search_notify.py")],
                                cwd=HUGO_DIR, capture_output=True, text=True, timeout=100)
        if result.returncode:
            log("搜索通知暂未完成，下次同步重试", error=True)
        else:
            log("搜索通知 " + "，".join(result.stdout.splitlines()))
    except (OSError, subprocess.TimeoutExpired):
        log("搜索通知暂不可用，下次同步重试", error=True)


def main():
    DEPLOY.mkdir(exist_ok=True)
    with (DEPLOY / "lock").open("a") as lock:
        fcntl.flock(lock.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        log("开始更新主站 main")
        revision = update_repository()
        # The secondary source can be down while main has a publishable change.
        import_error = None
        try:
            import_articles()
        except Exception as exc:
            import_error = exc
            log(f"Pages 暂未同步，保留已有导入稿并继续检查 main。{exc}", error=True)
        version = release_id(revision)
        stamp = PUBLIC / ".release"
        if stamp.exists() and stamp.read_text(encoding="ascii").strip() == version:
            try:
                validate(PUBLIC)
            except (OSError, ValueError, ET.ParseError) as exc:
                log(f"线上文件校验未通过，重新构建。{exc}", error=True)
            else:
                notify_search()
                if import_error:
                    raise import_error
                log(f"站点已是最新版本 {revision[:12]}")
                return
        log(f"开始构建 {revision[:12]}")
        publish(version)
        log(f"已发布主站 {revision[:12]}")
        notify_search()
        if import_error:
            raise import_error
        log("同步完成")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        log(f"同步失败 {exc}", error=True)
        sys.exit(1)
