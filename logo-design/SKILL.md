---
name: logo-design
description: 根据品牌名设计 Logo，或评审、修改已有标志。适用于比较造型与配色、绘制几何构造图，以及导出 SVG、图标和宣传图。
---

# Logo Design

## 先确认任务范围

- 只要求分析、学习或暂不出图时，停在相应环节。只给名字就能开始原创。使用用户给出的名称、语言、用途、禁用项和偏好，未知的英文名留空。想先选方向时，用一个简短问题给出不同选择，等待选择。明确让你决定时直接做。
- **无参考**只读本技能的方法、参数、脚本和当轮自己画的稿。跳过案例、旧作品、其他会话和外部图片。用户明确不看旧稿时只保留文字约束。品牌专属想法和路径放在作品目录。
- 只改局部或指定稿导出时跳到第四、六步。区分相对偏好、喜欢某处和确认定稿。获准看旧稿时保留原图与源文件。若只有图片，重绘稿单独标明。
- 已有作品只要试色、换色或制作宣传图时，从[品牌色彩设计](references/color.md)开始。按指定用途参照[宣传与交付](references/delivery.md)，保留原图形。彩色宣传图独立于评稿双页。

以下命令中 SKILL_DIR 指本技能目录，ROUND 默认使用当前项目下 logo-output/ 内本轮新建的独立目录。作品放在技能目录之外，不覆盖旧稿。所有比较都需实际打开文件。绘制者自检会受已有记忆影响，禁止声称是独立受众测试。

## 一、确定要解决的视觉问题

读[构思方法](references/art-direction.md)和[评审方法](references/judgment.md)。新作或大幅重构依次进行。

```sh
node "$SKILL_DIR/scripts/concept.cjs" start "$ROUND" "$NAME"
```

在 brief.json 分开记事实和假设。reading 指第一眼需要出现的印象，avoid 指最危险的误读或俗套。mood 写希望达到的气质和过头后的区别，motion 写黑白块如何组织方向，expression 写会改变感受的局部。抽象标志可写关系和节奏。只给名字时推测用途要标明假设。

在 facts、assumptions、audience 和 uses 记下已知信息、推断、受众及最小使用场景。行业明确且允许参考时，起稿前按[同行观察与复查](references/art-direction.md)记录同行共性、要保留的识别线索和想避开的处理。无参考时跳过起稿前调研和后续同行比较。行业未知时按用途假设独立构思。

## 二、先换想法，再换画法

1. 开放式新作默认先在 longlist 写 8–12 条一句话构思，尝试至少两种构形办法。试一种直觉解法，再从行为、结果、气质或材料中任选入口。禁止字母时直接用非文字关系。禁止按品牌、行业或形容词分配固定轮廓。方向已定、快速草案或局部修改按需精简。
2. 先用小幅黑白草图找重心、主次与最大空白。比较同一立意的不同构造，也比较不同立意。保留 2–9 个能说出结构差别的方向。每个 family 记录 intent、operation，以及改回常规处理会失去什么 ifGeneric。变色、移动小装饰和调整粗细归入原方向。
3. 优先挑出读得清、与用途相符且彼此差别最大的三个方向，只把入选项放进 ideas。每个方向在 drafts/ 写一份同品牌的[设计 JSON](references/geometry.md)。显式标记 stages，0 是主体，1 是关键结构，2 是附饰。承担辨识的负形在结构层保留。需要时查[方法卡](references/decisions.md)，有机造型可按副本中提供的实验组织第一轮，查[构形实验](references/form-lab.md)。

## 三、判断哪一稿值得精修

```sh
# 可选。草图路径格式见构思方法
node "$SKILL_DIR/scripts/sketch.cjs" "$ROUND/paths.json" "$ROUND/sketch.svg"
node "$SKILL_DIR/scripts/concept.cjs" check "$ROUND" "$ROUND/jury"
# 只看 structure，填写 first.json
node "$SKILL_DIR/scripts/jury.cjs" reveal "$ROUND/jury"
# 查看 panel、checks.json，填写 ballot.json
node "$SKILL_DIR/scripts/jury.cjs" close "$ROUND/jury"
```

先看哪几块连成整体，再看最大留白会不会截断动作。随后恢复细节，检查表情、字腔或点缀是否带来错误的第二读法。允许有益多义。结构失配要换方向，立意成立但执行不佳可另画一稿。重合率、面积和节点检查只提示需要复看之处。redraw 时另开目录修改并重审。

## 四、保住性格，校正视觉重量

有同行样本时，匿名评稿后用 shelf.cjs 做[同行复查](references/art-direction.md)。若关键轮廓易混淆，先调整结构并重审。黑白稿成立后再验证配色。

按[曲线与光学校正](references/curves.md)检查。比较原稿和只动一个变量的两侧变化。先看轮廓、疏密与内外边，再看极值、接点和收口，最后恢复真实位置。能看见的变化要能解释收益和代价。越规整越没特点时退回原稿。

```sh
node "$SKILL_DIR/scripts/curves.cjs" "$DESIGN_JSON" "$ROUND/flow"
node "$SKILL_DIR/scripts/review.cjs" "$ROUND/check" "$DESIGN_JSON"
```

review 需要 sharp。检查留白、细线、重心和独立小块。无 sharp 可用 silhouette.cjs 输出 SVG 对照，说明未做像素检查。依赖小尺寸的用途若表现不佳，单独调整图标后重验。

