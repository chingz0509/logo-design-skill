# Logo Design Skill

给 Codex 一个品牌名，比较不同造型和配色，导出可编辑的 SVG、几何制图、图标和宣传图。

![八个虚构品牌的标志在彩色成品、左右对照和几何制图之间切换。左上角显示当前阶段，其余八格依次展示早八面包、夜航、橘子电台、疾兔、花笺、织间、卷尾和出格。](examples/promo/logo-design-3x3.gif)

[彩色成品](examples/promo/marks.png) · [左右对照](examples/promo/split.png) · [几何制图](examples/promo/geometry.png) · [八个案例与源文件](docs/examples.md)

## 快速开始

[下载 Beta 5 安装包](https://github.com/chingz0509/logo-design-skill/releases/download/v0.1.0-beta.5/logo-design-0.1.0-beta.5.zip)，解压后在包含 `setup.cjs` 的目录运行以下命令。需要 Codex 和 [Node.js](https://nodejs.org/en/download) 18+。

```sh
node setup.cjs install
node setup.cjs verify
```

在 Codex 中输入这句话，把「早八面包」换成你的品牌名。

> $logo-design 为「早八面包」设计一个早餐店标志。先给我三个黑白方案，选定后再配色。

作品保存在项目的 `logo-output/`。PNG 导出和像素检查需要 [sharp](https://sharp.pixelplumbing.com/install/)。

[免安装试用与更新](docs/quickstart.md) · [问题反馈](https://github.com/chingz0509/logo-design-skill/issues) · [MIT 许可](LICENSE)
