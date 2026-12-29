---
title: xfsrecover 使用指南，怎样验证 XFS 误删文件的恢复结果
linkTitle: xfsrecover 使用指南
description: 在 Linux 上构建 xfsrecover，对 XFS 测试镜像执行只读扫描。对照 manifest.json、数据文件和候选路径，识别部分恢复与估算大小的结果。
shareImage: home-orbit/media/storage.webp
outputs: [HTML]
---
## 目录、文件和路径要分开看

在 XFS 上，目录里的名字、inode 中的记录和文件的数据区可能保留了不同程度的线索。工具结合分配组内的元数据、日志等信息寻找候选文件。一个熟悉的文件名只能帮助定位，校验时还需要回到数据本身。

## 用测试镜像练习

准备一份已卸载的 XFS 文件系统测试镜像副本，另外保留删除前的已知样本。选择另一文件系统上的空目录存放输出，镜像应位于输出目录之外。不要在原盘上做写入实验。

按仓库构建说明安装 Meson、Ninja 和所需开发库。在 Linux 下执行下面的命令，替换镜像与输出路径。示例使用默认的误删恢复模式。

```bash
git clone https://github.com/zorrozou/xfsrecover.git
cd xfsrecover
meson setup build
meson compile -C build
./build/db/xfsrecover -o /mnt/output/xfs-run /mnt/images/xfs-test.img
```

## 从清单回到数据

1. 打开 `manifest.json`，查看文件大小、来源通道和路径线索。优先核对与已知样本相符的候选项。
2. 到 `files/` 查找实际数据。目录树 `tree/` 可能只有路径候选。留意 `.partial` 和 `PARTIAL` 标记，单独记录不完整结果。
3. 遇到 `size_estimated` 时，文件末尾的位置仍有不确定性。用删除前保存的独立副本逐字节比对。

```bash
cmp /mnt/reference/sample.bin /mnt/output/xfs-run/files/candidate.bin
```

把候选名换成清单中的实际文件。返回 0 表示这一个样本的内容一致。若多个路径指向同一份数据，仍要分别核对原名和目录层级。

## 有名字，为什么内容仍可能不对？

例如，目录里找到一个熟悉的路径，清单也给出了大小相符的文件，`cmp` 却在中间某处报出差异。旧路径与当前 inode 的关联可能已经变化，原有的数据块也可能被重用。把这一项记为未通过校验，保留清单和样本，再比较其他候选。涉及外部日志、较新格式或复杂硬链接时，先核对项目的[已知边界](https://github.com/zorrozou/xfsrecover/blob/master/docs/roadmap.md)。
