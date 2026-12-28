# Logo Design Skill

给 Codex 一个品牌名，从多种构思中选出一个标志，导出几何构造图、可编辑 SVG 和头像。

![早八面包示例，左侧是圆弧构造与轮廓拆解，右侧是戴墨镜的吐司标志](examples/toast/board.png)

[放大构造图](examples/toast/construction.svg) · [透明标志](examples/toast/logo.svg) · [单色版](examples/toast/mono.svg) · [头像](examples/toast/avatar.svg) · [设计参数](examples/toast/design.json)

## 快速开始

1. 下载 [Beta 安装包](https://github.com/chingz0509/logo-design-skill/releases/download/v0.1.0-beta.1/logo-design-0.1.0-beta.1.zip) 并解压。需要 Codex 和 [Node.js](https://nodejs.org/en/download) 18+。
2. 在解压目录打开终端，运行 `node setup.cjs install`，再运行 `node setup.cjs verify`。
3. 在 Codex 对话框中输入下面的请求，将「早八面包」换成你的品牌名。

> $logo-design 为「早八面包」设计一个俏皮的早餐店标志。不要字母，先给我看三个不同方向。

作品默认保存在当前项目的 `logo-output/`。PNG 导出和像素检查需要 [sharp](https://sharp.pixelplumbing.com/install/)。[免安装试用与排错](docs/quickstart.md)

## 复现示例

Codex 负责构思和筛选，每次结果可能不同。要复现上图，克隆仓库后在根目录运行以下命令。

```sh
node logo-design/scripts/render.cjs examples/toast/design.json logo-output/toast
```

这会导出六份 SVG。示例独立存放，安装器只复制 [技能文件](logo-design/)。

[MIT 许可](LICENSE) · [问题反馈](https://github.com/chingz0509/logo-design-skill/issues)
