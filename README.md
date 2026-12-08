# 视差手记 · Parallax

[正式网站](https://zorrozou.online/) · [词航网页版](https://zorrozou.online/vocab/) · [工具与源码](https://zorrozou.online/projects/) · [Linux 文集](https://zorrozou.github.io/)

这里维护正式站点的 Hugo 源码、文章、项目目录和「绢本之上」数字画展。使用 Hugo Extended 0.145.0，在仓库根目录运行 `hugo server` 预览，运行 `hugo --minify` 输出到 `public/`。

- 文章头图使用 `assets/journal/covers/<文章编号>.webp`，中文图片说明登记在 `data/postcovers.json`。Hugo 自动输出文章头部大图和目录缩略图。ext4 沿用首页的原始硬盘插画。可编辑画稿及重绘步骤见[技术手记头图](artwork/technical-plates/README.md)。
- `content/` 保存文章与栏目。早期文章的原始 Markdown 在 [zorrozou.github.io](https://github.com/zorrozou/zorrozou.github.io)。
- `data/projects.json` 定义项目分组、公开仓库、应用入口和相关文章。项目目录与站内搜索读取同一份数据。私人收藏仅列用途。
- `layouts/partials/shared/` 和 `static/home-orbit/` 提供主站导航、排版、字体与封面影像；`static/journal/` 保存长文布局与配图。
- `static/paintings/`、五个 `*-cloth/` 目录和 `static/collection-ui/` 保存画廊与看画界面。
- [楷书名帖](https://zorrozou.online/calligraphy/) 的目录在 `data/calligraphy.json`。`static/calligraphy/` 保存预览、浏览图和原件。原件通过 Git LFS 保存，克隆后先运行 `git lfs install` 和 `git lfs pull`，再构建 Hugo。
- PDF 逐页浏览图已随站点提交。原件变更后，使用 Poppler 和 Python Pillow 运行 `python3 ops/render-calligraphy-pages.py` 重新生成。
- [词航](https://github.com/zorrozou/vocab)、[太阳系](https://github.com/zorrozou/solar-system-3d)、[地球四季](https://github.com/zorrozou/earth-sun-seasons)、[化学漂白](https://github.com/zorrozou/chemical-bleaching) 各自构建与发布。本站统一链接到 [词航网页版](https://zorrozou.online/vocab/)。以前在 IP 地址使用游客模式的读者，可用原浏览器打开[原入口](https://175.27.210.206/vocab/)继续查看保存在该设备上的进度。

部署 Hugo 时保留服务器单独维护的 `public/weibo/` 历史报告和 ACME 验证目录。三个科学应用与词航由各自的服务器路由提供。只部署 Hugo 时，先在空目录构建并验证。

主站的实验地址重定向、微博入口下线和静态缓存规则由 `ops/public-routes.conf` 管理，使用 `sudo python3 ops/install-public-routes.py` 安装。旧的微博展示脚本仅供恢复服务时参考。

生产 Nginx 的域名词航入口由 `ops/vocab-location.conf` 定义。在站点服务器上运行 `sudo python3 ops/install-vocab-route.py` 可安装该路由并验证代理。

公共 IP 的 HTTP 和 HTTPS 网页入口使用同一套路由。安装词航代理后，在服务器运行 `sudo python3 ops/install-ip-entry.py`，访问 IP 首页或文章会带着原路径、查询参数转到主域名。旧 IP 词航继续在原来源读取游客进度，并可加载同源字体。
