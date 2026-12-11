# 设计：前端视觉体系重构（Anthropic + Linear）

## 1. 方向与原则

- 参考：`awesome-design-md` 的 Anthropic（暖象牙纸、衬线/无衬线混排、药丸控件、
  编辑式留白）与 Linear（近黑面板、hairline 边框、紧凑信息密度、单一彩色强调）。
- 只提取 token、排版规则与组件纪律；不复制营销页布局、文案或素材。
- 双表面：**昼（Day）** = 入口/身份等浅色编辑面；**夜（Night）** = 部室/播放器/
  聊天等深色放映面。同一套主题 token，不做运行时主题切换。
- 品牌主题保留：教室插画与“放課後”字样重绘适配，不丢项目性格（PRD D7）。
- 行为契约不变：路由、身份恢复、房间会话、WS、播放器驱动、权限与命令全部不动。

## 2. Token 架构

继续使用 `packages/kyoushitsu-core/src/theme/theme.css` 的
primitive → semantic → component 三层，`:root[data-theme="warm-club"]` 保持为
唯一主题键（避免触碰 `theme.ts` 与 core 测试）。新增“表面”语义而不是第二套主题：

```css
/* Primitive additions: editorial paper + studio black */
--primitive-paper-25: #faf9f5;
--primitive-paper-75: #f5f4ed;
--primitive-paper-200: #e8e6dc;
--primitive-hairline-100: #dedcd1;
--primitive-hairline-200: #c2c0b6;
--primitive-ink-950: #141413;
--primitive-ink-500: #5e5d59;
--primitive-ink-400: #87867f;
--primitive-studio-1000: #010102;
--primitive-studio-950: #0f1011;
--primitive-studio-900: #161719;
--primitive-studio-800: #1f2022;
--primitive-studio-hairline: #262628;
--primitive-studio-hairline-strong: #3a3a3d;
--primitive-studio-text: #f7f8f8;
--primitive-studio-text-muted: #a1a1a6;
--primitive-studio-text-subtle: #6e6e73;
--primitive-lantern-500: #d7a45e; /* 夜间暖色强调，与木色同族 */
```

语义层按表面分组：

| 角色 | Day（入口/身份） | Night（部室/播放器） |
| --- | --- | --- |
| canvas | `#faf9f5` | `#010102` |
| surface | `#f5f4ed` | `#0f1011` |
| surface-raised | `#ffffff` | `#161719` |
| surface-muted | `#e8e6dc` | `#1f2022` |
| text | `#141413` | `#f7f8f8` |
| text-muted | `#5e5d59` | `#a1a1a6` |
| text-subtle | `#87867f` | `#6e6e73` |
| border | `#dedcd1` | `#262628` |
| border-strong | `#c2c0b6` | `#3a3a3d` |
| accent（品牌/主操作） | 木色 `#6c421f` | 灯色 `#d7a45e` |
| focus-ring | 青绿 `#2f7669` | 青绿亮 `#7fb8ad` |
| danger | `#a8443f` | `#e08a85` |

规则：

- Day 的主按钮用墨黑（`#141413`）底 + 纸白字，木色仅作品牌强调（kicker、链接、
  选中标记）；Night 的主按钮用灯色底 + 近黑字，其余操作走 hairline 幽灵按钮。
- 焦点环两表面都使用青绿族，保证对比且延续现有 `--color-focus-ring` 语义。
- 旧 token 名保留为别名（如 `--color-canvas`、`--color-surface`、`--color-accent`），
  标记 deprecated，迁移完成后统一删除；迁移期间禁止新增旧名引用。

## 3. 排版

系统字体栈精修（PRD D4），不引入字体资产：

- display（衬线）：`var(--font-display)`，权重 400–500，负字距仅在 ≥32px 时使用。
- UI（无衬线）：`var(--font-body)`，权重 400/500/600，正文 14–15px，标签 12–13px。
- 层级（Day）：statement 40–56px（衬线/无衬线混排）、heading 24–32px、
  body 16px/1.6、label 13px、overline 11px + 0.12em 大写。
- 层级（Night）：room title 18–20px、panel title 13px、body 13–14px、
  meta 11–12px；不使用超过 24px 的标题抢占播放器。
- 中文标题用衬线、正文用无衬线；数字与 ID 使用 tabular-nums。

## 4. 形状、层次、动效

- Day：卡片 14/20px 圆角，控件药丸（999px）或 10px；阴影极浅，主要靠 hairline。
- Night：面板 10–12px，控件 8px，分段控件 999px；不用重阴影，
  用 hairline + 1px 内高光表现层次。
- 间距：Day 宽松（24–64），Night 紧凑（8–24）；沿用 4px 基线。
- 动效：120/160/220ms，`ease-standard`；只做透明度与 4–8px 位移；
  `prefers-reduced-motion` 下移除位移与装饰动画，保留状态反馈。

## 5. 入口页（Day）重设计

保留现有行为：站点配置、身份恢复/登录/注册、创建/加入部室、撤销提示、
配置错误、隐私说明、无障碍名称。

结构（可在实现时微调）：

1. **Masthead**：站点名（紧凑 h1）+ 楼层码/楼层标签（等宽数字徽章）。
2. **邀请区**：编辑式双行 statement（衬线短句 + 无衬线延续），品牌副标题；
   教室插画重绘为纸色/墨线/单块暖色的拼贴风格，figcaption 保留 `entry.hint`
   且只出现一次。
