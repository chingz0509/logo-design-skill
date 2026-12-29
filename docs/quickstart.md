# Logo Design · 0.1.0-beta.2

用 Codex 从品牌名设计标志，默认使用暖米白纸色与深橄榄灰。左页展示几何构造和设计说明，右页只展示标志。双击解压目录中的 **START.html** 阅读完整的中文安装、使用和排错教程。网页可离线阅读，设计时需要能读写本地项目并运行命令的 Codex 和 [Node.js](https://nodejs.org/en/download) 18+，建议用当前 LTS。

## 直接试一次

完整解压 ZIP，确认来源可信，在 Codex 打开包含 setup.cjs 的文件夹。把下面整段发给 Codex，替换品牌名即可。

> 请先运行 node setup.cjs check。SVG 自检通过后，按当前目录的 logo-design/SKILL.md 为「早八面包」设计 Logo。不给参考图，不看旧稿。你来选方向，只展示一款，先看左侧几何构造、右侧成品，再给我放大构造图和独立 SVG。没有 PNG 支持就只交 SVG。

在当前项目的 logo-output 文件夹查看本轮结果。免安装试用后，若要删除解压包，记得先移走作品。

## 想在其他项目使用

在包含 setup.cjs 的文件夹打开终端，逐行运行下列命令。自检失败先按 START.html 排错。“仅 SVG”可继续。

```sh
node setup.cjs check
node setup.cjs install
node setup.cjs verify
```

安装到个人主目录下的 `.agents/skills/logo-design`，遇到已有同名目录会停止。重启 Codex 后，在对话框输入下面这句。参见 [Codex 技能说明](https://developers.openai.com/codex/skills/)。

> $logo-design 给「早八面包」设计一个头像。不用字母，先给我看三个不同方向。

更新或卸载前，确认是本次安装的文件夹，将整个 logo-design 文件夹移出技能搜索目录并备份。更新时再从新包安装。不要删除整个 skills 文件夹。

## 试用范围

构思和筛选依赖模型，结果可能需要多轮调整。SVG 可编辑，字体可能被替换。PNG 和像素检查需要可选的 [sharp](https://sharp.pixelplumbing.com/install/)。本工具不做商标检索。请使用可公开的测试名，按 feedback.txt 自愿反馈，隐去敏感资料。
