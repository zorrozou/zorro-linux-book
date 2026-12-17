# 千里江山图互动长卷

展台独立于其他画展。所有景物坐标以网站的 16384 × 656 原图左上角为原点。点击「画中生趣」可退回无补绘、无风动、无天气的静态画面。启用系统的减少动态效果时，初始状态同时关闭展卷与景物动画。

## 数字底本

王希孟，北宋，故宫博物院藏。两幅数字底本均取自维基共享资源所载的公有领域画作影像。

- [39974 × 1600 全卷](https://commons.wikimedia.org/wiki/File:Wang_Ximeng._A_Thousand_Li_of_Rivers_and_Mountains._%28Complete%2C_51%2C3x1191%2C5_cm%29._1113._Palace_museum%2C_Beijing.jpg) 与网站原图对应，负责构图、设色和中层细节。JPEG 的 SHA-1 为 `81d18691082f9c831ec477ba95605df1e582e5d7`。
- [153767 × 6110 全卷](https://commons.wikimedia.org/wiki/File:王希孟千里江山图卷.png) 用于补充高频笔触。PNG 的 MD5 为 `f338a5062dc42e00d21206fe3d8cd5f9`。

画幅边界、题跋位置和局部伸缩存在差异。对两幅底本用 SIFT 匹配，剔除题印误配后，以每个格点最近的 48 个匹配点做稳健局部仿射拟合。保存的 `field.bin` 是 26 行 626 列、间距 64 个 JPEG 像素的网格，每项是两个小端 float32，表示相对于 (3.756x + 2903, 3.756y) 的像素偏移。高倍图保留 JPEG 的底色，在完成对齐后叠加 PNG 中的细节。原图最边缘没有对应扫描的部分只采用原底本。

船只、行旅、栖鸟的路线与烟雨变化为艺术演绎。船只离开后的水面从相邻笔触取样，行人、鸟群及树木随风的幅度均依画中比例设计。

## 风动分层

在 WebGL 2 设备上，底图更新时会按当前扫描分辨率生成两张纹理。一张保持绢面、山水、建筑和树根静止，并从笔触两侧估算枝叶后方的底色。另一张单独存放带透明度的树木笔触。动画只改变枝叶层的采样位置。原图未存储被树木覆盖的内容，补出的底色属于估算。WebGL 1 保留静态树林与其他画中动景。

树冠与根部坐标在 `groves.js`，沿着建筑、岸线和裸露水纹描出的固定区在 `shelters.js`。`air.js` 统一提供随时间传播的阵风。树梢先后承风，柳条另有滞后。落枝的鸟读取同一枝条位移，炊烟按烟气升起后的风力累积偏移。

## 重新生成切片

网页可直接使用已有切片。重建只需要在独立工作目录操作，母图和中间文件不入库。使用 Node、sharp、C++17、libwebp、libpng。将下列命令中的 ART 设置为本目录绝对路径，源图依次命名为 scroll.jpg、wang.png。

```sh
node "$ART/tiles.cjs" scroll.jpg
node -e "require('sharp')('scroll.jpg').raw().toBuffer().then(b=>require('fs').writeFileSync('ref.rgb',b))"
c++ -O2 -std=c++17 "$ART/scan.cpp" -lpng -o scan
./scan > scan.rgb
cp "$ART/field.bin" .
c++ -O3 -std=c++17 "$ART/register.cpp" -lwebp -o register
./register 0 512 80
cp -R fine "$ART/../../static/qianli-cloth/assets/"
```

扫描件向四周多取 4 像素以处理采样边界。运行时按视野和屏幕像素密度选择层级，高清切片加载失败时保留可用底图。

## 验证

在仓库根目录用本地 HTTP 服务托管 static。安装 Playwright 及对应浏览器后运行下列测试。修改船、树、人物或遮挡后，再用 1、2、4、8 倍检查屋脊、桥栏、柳树、河岸及切片边界。

```sh
node artwork/qianli/test.cjs http://127.0.0.1:8692/qianli-cloth/
WEBKIT=1 node artwork/qianli/test.cjs http://127.0.0.1:8692/qianli-cloth/
node artwork/qianli/wind-test.cjs http://127.0.0.1:8692/qianli-cloth/
```
