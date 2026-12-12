# 视差手记 · Parallax

[正式网站](https://zorrozou.online/) · [侧耳网页版](https://zorrozou.online/vocab/) · [应手](https://zorrozou.online/projects/) · [Linux 文集](https://zorrozou.github.io/)

这里维护正式站点的 Hugo 源码、文章、项目目录和「绢本之上」数字画展。使用 Hugo Extended 0.145.0，在仓库根目录运行 `hugo server` 预览，运行 `hugo --minify` 输出到 `public/`。

- 文章头图使用 `assets/journal/covers/<文章编号>.webp`，中文图片说明登记在 `data/postcovers.json`。Hugo 自动输出文章头部大图和目录缩略图。ext4 沿用首页的原始硬盘插画。可编辑画稿及重绘步骤见[技术手记头图](artwork/technical-plates/README.md)。
- `content/` 保存文章与栏目。早期文章的原始 Markdown 在 [zorrozou.github.io](https://github.com/zorrozou/zorrozou.github.io)。
- `data/projects.json` 定义项目分组、公开仓库、应用入口和相关文章。项目目录与站内搜索读取同一份数据。私人收藏仅列用途。
- `layouts/partials/shared/` 和 `static/home-orbit/` 提供主站导航、排版、字体与封面影像；`static/journal/` 保存长文布局与配图。
- `static/paintings/`、五个 `*-cloth/` 目录和 `static/collection-ui/` 保存画廊与看画界面。
- [楷书名帖](https://zorrozou.online/calligraphy/) 的目录在 `data/calligraphy.json`。`static/calligraphy/` 保存预览、浏览图和原件。原件通过 Git LFS 保存，克隆后先运行 `git lfs install` 和 `git lfs pull`，再构建 Hugo。
- PDF 逐页浏览图已随站点提交。原件变更后，使用 Poppler 和 Python Pillow 运行 `python3 ops/render-calligraphy-pages.py` 重新生成。
- [侧耳](https://zorrozou.online/vocab/)、[太阳系](https://github.com/zorrozou/solar-system-3d)、[地球四季](https://github.com/zorrozou/earth-sun-seasons)、[化学漂白](https://github.com/zorrozou/chemical-bleaching) 各自构建与发布。以前在 IP 地址使用游客模式的读者，可用原浏览器打开[原入口](https://175.27.210.206/vocab/)继续查看保存在该设备上的进度。

部署 Hugo 时保留服务器单独维护的 `public/weibo/` 历史报告和 ACME 验证目录。三个科学应用与词航由各自的服务器路由提供。只部署 Hugo 时，先在空目录构建并验证。

主站的实验地址重定向、微博入口下线和静态缓存规则由 `ops/public-routes.conf` 管理，使用 `sudo python3 ops/install-public-routes.py` 安装。旧的微博展示脚本仅供恢复服务时参考。

生产 Nginx 的域名词航入口由 `ops/vocab-location.conf` 定义。在站点服务器上运行 `sudo python3 ops/install-vocab-route.py` 可安装该路由并验证代理。

公共 IP 的 HTTP 和 HTTPS 网页入口使用同一套路由。安装词航代理后，在服务器运行 `sudo python3 ops/install-ip-entry.py`，访问 IP 首页或文章会带着原路径、查询参数转到主域名。旧 IP 词航继续在原来源读取游客进度，并可加载同源字体。

## 首页与阅读

首页《晨光》使用 `static/home-orbit/media/earth.mp4` 与同名 WebP 首帧。触屏、节流和减少动态效果模式默认显示封面，播放或拖动进度时才请求视频。更换素材时同步更新首页预加载、视频和分享图的版本参数。

正文配图的原始路径保存在 `data/articlefigures.json`。Hugo 按阅读宽度生成 WebP，保留原图下载地址。首次构建会生成多种宽度的图片，后续可复用 `resources/_gen`。合并手记时在正式稿的 `aliases` 中保留旧文章地址，并同步更新 `ops/public-routes.conf`。

## 自动发布

服务器每天 03:30 以 blog-sync 运行 `sync-from-github-pages.py`。先向 GitHub API 核对 main 提交号，确认与本地一致时直接检查 Pages 稿件。版本有变或 API 不可用时，先通过 Git 快进并核对结果，失败会退出并按计划重试。新增导入稿保存在 `.deploy/imports/`，由主仓库同名文章或旧地址覆盖。备份时包含此目录。Pages 暂时无法读取时继续检查主仓库变更，保留以往导入稿，任务以失败退出以便重试。

脚本在 Linux 同一文件系统内构建候选目录，核验文章、RSS、搜索索引、封面和名帖原件及分页后，用 renameat2 原子交换 public 目录。最近一次替换前的版本保存在 `.deploy/previous/`。线上版本记录在 `public/.release`，构建失败不会更新它。手动发布使用 `sudo systemctl start parallax-blog-sync.service`。

将 `ops/parallax-blog-sync-retry.conf` 安装到 `/etc/systemd/system/parallax-blog-sync.service.d/retry.conf`，执行 `sudo systemctl daemon-reload`。失败后每隔十分钟重试，两小时内最多启动三次。可通过 `journalctl -u parallax-blog-sync.service -p err` 和 `/var/log/sync-blog.log` 查看错误。

主域、www 和 blog 共用 Certbot 的 parallax-web 证书。www 和 blog 的 HTTPS 入口永久跳转至主域并保留路径和查询参数。ACME 验证仍由独立的 HTTP webroot 提供。运行 `sudo certbot renew --cert-name parallax-web --dry-run --run-deploy-hooks` 验证续期与 Nginx 重载。
