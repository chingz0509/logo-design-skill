# 八个虚构品牌

[单色展板总览](../examples/overview.png) · [入选色卡与色号](../examples/promo/swatches.png) · [24 组配色与小尺寸对比](../examples/promo/palettes.png)

按首页动图顺序排列。双页展板左侧是几何制图，右侧是成品。

| 品牌 | 展板 | SVG | 源文件 |
| --- | --- | --- | --- |
| 早八面包 | [预览](../examples/toast/board.jpg) · [矢量](../examples/toast/board.svg) | [制图](../examples/toast/construction.svg) · [透明](../examples/toast/logo.svg) · [黑稿](../examples/toast/mono.svg) · [头像](../examples/toast/avatar.svg) | [参数](../examples/toast/design.json) |
| 夜航 | [预览](../examples/night/board.jpg) · [矢量](../examples/night/board.svg) | [制图](../examples/night/construction.svg) · [透明](../examples/night/logo.svg) · [黑稿](../examples/night/mono.svg) · [头像](../examples/night/avatar.svg) | [参数](../examples/night/design.json) |
| 橘子电台 | [预览](../examples/fm/board.jpg) · [矢量](../examples/fm/board.svg) | [制图](../examples/fm/construction.svg) · [透明](../examples/fm/logo.svg) · [黑稿](../examples/fm/mono.svg) · [头像](../examples/fm/avatar.svg) | [参数](../examples/fm/design.json) |
| 疾兔 | [预览](../examples/wind/board.jpg) · [矢量](../examples/wind/board.svg) | [制图](../examples/wind/construction.svg) · [透明](../examples/wind/logo.svg) · [黑稿](../examples/wind/mono.svg) · [头像](../examples/wind/avatar.svg) | [参数](../examples/wind/design.json) |
| 花笺 | [预览](../examples/blossom/board.jpg) · [矢量](../examples/blossom/board.svg) | [制图](../examples/blossom/construction.svg) · [透明](../examples/blossom/logo.svg) · [黑稿](../examples/blossom/mono.svg) · [头像](../examples/blossom/avatar.svg) | [参数](../examples/blossom/design.json) |
| 织间 | [预览](../examples/weave/board.jpg) · [矢量](../examples/weave/board.svg) | [制图](../examples/weave/construction.svg) · [透明](../examples/weave/logo.svg) · [黑稿](../examples/weave/mono.svg) · [头像](../examples/weave/avatar.svg) | [参数](../examples/weave/design.json) |
| 卷尾 | [预览](../examples/cat/board.jpg) · [矢量](../examples/cat/board.svg) | [制图](../examples/cat/construction.svg) · [透明](../examples/cat/logo.svg) · [黑稿](../examples/cat/mono.svg) · [头像](../examples/cat/avatar.svg) | [参数](../examples/cat/design.json) |
| 出格 | [预览](../examples/han/board.jpg) · [矢量](../examples/han/board.svg) | [制图](../examples/han/construction.svg) · [透明](../examples/han/logo.svg) · [黑稿](../examples/han/mono.svg) · [头像](../examples/han/avatar.svg) | [参数](../examples/han/design.json) |

## 复现示例

下载仓库源码后，在根目录运行以下命令。发行版安装包不含示例素材。

```sh
node logo-design/scripts/render.cjs examples/toast/design.json logo-output/toast
node logo-design/scripts/kit.cjs examples/toast/design.json logo-output/kit
node logo-design/scripts/palette.cjs examples/promo/collection.json logo-output/colors
node logo-design/scripts/promo.cjs examples/promo/collection.json logo-output/promo
```

四条命令分别生成早八面包的单色稿、应用套件、八款标志的配色对照和彩色宣传图。首页动图另行制作。

[配色方法](../logo-design/references/color.md) · [图标与宣传图](../logo-design/references/delivery.md) · [返回首页](../README.md)
