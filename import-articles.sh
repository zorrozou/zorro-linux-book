#!/bin/bash
# import-articles.sh — 从 zorrozou.github.io 源码导入新文章到 Hugo 站点
# 自动检测新文章、转换格式、添加 Hugo front matter
set -e

HUGO_DIR="/var/www/zorro-linux-book"
SOURCE_DIR="/var/www/blog_source"
POSTS_DIR="$HUGO_DIR/content/posts"
LOG_FILE="/var/log/sync-blog.log"

# 文章分类映射（根据路径）
classify() {
    local path="$1"
    case "$path" in
        */cgroup*) echo "cgroup/容器" ;;
        */tcp*|*/Socket*|*/socket*) echo "网络/TCP" ;;
        */books/linuxde-jin-cheng*|*/books/linuxjin-cheng-jian-tong*) echo "进程间通信" ;;
        */books/linuxde-jin-cheng-you-xian-ji*|*/books/linux-eevdf*) echo "进程调度" ;;
        */books/linuxde_nei_cun*|*/books/linuxde-io-diao-du*|*/books/linuxnei-cun-zhong-de-cache*) echo "内存/IO" ;;
        */books/shellbian-cheng*) echo "Shell编程" ;;
        */books/findming-ling*|*/books/sedming-ling*) echo "Shell编程" ;;
        */books/nfs*) echo "文件系统/存储" ;;
        */ext4*|*/xfs*) echo "文件系统" ;;
        */storage/*ceph*) echo "存储" ;;
        */linux-softraid-lvm*) echo "文件系统/存储" ;;
        *ai-coding*|*subagent*|*agent*) echo "AI与工程实践" ;;
        *) echo "Linux内核" ;;
    esac
}

# 从 markdown 内容提取标题
extract_title() {
    grep -m1 '^# ' "$1" | sed 's/^# //'
}

# 生成 Hugo front matter
make_front_matter() {
    local title="$1"
    local category="$2"
    local date="$3"
    local tags="$4"
    cat <<EOF
---
title: "${title}"
date: ${date}
draft: false
categories: ["${category}"]
tags: [${tags}]
---

EOF
}

# 推断发布日期（用文件的 git 提交日期或文件修改日期）
get_date() {
    local file="$1"
    # 尝试从 git log 获取最早提交日期
    if [ -d "$SOURCE_DIR/.git" ]; then
        local gdate=$(cd "$SOURCE_DIR" && git log --follow --format='%ai' -- "$file" 2>/dev/null | tail -1 | cut -d' ' -f1,2)
        if [ -n "$gdate" ]; then
            echo "${gdate}+08:00"
            return
        fi
    fi
    # fallback 到文件修改时间
    local mtime=$(stat -c '%Y' "$file" 2>/dev/null)
    if [ -n "$mtime" ]; then
        date -d "@$mtime" '+%Y-%m-%dT%H:%M:%S+08:00'
    else
        date '+%Y-%m-%dT%H:%M:%S+08:00'
    fi
}

IMPORTED=0
SKIPPED=0

# 遍历源目录中的所有 md 文件
for src_md in $(find "$SOURCE_DIR/docs" -name "*.md" -not -name "README*" -not -name "CODE_OF_CONDUCT*" -not -name "CONTRIBUTING*" 2>/dev/null); do
    basename_noext=$(basename "$src_md" .md)
    
    # 检查 Hugo 目录中是否已有对应文章
    exists=$(find "$POSTS_DIR" -name "*${basename_noext}*" 2>/dev/null | head -1)
    if [ -n "$exists" ]; then
        SKIPPED=$((SKIPPED + 1))
        continue
    fi
    
    # 提取信息
    title=$(extract_title "$src_md")
    if [ -z "$title" ]; then
        echo "[$(date '+%Y-%m-%d %H:%M:%S')] 跳过无标题文件: $src_md" >> "$LOG_FILE"
        continue
    fi
    
    category=$(classify "$src_md")
    file_date=$(get_date "$src_md")
    
    # 生成 tags
    tag_list="\"${category}\""
    case "$category" in
        *cgroup*) tag_list="\"cgroup\",\"容器\",\"资源隔离\"" ;;
        *TCP*) tag_list="\"TCP\",\"网络\",\"内核\"" ;;
        *进程间通信*) tag_list="\"IPC\",\"进程\",\"内核\"" ;;
        *进程调度*) tag_list="\"调度器\",\"CFS\",\"EEVDF\"" ;;
        *内存*) tag_list="\"内存\",\"IO\",\"性能\"" ;;
        *Shell*) tag_list="\"Shell\",\"Linux\",\"编程\"" ;;
        *文件系统*) tag_list="\"文件系统\",\"ext4\",\"xfs\",\"RAID\"" ;;
        *存储*) tag_list="\"Ceph\",\"NFS\",\"存储\",\"性能\"" ;;
        *AI*) tag_list="\"AI Agent\",\"Sub-Agent\",\"harness engineering\"" ;;
    esac
    
    # 找到下一个可用的编号
    next_num=$(ls "$POSTS_DIR" | grep -oP '^\d+' | sort -n | tail -1)
    next_num=$((next_num + 1))
    padded=$(printf "%03d" $next_num)
    
    # 输出文件名
    dest="$POSTS_DIR/${padded}-${basename_noext}.md"
    
    # 去掉 Jekyll front matter（如果有）
    body=$(awk '
        /^---$/ { n++; if(n<=2) next }
        n>=2 { print }
        !seen_dash { print }
    ' "$src_md")
    # 如果有 front matter，去掉前两段 --- 之间的内容
    if head -1 "$src_md" | grep -q '^---'; then
        body=$(awk 'BEGIN{s=0} /^---$/{s++; next} s>=2{print}' "$src_md")
    else
        body=$(cat "$src_md")
    fi
    
    # 生成文件
    make_front_matter "$title" "$category" "$file_date" "$tag_list" > "$dest"
    echo "$body" >> "$dest"
    
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] 导入: ${padded}-${basename_noext}.md — ${title}" >> "$LOG_FILE"
    IMPORTED=$((IMPORTED + 1))
done

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 导入完成: ${IMPORTED} 篇新文章, ${SKIPPED} 篇已存在" >> "$LOG_FILE"

# 如果有新文章，重新构建
if [ "$IMPORTED" -gt 0 ]; then
    cd "$HUGO_DIR"
    hugo --minify 2>&1 >> "$LOG_FILE"
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Hugo 构建完成" >> "$LOG_FILE"
fi
