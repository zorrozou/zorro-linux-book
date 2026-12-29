---
title: ext4recover 使用指南，如何从 ext4 镜像找回误删文件
linkTitle: ext4recover 使用指南
description: 用独立测试镜像练习 ext4 文件恢复。从构建 ext4recover_v5 到读取日志副本，检查 manifest.tsv 清单并逐字节验证候选文件。
shareImage: home-orbit/media/storage.webp
outputs: [HTML]
---
## 删除后还有哪些线索？

目录项记录着文件名和 inode 号，inode 又把文件的逻辑位置和磁盘上的数据块联系起来。文件删除后，这些线索可能先后消失。ext4 的日志中有时还留有较早的元数据副本。先试日志模式，可以检验这些旧记录能否把数据重新串起来。

## 在一份练习镜像上运行

使用你自己准备的、已卸载的 ext4 文件系统镜像副本。镜像中应有一个事先保存了内容副本、随后已删除的样本文件。整盘镜像中如有多个分区，应先确认目标文件系统的边界。保留源盘和原始镜像，恢复目录放在另一文件系统上。

在 Linux 安装编译工具及 libext2fs、libcom_err 开发库。进入仓库的 improved 目录，将示例中的两个绝对路径换成练习镜像和新的输出目录。

```bash
git clone https://github.com/zorrozou/ext4recover.git
cd ext4recover/improved
make -f Makefile_v5
./ext4recover_v5 --journal --dir /mnt/output/ext4-run /mnt/images/ext4-test.img
```

## 怎样判断恢复结果？

先看输出目录的 `manifest.tsv`。按类型和置信信息筛出候选文件，再与保留的样本逐字节比较。将下面的路径换成实际位置。

```bash
cmp /mnt/reference/sample.bin /mnt/output/ext4-run/candidate.bin
```

`cmp` 返回 0 才表示两份内容完全相同。没有参考副本时，可以检查文件格式和可读性，不能据此证明每一字节都已还原。

如果日志里没有留下足够的记录，可以再了解工具的 extent 扫描和文件特征扫描。数据块被覆盖后，仅凭旧文件名或 inode 号无法还原原来的内容。

## 为什么日志模式可能找不到样本？

假设目录里仍能辨认文件名，但日志中保存对应 inode 的旧记录已经轮换出去。此时日志模式可能没有命中，文件名也无法告诉你所有数据块的位置。小文件如采用内联存储，还需检查文件系统特性。可把自己的内核和 e2fsprogs 版本与[项目测试环境](https://github.com/zorrozou/ext4recover/blob/main/STATUS.md)对照，再查阅[磁盘格式兼容说明](https://github.com/zorrozou/ext4recover#compatibility)。
