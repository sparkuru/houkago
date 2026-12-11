# 设计参考摘要：Anthropic + Linear

来源：`/tmp/opencode/awesome-design-md/design-md/{anthropic,linear.app}/DESIGN.md`
（第三方分析，getdesign.md License；只提取规则并适配，不复制布局与素材）。

## Anthropic（Day 表面）

- 色彩：canvas `#faf9f5`、card `#f5f4ed`、strong `#e8e6dc`、
  hairline `#dedcd1`、hairline-strong `#c2c0b6`、ink `#141413`、
  muted `#5e5d59`、subtle `#87867f`、faint `#b0aea5`、primary `#141413`。
- 字体：display serif（80/500）与 display sans（52/700）混排；
  statement 41px；正文与控件用 sans；控件为小药丸/标签。
- 圆角：xs 4 / sm 8 / md 10 / lg 12 / xl 16 / full 9999。
- 间距：4/8/12/16/24/32/48；gutter 80；section 96。
- 按钮：primary 墨黑底 + 纸白字，36px 高，10px 圆角；
  secondary 用 `#e8e6dc` 底 + charcoal 字。
- 关键气质：安静、编辑式、留白大、颜色只出现在拼贴插画与极少数强调处。

## Linear（Night 表面）

- 色彩：canvas `#010102`、surface-1 `#0f1011`、surface-2 `#141516`、
  surface-3 `#18191a`、hairline `#23252a`、hairline-strong `#34343a`、
  ink `#f7f8f8`、muted `#d0d6e0`、subtle `#8a8f98`、
  accent `#5e6ad2`、success `#27a644`。
- 字体：自定义 sans，display 500–700 且负字距；UI 紧凑。
- 圆角：4/6/8/12/16/24/pill。
- 间距：4/8/12/16/24/32/48/96。
- 按钮：primary 8×14 padding、8px 圆角；hover 提亮、pressed 用 focus 色。
- 关键气质：近黑画布、hairline 分栏、面板而非重阴影、单一彩色只用于
  品牌/焦点/少量 CTA。

## 本项目适配

- 保留 Warm Club 的品牌暖色与教室主题；Day 表面用 Anthropic 的纸色纪律，
  Night 表面用 Linear 的暗色结构。品牌强调在 Day 为木色、Night 为灯色，
  焦点环统一青绿以保证对比与连续性。
- 不引入参考站点的营销布局、字体资产或插画；教室 SVG 由项目重绘。
- 圆角与间距取两套的交集并按各表面调整：Day 卡片 14/20 + 药丸；
  Night 面板 10–12 + 控件 8。
