# 悬浮按钮与快捷菜单技术设计

## 2026-11-07 房间控制后续方向

### 用户复评：侧边导航

用户进一步要求以 sidebar 重做房间控制，目标是让配置项易于理解和操作。
桌面采用侧边导航，移动端采用顶部导航，分为概览、访问与权限、成员；访客
只展示概览与成员。待审数量显示在成员入口。导航切换保留未提交表单草稿，
房间状态、权限、在线和历史成员、审批及名册均仍可访问。为入室方式与权限
方案显示基于现有行为的说明，密码模式明确说明当前新成员无法凭密码加入。
保留原生 dialog、焦点回归、Escape 和 RoomRuntime 的服务端权威语义。

用户复评排版后，控制窗口采用项目正文无衬线字体，缩减标题与状态字重，统一
页面标题、辅助说明和表单行层级。概览摘要改为平面信息与横向状态，窄屏权限
改为纵向整行；成员表的表头与对应数据对齐。视觉简化不移除状态、权限、
成员或操作，也不改变设置的服务端行为。

### 参考现有产品调整设置行与成员列表

用户要求去掉窗口页眉房间名称，并检索参考改善「访问与权限」「成员」排版。
参考 [Linear 设置与成员页](https://linear.app/changelog/2024-12-18-personalized-sidebar)
的主题分区、成员数据列，以及 [GitHub 成员与权限界面示例](https://www.northbase.design/systems/github/permissions)
的成员信息/操作组织，结合项目尺寸和 Warm Club 色彩：收敛内容行宽；桌面将入室方式
说明与控件并列、窄屏纵向排列；成员数量紧贴标题，并说明在线记录与成员名册的区别。
保留可访问名称、服务端状态、权限预设、审批和名册操作。

### 控制中心深度重构

用户要求重新组织三个页面并将成员区改为清晰的块，同时保持真实能力和服务端
权威。窗口按当前内容自适应高度，桌面保留侧栏、手机使用底部 sheet 与顶部导航；
概览的待审申请仅在有真实申请时可跳转到成员页。成员按在线、历史、申请和名册
区分，以低对比表面减少横线；申请置于成员页前部，空历史说明记录来源。

入室方式保留本地草稿，仅变更时显示保存与未保存提示；成功、权限更新和申请
处理的成功反馈必须由匹配的服务端回包确认，断连/拒绝不能报告成功。为此，
`RoomState.commandConfirmation` 记录本地确认序号，不改变网络协议。权限预设与
明细仍使用原来的服务端快照；细粒度修改可形成自定义状态。移除成员继续使用
原有原生确认及 HTTP 结果，不伪造名册更新。保留原生 select 的系统键盘与选项
行为，不引入新的依赖或仿制列表框。

用户选择参考 Linear 设置分区与 Figma 紧凑分享面板，继续沿用 Warm Club。
将原有宽双栏改为较窄单列：房间摘要、房主设置、成员依次排列，减少嵌套边框；
入室设置、权限方案、权限明细和成员治理仍保持原有操作与服务端权威状态。
访客保留房间摘要、在线/历史成员和只读权限；原生 dialog、焦点返回、Escape、
移动端滚动与安全区契约不变。参考：
[Linear 设置](https://linear.app/changelog/2024-12-18-personalized-sidebar)、
[Figma 分享面板](https://static.figma.com/uploads/728954811e359aaa70f61166f393b02de3cadc41?tc=701TL00000CtSeHYAV)。

## Ownership and boundaries

The deliverable is a presentation-only refinement of the existing React room
speed dial. `RoomControls` continues to assemble actions and own room/runtime
callbacks; `RoomSpeedDial` owns only open/closed, drag, menu geometry, focus and
animation state. No runtime, socket, permission, queue, player, or fullscreen
business state moves into the component.

Primary files:

- `packages/kyoushitsu-react/src/features/room/room-speed-dial.tsx` — state,
  pointer/keyboard interaction, action semantics and geometry measurement.
- `packages/kyoushitsu-react/src/features/room/room-floating-position.ts` —
  only if the refinement exposes a tested geometry edge case; preserve storage
  version 1 and normalized coordinates.
- `packages/kyoushitsu-react/src/styles/index.css` — speed-dial-scoped visual
  states, menu direction, motion and safe-area presentation.
- `packages/kyoushitsu-react/e2e/room-controls.spec.ts` and focused unit tests —
  visible behavior and final geometry, not CSS implementation mirrors.

Do not extract a cross-page FAB, add a dependency, alter legacy Vue, or change
the parent task's room/player/danmaku contracts.

## Existing contracts to preserve

- The launcher is rendered through a `document.body` portal and may overlap any
  room content by explicit user choice. It must not reserve layout space or
  restore obstacle avoidance.
- `houkago.kyoushitsu.room-floating-position.v1`, default `{ x: 1, y: 0.65 }`,
  16px minimum safe insets, viewport resize clamping, and position persistence
  remain compatible with existing users.
- Actual web/native fullscreen removes the launcher from the tree; normal and
  cinema room modes keep it available.
- Closed actions remain both `aria-hidden` and `inert`; opening focuses the
  first action; Escape, backdrop dismissal, toggle and action activation return
  focus to the launcher.
- `RoomSpeedDialAction.onActivate` continues to invoke the existing room action
  without optimistic state or a second command owner.

## Interaction model

### Launcher and action states

Use existing `data-open` and `data-dragging` attributes plus narrowly scoped
optional action state (if needed by the current action list) to style:

- resting, hover-capable, pressed, expanded, dragging, focus-visible and
  disabled action states;
- a stable 52px launcher and 52px action icon target, with no state changing
  layout dimensions;
- semantic SVG icons and visible labels, preserving the existing accessible
  names and dialog affordances.

Pressed feedback uses token-based color/elevation/opacity changes and a small
icon-level response rather than a box transform that could perturb drag-start
geometry. The disabled state is native `disabled`/`aria-disabled` behavior when
an action is actually marked unavailable; no current permission rule is
duplicated in the speed dial.

### Click, drag and keyboard

- Keep the movement threshold so a click opens/toggles and a drag only moves.
- When a pointer drag crosses the threshold while the menu is open, close the
  menu before moving the launcher. This makes the launcher the sole spatial
  origin and prevents action buttons from trailing behind it.
- Coalesce high-frequency pointer position updates to animation frames where
  useful, and commit the normalized position on drag completion. Keyboard
  nudges continue to update and persist immediately.
- Keep Pointer Events and pointer capture for mouse/touch/trackpad. Preserve
  the existing `touch-action: none` drag affordance and do not block browser
  back-swipe or unrelated page gestures outside the launcher.
- Native button behavior supplies Enter/Space activation; arrow keys nudge by
  the existing step and Shift doubles it. Escape closes the menu without
  stealing an unrelated fullscreen Escape path because the component is absent
  during actual fullscreen.

### Menu geometry and motion

- Continue calculating horizontal clamping from the measured action shelf width
  and vertical placement from available space above/below the launcher, using
  safe-area insets and the current visual viewport.
- Re-measure after action labels/count, viewport, launcher size or open-state
  changes. Avoid a render-measure-set-state loop by scoping layout effects and
  updating state only when the measured value changes.
- For `above`, actions enter from just below the launcher and travel upward; for
  `below`, they enter from just above and travel downward. The same origin is
  used for exit, with exit shorter than entry and all motion interruptible.
- Keep labels readable within the available width. Allow controlled wrapping
  or an equivalent accessible full-label fallback rather than silently losing
  meaningful text to an ellipsis. The action shelf may scroll only when the
  viewport cannot display all actions at once.
- Keep the action shelf visually unboxed: labels and icon circles use the semantic raised surface and border, but do not add individual box shadows or a group shadow. Only the launcher keeps floating elevation, so adjacent shadows cannot merge into a rectangular gray patch around the menu. Scrolling and clipping remain layout concerns and must not be used to hide a shadow artifact.
- Use the existing 4/8px spacing rhythm, semantic surface/accent/focus tokens,
  current elevation and radius values. Do not adopt the generic UI search's
  unrelated neon/dark gaming palette; it conflicts with the accepted Warm Club
  identity.

## Accessibility and responsive behavior

- Preserve semantic button names, `aria-expanded`, `aria-controls`, `aria-hidden`,
  `inert`, `aria-haspopup` and focus restoration. Ensure disabled actions are
  not activated and do not create a dead keyboard stop without explanation.
- Keep every interactive target at least 44×44 CSS px, maintain an 8px visual
  gap between adjacent action targets, and retain the direction-key hint as a
  screen-reader-accessible instruction.
- Validate the rendered launcher/menu rather than only CSS values at 320/375,
  768/812, 1280/1440, both orientations, short/tall viewports, 200% text and
  injected safe-area padding. No horizontal overflow or inaccessible action is
  acceptable.
- Reduced motion removes decorative translate/scale/stagger while retaining
  state visibility, focus, press feedback and immediate operability.

## Data flow

```text
RoomRuntime / RoomControls actions
        ↓ callbacks + presentation labels
RoomSpeedDial local state
  open · dragging · position · placement · menu bounds
        ↓ portal + semantic buttons + CSS tokens
document.body speed-dial layer
        ↓ existing callbacks only
room dialog / home navigation / copy feedback
```

The component never writes room truth. Position storage is the only local
side-effect and remains the existing versioned preference.

## Room permissions refinement

Present custom permissions as the fourth option beside the three presets.
Custom remains derived from the server-confirmed permission combination;
activating its option focuses the editable details without sending a command.
Use concise inline descriptions, retaining the owner-only restriction on queue
reordering and clearing. Arrange the options in two columns on small screens.

## Compatibility and rollback

The expected change is limited to the React room feature, scoped CSS and
focused browser/unit assertions. No migration or feature flag is needed. If a
visual or gesture refinement regresses room controls, revert only the child
task's speed-dial source/style/test changes; retain the parent task's player,
chat, danmaku and room-layout work.
