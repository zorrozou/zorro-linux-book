#!/bin/bash
# sync-blog.sh — 从 GitHub 同步新文章到 Hugo 站点并构建
set -e

HUGO_DIR="/var/www/zorro-linux-book"
SOURCE_DIR="/var/www/blog_source"
LOG_FILE="/var/log/sync-blog.log"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 开始同步..." >> "$LOG_FILE"

# 1. 更新 Hugo 仓库自身（主题/配置变更）
cd "$HUGO_DIR"
git pull --ff-only origin main >> "$LOG_FILE" 2>&1

# 2. 拉取 GitHub Pages 源码（文章来源）
if [ -d "$SOURCE_DIR/.git" ]; then
    cd "$SOURCE_DIR"
    git pull --ff-only origin master >> "$LOG_FILE" 2>&1
else
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] blog_source 不是 git 仓库，跳过" >> "$LOG_FILE"
fi

# 3. 检查是否有新文章需要同步
# 对比 docs/ 下的 md 文件和 Hugo content/posts/ 下的文件
NEW_COUNT=0
if [ -d "$SOURCE_DIR/docs" ]; then
    for src_md in $(find "$SOURCE_DIR/docs" -name "*.md" -not -name "_*"); do
        # 跳过子目录中的非文章文件
        basename=$(basename "$src_md" .md)
        # 检查 Hugo 目录中是否已有对应文章
        exists=$(find "$HUGO_DIR/content/posts" -name "*${basename}*" 2>/dev/null | head -1)
        if [ -z "$exists" ]; then
            echo "[$(date '+%Y-%m-%d %H:%M:%S')] 发现新文章: $basename" >> "$LOG_FILE"
            # 需要手动处理 front matter 转换，这里只记录
            NEW_COUNT=$((NEW_COUNT + 1))
        fi
    done
fi

# 4. 重新构建
cd "$HUGO_DIR"
BEFORE=$(wc -c < public/index.html 2>/dev/null || echo 0)
hugo --minify 2>&1 >> "$LOG_FILE"
AFTER=$(wc -c < public/index.html 2>/dev/null || echo 0)

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 构建完成 (index: ${BEFORE}→${AFTER}), ${NEW_COUNT} 篇新文章待同步" >> "$LOG_FILE"
