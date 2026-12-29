# 汴水一程

《清明上河图》交互展台在 `static/qingming-cloth/`。从 `index.html` 进入，首次播放十四章有声导览《一卷画的身世》，全长 9 分 37 秒。听完后可自由展卷。带 `?screening=1` 的地址每次都从开头重放。解说全文、题跋、印鉴和递藏考据在 `notes.html`。印谱十六处均可定位回原画，如 `#seal-9` 指向城外的嘉庆鉴赏印。人物、牲畜、舟船与草木的逐处对照在 `cast.html`，可按名称、所在画段、活动内容和序号检索。

## 底本与分层

- [故宫博物院藏品档案](https://www.dpm.org.cn/collection/paint/228226.html)提供题名、尺寸与画面说明。[维基共享资源公有领域扫描图](https://commons.wikimedia.org/wiki/File:Alongtheriver_QingMing.jpg)是分层和局部细看的底本。扫描为 38,414 × 1,800，画心两端保留部分装裱。登记坐标沿用网站的 16,384 × 768 原图，原点在左上，阅读方向从右至左。8 倍是浏览倍率。
- 四段 `register-*.js` 逐个登记画中可辨轮廓。每行依次为头部横纵坐标、半宽、称呼、动作脚本、动作类型、朝向、组内时差。可选末项记录手、耳、蹄或随身物的位置和行程。称呼和情节是数字演绎，人物被遮挡、轮廓重叠或夸张处有判断空间，数量仅用于核对本版制作。图录的细圈表示原画位置。运动中的人物可能离开原位。
- `existing` 指独立绘制的场景动作，参见 `crowd.js`、`canal.js` 和 `perches.js`。同船乘客随船，群体可共用一块剪影。货包下的双腿、驮队四蹄、绳和橹各自运动。`still` 表示不增补被遮掉的肢体。其余角色由 `gestures.js` 依据个人剧本、动作类型和延时驱动。相邻角色的颜料归属按各自关节的距离划分。
- `register-east.js` 另有全卷舟船表，半宽对应船长的一半。行船、靠岸与挽纤分别处理。泊船只在有水的一面表现缆绳、船舵或水痕，桥下的船在抵近和落桅之间循环。草木按 `flora.js` 的相邻树丛划分，`groves.js` 逐层提取枝条墨色，风场与招幌、炊烟、局部阵雨共用。无 WebGL 2 时保留二维景物，绢面弹性和树梢着色器不能完全呈现。
- 录音、字幕与推镜以 `program.js` 的分句时间为准。配乐《汴水一程》按十一段乐章衔接，`score.py` 文件头附有重建命令。旁白为普通话合成女声。
- 金张著的卷后题跋图片取自[书格《清明上河图系列》](https://old.shuge.org/ebook/qing-ming-shang-he-tu/)，故宫博物院藏。[原图](https://cdn.shuge.org/uploads/2017/03/qing-ming-shang-he-tu10.jpg)保留原分辨率，`folios.js` 在播放时按六列墨迹的位置取景。杨准、李东阳、冯保的短引以印刷体另排，出自[余辉《张择端〈清明上河图〉卷跋文考释》附录](https://img.dpm.org.cn/Uploads/File/2018/06/04/u5b150c65d4a66.pdf#page=17)。

## 重建和验证

已有静态资源可直接部署。重建请使用 Node 22 及 sharp 0.34，测试另需 Playwright、Chrome 和 WebKit。改动坐标、半径、顺序、独立动作或关节后，须同步重建两张动作贴图。切片和动作图集构建都校验扫描图 SHA-1 为 `5adcde2072c563ba48a4f2a8758f2b466e0e540b`。

```sh
node artwork/qingming/tiles.cjs /path/to/Alongtheriver_QingMing.jpg
node artwork/qingming/parts.cjs /path/to/Alongtheriver_QingMing.jpg
node artwork/qingming/guide-images.cjs
node artwork/qingming/serve.cjs
```

画记里的虹桥、十六处印迹和张著跋预览由 `guide-images.cjs` 从原有切片和题跋照片生成。移动端等到有声导览播放后再加载高清图和动作图，重访自由展卷时直接加载。

测试时使用另一终端，默认访问本地 8786 端口。可通过第一个参数改为其他以斜杠结尾的展台网址。`entry-test.cjs` 同时检查画展目录、两卷画记和移动端加载顺序，参数使用站点根网址。

```sh
node artwork/qingming/entry-test.cjs
node artwork/qingming/cast-test.cjs
node artwork/qingming/guide-test.cjs
node artwork/qingming/branches-test.cjs
node artwork/qingming/scenes-test.cjs
node artwork/qingming/tour-test.cjs
node artwork/qingming/test.cjs
WEBKIT=1 node artwork/qingming/test.cjs
node artwork/qingming/premiere-test.cjs
WEBKIT=1 node artwork/qingming/premiere-test.cjs
```

固定镜头抽样检查每个有动作的人物或动物在原位附近是否有像素变化。密集人群仍须结合「原画定位」人工检查相邻遮挡。枝梢测试关掉光照、人物和船只动画，单独检查各处风动和邻近静区。分镜测试检查静区、明暗、主体和不同宽高比下的取景。有声测试从头实际加载音轨，加速到结尾并核对首次观看、刷新、切到后台、回访和重播。