### 品牌配色

需要品牌色、彩色成品或宣传图时，按[品牌色彩设计](references/color.md)先定背景与主体的明暗关系。默认同形试三组，优先试浅暖底或浅灰绿底配有色主体、冷深底配暖白主体，再按品牌做一组有理由的变化。鲜色优先给有识别作用的形，文字呼应图形。用户指定色和场景优先，黑白稿或严格色规按需简化。

比较色彩分工、面积、灰度与小尺寸，说明取舍。合集再看相邻色与整体节奏。收到选色反馈时按品牌核对入选项与同形备选，保留已选色。新作仍做第五步复核，只给最终入选图形导出彩色版本。独立色稿与几何评稿分开保存。

## 五、成稿与普通处理对照

为本轮自画一份同用途、同等完成度的常规稿，放在第一个输入位置。它只作对照。可交付的简版放在后续候选中。见[成稿复核字段](references/judgment.md)。新作与大改用以下流程。

```sh
node "$SKILL_DIR/scripts/proof.cjs" observe "$ROUND/proof" "$ROUND/control.json" "$DESIGN_JSON"
# 只看 glance，填写 first.json
node "$SKILL_DIR/scripts/proof.cjs" reveal "$ROUND/proof"
# 看 panel 和 context，填写 ballot.json
node "$SKILL_DIR/scripts/proof.cjs" close "$ROUND/proof"
# 仅 selected 后执行
node "$SKILL_DIR/scripts/proof.cjs" export "$ROUND/proof" "$SVG_DIR" "$PNG_DIR" "$PREFIX"
```

必须说出具体对手占优之处和胜稿可见的收益。若核心误读仍在、平局或靠文案才能分胜负，退回重做。别改选票来绕过失败。保留 decision.json 与简短 review.md。用户只要一版时只展示胜稿。如反复未达目标，明确说明限制，探索稿标明状态。

## 六、展示与交付

用户只需选方向时，第三步后可直接到这里。默认比较三个不同轮廓，按指定数量优先。逐款指出第一眼特征和最小用途的取舍，明确推荐哪款、为什么。需要分阶段选择时停在这里，等选定后精修复核。局部修改可用 --from 追踪原稿和变体。仅过程稿、用户指定稿或局部校正可直接 render。新作定稿使用上一步 export 的原文件。用户要全套或已指定应用场景时，定稿后按[宣传与交付](references/delivery.md)追加对应文件。

```sh
node "$SKILL_DIR/scripts/compare.cjs" "$ROUND/compare.svg" "$A" "$B" "$C"
node "$SKILL_DIR/scripts/compare.cjs" "$NEXT/compare.svg" --from B "$B" "$B1" "$B2"
node "$SKILL_DIR/scripts/render.cjs" "$DESIGN_JSON" "$SVG_DIR" "$PNG_DIR" "$PREFIX"
# 如需分别保存左右两页，再执行
node "$SKILL_DIR/scripts/plate.cjs" "$DESIGN_JSON" "$SVG_DIR" --png
```

初稿、改稿、定稿默认使用纸色双页，先看展板，再看放大制图。用户指定的版式或品牌色优先。指定色只应用在需要的范围，保持辅助线可见。

- 默认暖米白纸色 `#F3F0E7`，深橄榄灰墨色 `#494635`。两页各为 4:5。轻微纸纹只用于展示，独立标志保留干净矢量轮廓。
- 在复核前写好 `caption`，用两句短话说明看得见的造型关系和创意，每行不超过 21 字。多款用 `folio` 按展示顺序编号。参数见[几何约定](references/geometry.md)。
- 设计评审的首页保留完整双页。专门选色时先看同形配色对照。面向社交媒体的宣传图、封面与作品合集默认用彩色作品卡，优先展示成品，制图放在后续页或单独附上。

1. 直接展示 **board**。左页顶部是品牌名，网格中呈现真实辅助圆、延长线、节点、矩形分块和半透明轮廓，页脚放两行说明与缩略标志。右页只居中展示同源单色成品，保留充足留白。逐个检查独立小块与混合轮廓。
2. 紧接着展示 **construction** 放大构造图。再附独立文件。对比表、头像和链接只作补充。
3. 打开实际两图核对预览宽度下辅助线清楚、无越界、右侧无辅助线、名称无缺字。若有像素或矩形结构，按[几何约定](references/geometry.md)用 modules.cjs 核对分块清单与图形。明确区分真实等距像素网格和不等宽的矩形分解。定稿在本轮目录另存实际导出稿参数为 design.json，给出作品文件夹、展板和独立 SVG 的链接。另看透明、单色和头像，核对圆裁及 16、32 像素。文字可编辑，缺字体时可能替换。说明实际检查范围与残留风险。

SVG 使用 Node.js 18+。仅需 SVG 时 export 或 render 省去最后两个参数，plate 去掉 --png。PNG 需要 sharp。先在技能目录用 node -e "require('./scripts/output.cjs').sharpForPNG()" 检查。缺少依赖时继续交付 SVG，说明未执行的像素检查，不自动安装依赖。前缀使用英文字母、数字、下划线或短横线。使用新的输出目录避免覆盖。工具不负责审美评分、路径布尔合并或商标检索。