3. **入口台**：主卡（加入）与次卡（创建）形成明确主次；身份面板使用同一套
   输入、按钮、提示与错误样式；药丸分段切换登录/注册。
4. **Footer**：隐私说明 + hairline 分隔。

移动端顺序保持 masthead → 邀请 → 入口 → 插画 → footer（视觉契约要求）。

## 6. 部室页（Night）信息架构重想

保留全部功能与可访问名称；允许重排 DOM 与区域。目标是一个“放映工作台”：

```
┌──────────────────────────────────────────────────────────────┐
│ Topbar: 部室名 · 连接状态 · 出席头像 · 邀请 · 放映模式         │
├───────────────────────────────────────────┬──────────────────┤
│ Stage                                      │ Inspector rail   │
│  ┌─────────────────────────────────────┐   │ [聊天][番組表]   │
│  │ Player (16:9, danmaku overlay)       │   │ [出席][房间]     │
│  │  · floating chrome on hover/focus   │   │                  │
│  │  · danmaku settings popover         │   │  panel content   │
│  └─────────────────────────────────────┘   │  ...             │
│  Now playing: 标题 · 来源 · 队列位置        │                  │
│  Transport: play/pause · seek · rate · vol  │  Composer dock   │
│                                             │                  │
├───────────────────────────────────────────┴──────────────────┤
│ Up-next strip: 番組表横向缩略（可折叠）                          │
└──────────────────────────────────────────────────────────────┘
```

- **Inspector rail**：Linear 式分段标签。默认“聊天”；“番組表”“出席”“房间”
  （治理/来源/设置）按需切换。聊天与弹幕设置不再与出席卡片纵向堆叠。
- **Composer**：固定在聊天面板底部；弹幕开关与发送是两个明确动作，
  沿用现有共享输入框语义。
- **Queue**：默认作为 stage 下方可折叠的 up-next strip；展开后为完整番組表
  （含来源选择与操作）。房主/成员权限逻辑不变。
- **Governance / Sources**：进入 Inspector 的“房间”标签，使用 dialog/sheet
  在窄屏呈现；保留全部表单、按钮与可访问名称。
- **Danmaku**：设置从播放器 chrome 的 popover 进入；overlay 仍挂在 stage。
- **放映模式（cinema）**：隐藏外框但保留交流与 `+` 菜单；全屏（fullscreen）
  按既有契约隐藏外部菜单，仅保留播放器内浮层。
- **Speed dial `+`**：保留自由摆放、视口/safe-area 约束与现有菜单项，
  视觉改为 Night 药丸/面板。

移动端（< 960px）：

- Stage 全宽置顶，下方为分段标签内容区；Composer 固定底部并避让 safe-area。
- Inspector 以底部 sheet 呈现，可拖拽高度（如成本过高，用固定 70dvh）。
- 队列 strip 可折叠；所有操作保持 44×44 最小触控目标。

## 7. 组件清单

`src/components/ui` 重建并扩充：

- 保留/重做：`button`（primary/secondary/ghost/danger/icon，Day/Night 自适应）、
  `input`、`label`、`card`（→ `panel` 语义）、`alert`。
- 新增：`tabs`/`segmented`、`dialog`、`sheet`、`popover`、`tooltip`、
  `avatar`、`badge`、`separator`、`scroll-area`、`empty-state`。
- 所有原语从 `data-surface="day|night"` 或父级 class 派生颜色，不写死十六进制。
- `class-variance-authority` 继续使用；变体集中在原语文件。

## 8. 行为保留与测试策略

- 不修改：`room-runtime.ts`、`player-driver.ts`、`use-*` hooks 的业务逻辑、
  `app/*`、`lib/*`、HTTP/WS 调用。
- 允许修改：TSX 结构、className、CSS、ui 原语；必要处可拆分展示组件。
- 可访问名称与 `data-testid` 尽量保持；若结构确实需要调整，
  e2e 选择器只做等价更新，并逐条说明原因；禁止削弱断言。
- 现有 8 个 Playwright 项目（desktop/phone 等）继续全量运行。

## 9. 兼容、回滚与风险

- 分阶段提交：token/原语 → 入口 → 部室外壳 → 面板 → 播放器 chrome → 清理。
  每阶段独立可回滚。
- 旧 token 别名保留到最后一阶段，避免中途大面积断色。
- 风险：`index.css` 2300 行、`player-stage.tsx` 759 行、e2e 5000 行。
  对策：先建新体系并逐区替换，不做一次性大爆炸；每阶段跑受影响测试。
- 视觉合同更新：`.trellis/spec/trellis-plus/visual-experience.md` 目前固定
  Warm Club 方向，本任务获批后需按新方向更新（Phase 3.3）。

## 10. 执行检查点（2026-12-11）

- Stage A/B 已落地：双表面 token、UI 原语、入口/身份 Day 面、部室 Night 视觉与
  局部组件结构（presence 摘要、出席药丸、面板/对话框/速拨样式）。
- 全量自动化门禁通过（见 `validation.md`）。
- Stage C（部室信息架构全面重想）暂缓：完整的 inspector/tab 重排会影响约
  1600 行布局 e2e，且需要在 Stage B 视觉确认后再决定是否值得。当前实现保留了
  已验收的布局骨架，只重做视觉与组件结构。
- 下一步待定：视觉确认后继续 Stage C，或先提交当前成果。
