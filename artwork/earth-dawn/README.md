# 《晨光》球面渲染

镜头在地球北纬 22° 上空，画面旋转 23°。两者都是取景参数。地球自西向东旋转，太阳方向固定在赤道平面内。用地轴与太阳单位向量的点积求反正弦，就得到太阳直射纬度。此处固定为 0°，近似春分和秋分的瞬间。晨昏线穿过两极，其屏幕投影可随视角呈现为弧线。地面上的明暗取决于法向与太阳方向的点积。

这段 24 秒的循环短片省略公转、折射和月球的轨道运动。月球大小、距离、位置和大气辉光作构图处理。太阳在镜头外。海面光斑来自视线方向和太阳方向的半角向量。

## 几何检查

在 macOS 上编译。仅检查几何时不需要纹理文件。

```sh
clang++ -std=c++17 -O3 -ffast-math -fblocks orbit.cpp -o orbit
./orbit --check
```

逐帧检查 720 帧的光源和直射纬度。东经 120° 在第 16 帧过晨线，第 376 帧过昏线，间隔半周。帧号从 0 开始。

## 纹理与成片

使用[地球与四季的纹理目录](https://zorrozou.online/earth-sun-seasons/textures/SOURCES.md)中的原始文件。云量为 NASA Goddard 的 Reto Stöckli 制作的 MODIS 合成图。地形源自 Tozer 等人 (2019) 的 [SRTM15+](https://doi.org/10.1029/2019EA000658)。月面反照率来自 [NASA LRO](https://svs.gsfc.nasa.gov/4720/)。

在临时工作目录中准备无注释的 P6 RGB 8 位 PPM 纹理。保持等距圆柱投影，宽度为 2 的整数次幂。地形图转换时保留 RGB 原通道并丢弃透明度。

| 源文件 | 渲染输入 | 尺寸 |
| --- | --- | --- |
| Earth_day_8k.jpg | day.ppm | 8192 × 4096 |
| Earth_lights_8k.jpg | night-soft.ppm | 4096 × 2048 |
| cloud-cover.webp | cloud.ppm | 2048 × 1024 |
| earth-relief.png | relief.ppm | 2048 × 1024 |
| lro-albedo.webp | moon.ppm | 2048 × 1024 |

将编译出的 orbit 放在输入文件旁。用 FFmpeg 生成母版，再用两遍编码生成网页视频。封面取母版第一帧。

```sh
./orbit 2592 1188 720 0 720 | ffmpeg -f rawvideo -pixel_format rgb24 -video_size 2592x1188 -framerate 30 -i - \
  -vf 'scale=1728:792:flags=lanczos:out_color_matrix=bt709,format=yuv420p' \
  -an -c:v libx264 -crf 14 -preset fast -threads 6 -colorspace bt709 -movflags +faststart master.mp4
ffmpeg -i master.mp4 -an -c:v libx264 -preset slow -b:v 744k -g 120 -pix_fmt yuv420p -colorspace bt709 -pass 1 -f null /dev/null
ffmpeg -i master.mp4 -an -c:v libx264 -preset slow -b:v 744k -g 120 -pix_fmt yuv420p -colorspace bt709 -pass 2 -movflags +faststart earth.mp4
ffmpeg -i master.mp4 -frames:v 1 poster.png
cwebp -q 90 -m 6 poster.png -o earth.webp
```
