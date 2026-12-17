# 千里江山图互动长卷

展台独立于其他画展。所有景物坐标以网站的 16384 × 656 原图左上角为原点。点击「画中生趣」可退回无补绘、无风动、无天气的静态画面。启用系统的减少动态效果时，首映按定帧切换，之后的互动模式默认关闭自动展卷与景物动画。

## 首次有声导览

首映时长 820.344 秒。新浏览器首次打开时先放映。浏览器限制有声自动播放时用「开始观展」解锁声音。切至后台会同步暂停。只有音轨自然结束才写入本机的 `qianli-cloth:premiere:v1:complete` 标记。存储不可用时尝试会话存储。重载未完成的展映会从头开始。回访可用「重温导览」完整重播。通过 `?screening=2` 链接打开会直接进入本次展映。结束后去除该参数，保留原有完成记录。

`program.js` 保存九章、48 段旁白和分句字幕的秒数。`premiere.js` 的镜头使用相对于各段旁白的秒数和原图坐标。画面、景物时钟和字幕都取自同一条 MP3 的播放位置。首映采用定时阵雨。普通展卷仍使用原来的天气与寻景逻辑。WebGL 不可用时，二维画布保留镜头、原画、烟雨和缩放。

普通话旁白由本地 Qwen3-TTS 生成，音色来自文字设计。解说与参考资料见 `static/qianli-cloth/notes.html`。配乐《山水入弦》使用 NumPy 和 SciPy 合成，SoundFile 输出 32 kHz 立体声。下面的命令根据九章的起点及结束时间重建混音前的配乐 `strings.wav`。

```sh
python3 artwork/qianli/score.py 0 105.395 169.715 290.741 376.428 445.068 595.064 683.179 805.52 820.344
```

## 数字底本

王希孟，北宋，故宫博物院藏。两幅数字底本均取自维基共享资源所载的公有领域画作影像。

- [39974 × 1600 全卷](https://commons.wikimedia.org/wiki/File:Wang_Ximeng._A_Thousand_Li_of_Rivers_and_Mountains._%28Complete%2C_51%2C3x1191%2C5_cm%29._1113._Palace_museum%2C_Beijing.jpg) 与网站原图对应，负责构图、设色和中层细节。JPEG 的 SHA-1 为 `81d18691082f9c831ec477ba95605df1e582e5d7`。
- [153767 × 6110 全卷](https://commons.wikimedia.org/wiki/File:王希孟千里江山图卷.png) 用于补充高频笔触。PNG 的 MD5 为 `f338a5062dc42e00d21206fe3d8cd5f9`。

画幅边界、题跋位置和局部伸缩存在差异。对两幅底本用 SIFT 匹配，剔除题印误配后，以每个格点最近的 48 个匹配点做稳健局部仿射拟合。保存的 `field.bin` 是 26 行 626 列、间距 64 个 JPEG 像素的网格，每项是两个小端 float32，表示相对于 (3.756x + 2903, 3.756y) 的像素偏移。高倍图保留 JPEG 的底色，在完成对齐后叠加 PNG 中的细节。原图最边缘没有对应扫描的部分只采用原底本。

船只、行旅、栖鸟的路线与烟雨变化为艺术演绎。船只离开后的水面从相邻笔触取样，行人、鸟群及树木随风的幅度均依画中比例设计。

## 风动分层

在 WebGL 2 设备上，底图更新时会按当前扫描分辨率生成两张纹理。一张保持绢面、山水、建筑和树根静止，并从笔触两侧估算枝叶后方的底色。另一张单独存放带透明度的树木笔触。在风中摆动的只有单独提取的枝叶。原图未存储被树木覆盖的内容，补出的底色属于估算。WebGL 1 保留静态树林和水面，船、人、烟雨等仍可活动。

树冠与根部坐标在 `groves.js`，沿着建筑、岸线和裸露水纹描出的固定区在 `shelters.js`。`air.js` 统一提供随时间传播的阵风。树梢先后承风，柳条另有滞后。落枝的鸟读取同一枝条位移，炊烟按烟气升起后的风力累积偏移。

## 江水与草木

`survey.js` 记录 33 块水域与 137 组芦苇、竹林、矮草和灌木。`water.js` 把岸线和草木根部的约束写入遮罩。`groves.js` 在分层时提取水面的弧形墨线，再叠加沿水流传播的波和受风雨影响的细纹。船离开后的水面在底图缓存更新时补好，和相邻水面一起起伏。波浪速度只由 `WAVE_SPEED` 调节，当前为试片的 1.35 倍。

## 瀑布、水车、人物和光影

- `falls.js` 记录六组跌水的分股边界。沿中线弧长求下落时间，入潭处用短弧水花。遮挡树枝和岩壁保留在水带之外。
- `mill.js` 在斜视的轮面上分离轮辐、桨板与轮后水道。绕固定轴心约 21 秒一圈，横梁与轴座最后覆盖，出水处绘出余波与水滴。
- `life.js` 以人物原画的身体局部作转身、俯身和抬手，渔具依托岸边支架升降。画中人物身份和具体动作属于本次演绎。
- `daylight.js` 在画心坐标上计算云影。阵雨离开时，水面的受光比山脚提前约 4.6 秒，题跋与装裱留在受光范围之外。风和水的独立测试冻结光照，场景测试另行验证雨后明暗变化。
- `premiere.js` 用可视高度换算相邻关键帧的运动速度，转向及换景时减速。镜头的秒数以 `program.js` 的各条旁白为原点。每次改动音轨时同时校验船位、人物和解说字幕。

## 自动展卷

`tour.js` 从右向左选择七组沿途景物，预先请求近景切片，按烟气、人物、船位与天气取景。近景间隔至少 12 秒。切片未能按时加载或人物没有入镜时可略过该景。首场雨尽量衔接长桥远景，后续雨景按天气时钟出现。自动推近时可随时暂停、拖动或选择「寻景」。点击「继续展卷」会从当前画面缓缓退回。「只看全景」让自动展卷保持原幅高度，手动放大仍可用。已设置减少动态效果的访客初始关闭自动展卷和动画，展卷模式预选全景。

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

在仓库根目录用本地 HTTP 服务托管 static。服务器需将 MP3 作为 audio/mpeg 返回并支持分段请求。安装 Playwright 及对应浏览器后运行下列测试。修改船、树、人物或遮挡后，再用 1、2、4、8 倍检查屋脊、桥栏、柳树、河岸及切片边界。

```sh
node artwork/qianli/test.cjs http://127.0.0.1:8692/qianli-cloth/
WEBKIT=1 node artwork/qianli/test.cjs http://127.0.0.1:8692/qianli-cloth/
node artwork/qianli/wind-test.cjs http://127.0.0.1:8692/qianli-cloth/
node artwork/qianli/water-test.cjs http://127.0.0.1:8692/qianli-cloth/
node artwork/qianli/scenes-test.cjs http://127.0.0.1:8692/qianli-cloth/
node artwork/qianli/tour-test.cjs http://127.0.0.1:8692/qianli-cloth/
node artwork/qianli/premiere-test.cjs http://127.0.0.1:8692/qianli-cloth/
WEBKIT=1 node artwork/qianli/premiere-test.cjs http://127.0.0.1:8692/qianli-cloth/
```
