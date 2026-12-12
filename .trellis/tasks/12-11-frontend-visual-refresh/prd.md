# 前端视觉体系重构：参考 awesome-design-md 优化 UI/UX

## Goal

在保留现有功能与交互体验的前提下，参考 awesome-design-md 中的设计语言，对
`packages/kyoushitsu-react` 的 UI/UX 进行可破坏性重构与视觉体系升级。

## Background

- 前端框架：React 19 + Vite 8 + TanStack Router/Query + Tailwind CSS 4。
- 现有视觉体系：Warm Club（暖纸/木色/衬线标题），token 层级位于
  `packages/kyoushitsu-core/src/theme/theme.css`（primitive → semantic →
  component），页面样式集中在
  `packages/kyoushitsu-react/src/styles/index.css`（约 2300 行）。
- UI 原语：`src/components/ui/{alert,button,card,input,label}.tsx`。
- 页面与功能区：`routes/home.tsx`（入口/身份）、`routes/room.tsx`
  （播放器、弹幕、聊天、番組表、治理、控制条、来源面板）。
- 参考仓库：`/tmp/opencode/awesome-design-md`（github.com/VoltAgent/awesome-design-md），
  含 134 份 `design-md/<site>/DESIGN.md` 设计系统分析。

## Decisions

- D1（2026-12-11）：设计语言采用 **Anthropic + Linear** 组合。入口/身份等浅色
  区域取 Anthropic 的暖象牙纸感、衬线+无衬线混排、药丸控件；房间/播放器/聊天
  等密集界面取 Linear 的近黑面板、hairline 边框、单一彩色强调。只提取
  token/排版/规则并适配应用 UI，不照搬营销页布局。
- D2（2026-12-11）：重构边界为“视觉 + 组件结构”。可重写样式层、ui 原语与
  页面/组件的 DOM 结构，但不改业务逻辑、数据流、播放器驱动、房间会话与 WS 行为。
- D3（2026-12-11）：**单主题双表面**。同一主题内同时定义浅色编辑面（入口/身份）
  与深色放映面（房间/播放器/聊天）；不引入主题切换器。token 继续在
  `kyoushitsu-core/src/theme/theme.css` 统一维护，React 层只消费。
- D4（2026-12-11）：字体采用**系统字体栈精修**，不引入字体资产；通过字号、
  字重、字距与行高营造编辑感。
- D5（2026-12-11）：验收 = **全量回归 + browseros-neo 视觉走查**。自动化门禁
  （lint、typecheck、单测、Playwright desktop/phone、build）全绿，并用
  browseros-neo 浏览器实际打开页面做视觉体验验收。
- D6（2026-12-11）：交付形态 = **单任务分阶段**：先入口/身份（浅色编辑面），
  视觉确认后再做房间/播放器/聊天（深色放映面），共享同一套 token。
- D7（2026-12-11）：品牌主题保留，教室插画与字样按新体系重绘适配；
  不丢“放課後/教室”的项目性格。
- D8（2026-12-11）：房间页允许**全面重想**信息架构与交互布局，但功能集与
  行为契约不变，所有功能必须仍可达。
- D9（2026-12-12）：用户同意在本任务中加入共同观看体验。沿用 After Hours 昼夜视觉，
  参考哔哩哔哩「一起看」的操作逻辑。以两人从邀请到换片能连续观看、交流为目标。
  允许前端局部交互调整，继续遵守 D2。此次确认范围仅为更新计划。

## Requirements

- R1：从 awesome-design-md 中选择一款或多款设计语言作为新视觉体系依据
  （已定：Anthropic + Linear）。
- R2：允许破坏性重构（布局、组件结构、样式层都可改）。
- R3：保留现有功能与交互体验（行为契约不变）。
- R4：响应式需继续覆盖桌面与手机（现有 e2e 含 desktop/phone 项目）。
- R5：品牌主题保留并重绘适配。
- R6：房间信息架构可全面重想。
- R7：手机优先保障观看连续性。查阅聊天、出席或番組表时能继续看画面，输入时能看清草稿与发送操作。
- R8：交流跟随最新消息，翻历史时保持阅读位置，有新消息可一键返回。切换面板和全屏保留草稿。
- R9：空房间按权限引导添加影片、邀请朋友。播放中以轻量提示说明可可靠识别的共同观看事件。

## Out of Scope

- 后端、WS 协议、数据库与 HTTP 契约。
- 业务逻辑、权限模型、播放器驱动与房间会话行为。
- 新功能（主题切换器、新面板能力等）。
- 字体资产、图库素材、生产部署与推送。

## Acceptance Criteria

- [ ] A1：Day/Night 双表面 token 在 `kyoushitsu-core/theme.css` 中定义并由 React
  消费；组件中无硬编码品牌色（grep 验证）；旧 token 别名在收尾阶段删除。
- [ ] A2：入口/身份页的恢复、登录、注册、创建、加入、错误与撤销流程不变；
  `entry-desktop` / `entry-phone` e2e 通过；教室插画保留且 `entry.hint` 仅出现一次。
- [ ] A3：部室全部功能可达且行为不变：播放器、全屏、cinema、弹幕、聊天、
  番組表、出席、治理、来源、`+` 菜单、复制链接、重连；room/media/danmaku/baidu
  e2e 通过（选择器仅允许等价更新并逐条说明）。
- [ ] A4：桌面、iPad、短/高视口与 375px 手机无横向溢出、无控件遮挡；
  composer 可达；触控目标 ≥44×44；safe-area 正确。
- [ ] A5：可访问名称保留或等价；键盘路径完整；焦点可见；reduced-motion 生效。
- [ ] A6：`lint`、`typecheck`、单测、配置内全部 Playwright 项目与 `build` 全部通过。
- [ ] A7：browseros-neo 实际走查入口、身份、部室、cinema、全屏、弹幕、聊天、
  番組表、治理、来源与等待/错误态，并记录截图/结论；八维自检无已知明显问题。
- [ ] A8：旧 CSS 与死代码清理完成；`.trellis/spec/trellis-plus/visual-experience.md`
  视觉方向已更新。
- [ ] A9：手机竖屏长列表下，浏览消息、成员和番組表时播放器留在视野内，切换不重载。
  真机软键盘弹出、收起及横屏下输入与发送可达，空间不足时优先保证输入，收起后恢复观看位置。
- [ ] A10：验证停在底部、上翻、切到其他面板、收到多条消息、一键返回、成功发送和失败保留草稿。
  不抢焦点，不把正在读历史的人拉到底部。
- [ ] A11：有权限者能从空房添加影片并复制邀请链接，无权限者看到可执行的下一步。
  播放后收起引导。入室、暂停、跳转反馈有数据依据，无法可靠判断的事件记录限制，不猜测操作者。
- [ ] A12：桌面与手机完成双人场景（见 implement.md 阶段 5B），记录两端最终播放状态、
  消息可见性、草稿与权限结果，列明未验证项。
