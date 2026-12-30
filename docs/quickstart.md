# Logo Design Skill · 0.1.0-beta.5

需要能读写本地项目、运行命令的 Codex 和 [Node.js](https://nodejs.org/en/download) 18+。解压后打开 `START.html` 可查看图文教程。

## 免安装试用

在 Codex 打开包含 `setup.cjs` 的文件夹，发送这段话。

> 运行 node setup.cjs check。自检通过后，按 logo-design/SKILL.md 为「早八面包」设计早餐店标志。先给我三个黑白方案。

选好方向后，继续指定配色和交付文件。

> 用第二稿对比三组配色，保留几何制图，导出 SVG、头像和一张 4:5 彩色宣传图。

作品默认保存在当前项目的 `logo-output/`。删除试用目录前请先移走作品。

## 安装与更新

在解压目录运行以下命令。再次安装前，请把旧版 `logo-design` 文件夹移出技能目录备份，安装器不会覆盖它。

```sh
node setup.cjs install
node setup.cjs verify
```

安装后在 Codex 输入 `$logo-design` 和设计要求。若未显示，重启 Codex。卸载时移走 `~/.agents/skills/logo-design`，保留其他技能。

## 常见问题

- 自检显示“仅 SVG”时仍可使用。PNG 导出和像素检查需要 [sharp](https://sharp.pixelplumbing.com/install/)，安装步骤见 `START.html`。
- 展板缺字时，请换用支持中文的字体。独立图形可单独导出。
- 本工具不做商标检索。提交[问题反馈](https://github.com/chingz0509/logo-design-skill/issues)前，请隐去客户资料和本地路径。
