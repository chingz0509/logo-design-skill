# Logo Design Skill

给 Codex 一个品牌名，比较原创方案，导出几何制图、单色成品、可编辑 SVG 和头像。

![八个虚构品牌的标志在彩色成品、左右对照和几何制图之间切换。左上角显示当前阶段，其余八格依次展示早八面包、夜航、橘子电台、疾兔、花笺、织间、卷尾和出格。](examples/promo/logo-design-3x3.gif)

[彩色成品](examples/promo/marks.png) · [左右对照](examples/promo/split.png) · [几何制图](examples/promo/geometry.png)

动图展示了八个虚构品牌的配色和几何构造。打开[双页展板总览](examples/overview.png)可以查看默认的单色稿，左页展示几何构造、设计说明和缩略标志，右页展示成品。

[早八面包](#早八面包) · [卷尾](#卷尾) · [夜航](#夜航) · [花笺](#花笺) · [织间](#织间) · [橘子电台](#橘子电台) · [疾兔](#疾兔) · [出格](#出格)

## 快速开始

1. 下载 [Beta 2 安装包](https://github.com/chingz0509/logo-design-skill/releases/download/v0.1.0-beta.2/logo-design-0.1.0-beta.2.zip) 并解压。需要 Codex 和 [Node.js](https://nodejs.org/en/download) 18+。
2. 在解压目录运行 `node setup.cjs install`，再运行 `node setup.cjs verify`。
3. 在 Codex 输入下面这句，将「早八面包」换成你的品牌名。

> $logo-design 为「早八面包」设计一个俏皮的早餐店标志。不要字母，先给我看三个不同方向。

作品默认保存在当前项目的 `logo-output/`。PNG 导出和像素检查需要 [sharp](https://sharp.pixelplumbing.com/install/)。[免安装试用、版本更新与排错](docs/quickstart.md)

## 作品示例

### 早八面包

![早八面包。吐司斜戴着一副墨镜。左边镜片上，映着两道晨光。](examples/toast/board.jpg)

[双页展板](examples/toast/board.svg) · [放大制图](examples/toast/construction.svg) · [透明标志](examples/toast/logo.svg) · [黑稿](examples/toast/mono.svg) · [头像](examples/toast/avatar.svg) · [设计参数](examples/toast/design.json) · [回到顶部](#logo-design-skill)

### 卷尾

![卷尾。尾巴从下巴绕过，向上卷成一枚小钩。两只眼睛同时望向尾尖。](examples/cat/board.jpg)

[双页展板](examples/cat/board.svg) · [放大制图](examples/cat/construction.svg) · [透明标志](examples/cat/logo.svg) · [黑稿](examples/cat/mono.svg) · [头像](examples/cat/avatar.svg) · [设计参数](examples/cat/design.json) · [回到顶部](#logo-design-skill)

### 夜航

![夜航。用一弯新月托起两片帆。两帆之间留出桅杆，右上角点一颗星。](examples/night/board.jpg)

[双页展板](examples/night/board.svg) · [放大制图](examples/night/construction.svg) · [透明标志](examples/night/logo.svg) · [黑稿](examples/night/mono.svg) · [头像](examples/night/avatar.svg) · [设计参数](examples/night/design.json) · [回到顶部](#logo-design-skill)

### 花笺

![花笺。六片花瓣围出一枚钢笔尖。笔尖的圆孔也是这朵花的花心。](examples/blossom/board.jpg)

[双页展板](examples/blossom/board.svg) · [放大制图](examples/blossom/construction.svg) · [透明标志](examples/blossom/logo.svg) · [黑稿](examples/blossom/mono.svg) · [头像](examples/blossom/avatar.svg) · [设计参数](examples/blossom/design.json) · [回到顶部](#logo-design-skill)

### 织间

![织间。四条折带首尾相接，围成菱形。交叉处留一道细缝，分出经纬的上下。](examples/weave/board.jpg)

[双页展板](examples/weave/board.svg) · [放大制图](examples/weave/construction.svg) · [透明标志](examples/weave/logo.svg) · [黑稿](examples/weave/mono.svg) · [头像](examples/weave/avatar.svg) · [设计参数](examples/weave/design.json) · [回到顶部](#logo-design-skill)

### 橘子电台

![橘子电台。橘子里藏着三条高低不同的音量柱。顶部一片斜叶，像收音机的天线。](examples/fm/board.jpg)

[双页展板](examples/fm/board.svg) · [放大制图](examples/fm/construction.svg) · [透明标志](examples/fm/logo.svg) · [黑稿](examples/fm/mono.svg) · [头像](examples/fm/avatar.svg) · [设计参数](examples/fm/design.json) · [回到顶部](#logo-design-skill)

### 疾兔

![疾兔。双耳向后掠，兔子正腾空而起。一道弧形留白勾出后腿的转折。](examples/wind/board.jpg)

[双页展板](examples/wind/board.svg) · [放大制图](examples/wind/construction.svg) · [透明标志](examples/wind/logo.svg) · [黑稿](examples/wind/mono.svg) · [头像](examples/wind/avatar.svg) · [设计参数](examples/wind/design.json) · [回到顶部](#logo-design-skill)

### 出格

![出格。取下「出」字右上方的一格。稍稍一转，它便跳出了方正的字框。](examples/han/board.jpg)

[双页展板](examples/han/board.svg) · [放大制图](examples/han/construction.svg) · [透明标志](examples/han/logo.svg) · [黑稿](examples/han/mono.svg) · [头像](examples/han/avatar.svg) · [设计参数](examples/han/design.json) · [回到顶部](#logo-design-skill)

## 复现示例

克隆仓库后，在根目录运行以下命令，即可用示例参数导出六份 SVG。

```sh
node logo-design/scripts/render.cjs examples/toast/design.json logo-output/toast
```

仅提供品牌名时，Codex 会重新构思。安装器只复制 [技能文件](logo-design/)，不安装示例。

[MIT 许可](LICENSE) · [问题反馈](https://github.com/chingz0509/logo-design-skill/issues)
