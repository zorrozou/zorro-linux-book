#!/usr/bin/env python3
"""
sync-from-github-pages.py — 从 zorrozou.github.io 同步新文章到 Hugo 站点

策略：直接抓取 GitHub Pages 首页获取文章列表，对比 Hugo 已有文章，
下载缺失的 markdown 源文件，转换为 Hugo 格式。
"""

import os
import re
import sys
import json
import subprocess
from datetime import datetime
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.parse import unquote

HUGO_DIR = Path("/var/www/zorro-linux-book")
POSTS_DIR = HUGO_DIR / "content" / "posts"
LOG_FILE = "/var/log/sync-blog.log"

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

def log(msg):
    ts = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    line = f"[{ts}] {msg}"
    print(line)
    with open(LOG_FILE, "a") as f:
        f.write(line + "\n")

def fetch_url(url, timeout=60):
    """安全的 URL 获取"""
    try:
        req = Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urlopen(req, timeout=timeout) as resp:
            return resp.read().decode("utf-8")
    except Exception as e:
        log(f"  获取失败 {url}: {e}")
        return None

def get_github_pages_articles():
    """从 GitHub Pages 首页提取文章列表"""
    html = fetch_url(SITE_URL)
    if not html:
        return []
    
    # 从 HTML 中提取文章链接（格式：/docs/xxx.html）
    links = re.findall(r'href="/docs/([^"]+?)\.html"', html)
    # 去重并转换为 .md 路径
    articles = []
    seen = set()
    for link in links:
        if link in seen:
            continue
        seen.add(link)
        articles.append(link)
    return articles

def get_hugo_articles():
    """获取 Hugo 已有的文章（slug 部分）"""
    existing = set()
    for f in POSTS_DIR.glob("*.md"):
        if f.name.startswith("_"):
            continue
        parts = f.stem.split("-", 1)
        if len(parts) > 1:
            existing.add(parts[1])
            existing.add(unquote(parts[1]))
        else:
            existing.add(f.stem)
    return existing

def classify_article(slug, title):
    """根据 slug 和标题推断分类"""
    slug_lower = (slug + title).lower()
    for key, (cat, tags) in CATEGORY_MAP.items():
        if key in slug_lower:
            return cat, tags
    return "Linux内核", '"Linux","内核"'

def get_next_number():
    """获取下一个文章编号"""
    max_num = 0
    for f in POSTS_DIR.glob("*.md"):
        match = re.match(r'^(\d+)', f.name)
        if match:
            max_num = max(max_num, int(match.group(1)))
    return max_num + 1

def import_article(slug):
    """从 GitHub 下载并转换一篇文章"""
    # 下载 markdown 源文件
    url = f"{GITHUB_RAW}/{slug}.md"
    content = fetch_url(url)
    if not content:
        log(f"  下载失败: {slug}")
        return False
    
    # 提取标题
    title_match = re.search(r'^#\s+(.+)', content, re.MULTILINE)
    title = title_match.group(1) if title_match else slug.replace("-", " ").replace("_", " ")
    
    # 去掉 Jekyll front matter
    if content.startswith("---"):
        parts = content.split("---", 2)
        if len(parts) >= 3:
            content = parts[2].lstrip("\n")
    
    # 分类
    category, tags = classify_article(slug, title)
    
    # 日期用当前时间（新文章）
    now = datetime.now().strftime('%Y-%m-%dT%H:%M:%S+08:00')
    
    # Hugo front matter
    front_matter = f"""---
title: "{title}"
date: {now}
draft: false
categories: ["{category}"]
tags: [{tags}]
---

"""
    
    # 写入文件
    num = get_next_number()
    filename = f"{num:03d}-{slug}.md"
    dest = POSTS_DIR / filename
    
    dest.write_text(front_matter + content, encoding="utf-8")
    log(f"  导入: {filename} — {title}")
    return True

def main():
    log("开始从 GitHub Pages 同步文章...")
    
    # 1. 获取 GitHub Pages 文章列表
    articles = get_github_pages_articles()
    log(f"GitHub Pages 上发现 {len(articles)} 篇文章")
    
    if not articles:
        log("未获取到文章列表，可能是网络问题")
        return
    
    # 2. 获取 Hugo 已有文章
    existing = get_hugo_articles()
    log(f"Hugo 站点已有 {len(existing)} 篇文章")
    
    # 3. 对比并导入新文章
    imported = 0
    for slug in articles:
        slug_decoded = unquote(slug)
        simple_slug = slug_decoded.split("/")[-1]
        if simple_slug in existing or slug in existing or slug_decoded in existing:
            continue
        log(f"发现新文章: {slug_decoded}")
        if import_article(slug_decoded):
            imported += 1
            existing.add(simple_slug)
    
    # 4. 重新构建
    if imported > 0:
        log(f"导入 {imported} 篇新文章，开始构建...")
        result = subprocess.run(
            ["hugo", "--minify"],
            cwd=str(HUGO_DIR),
            capture_output=True, text=True
        )
        if result.returncode == 0:
            log("Hugo 构建完成")
        else:
            log(f"构建失败: {result.stderr}")
    else:
        log("无新文章需要导入")
    
    # 5. 同步 Hugo 仓库自身的变更
    subprocess.run(
        ["git", "pull", "origin", "main"],
        cwd=str(HUGO_DIR),
        capture_output=True
    )
    log("同步完成")

if __name__ == "__main__":
    main()
