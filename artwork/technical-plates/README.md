# 技术手记头图

这 33 张工程插画用 Python 绘制。每篇有独立的器件造型和构图，`plate.py` 统一投影、墨绿底色、金属反光与引线标注。网站直接使用仓库内的 WebP，日常构建无须执行绘图脚本。

在仓库根目录运行。依赖 Python 3、NumPy 和支持 WebP 的 Pillow 10.1 或更新版本，可用 `python3 -m pip install numpy 'Pillow>=10.1'` 安装。标注优先使用 macOS 的 Courier New，Linux 使用本机可用的等宽字体，字宽会略有区别。

```sh
python3 artwork/technical-plates/kernel.py
python3 artwork/technical-plates/shell.py
python3 artwork/technical-plates/ioart.py
```

每条命令也接受一个或多个文章编号，例如 `python3 artwork/technical-plates/ioart.py 036`。输出是 `assets/journal/covers/<编号>.webp` 中对应的 1120 × 548 原图。无障碍说明保存在 `data/postcovers.json`。

另有五张头图沿用相同的色彩与制图语言。030 使用首页原有的硬盘盘片与磁头拆解图。043、044、045 和 046 使用 ImageGen 绘制，构图分别取自文章中的核心意象或机制。

- **043 批处理与 Sub-Agent**。深色制图台上的钟表机构将工单打孔卡分到三座独立工位，末端仪表完成核验。以铜件、剖面和细引线表现批量调度、分工与验收。
- **044 上下文工程**。层叠的指令页在黄铜光圈前展开，一张经过筛选的指令页从右侧导轨送出，表现上下文随任务挑选、缩减的过程。
- **045 AI 时代，程序员如何自处**。深色制图台左侧敞开着黄铜工具模具与齿轮托盘，中央立着浑仪罗盘，铜质导轨引向右侧摊开的装帧手卷，表现走出“器”的定位、守住底盘并持续输入与输出。
- **046 穷佐罗**。深色制图台左侧是外露铜簧的四键老式机械按键组，中央为四支黄铜指针指向同一方象牙色单元的索引轮与铜咖啡杯，右侧的黄铜传声筒沿铜轨源源不断吐出成叠卡片，对照手工逐字敲码与语音驱动智能体的时代落差。
