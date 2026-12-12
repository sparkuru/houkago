# 执行计划：前端视觉体系重构

## 前置

- 任务目录：`.trellis/tasks/12-11-frontend-visual-refresh`
- 已注册上下文：见 `implement.jsonl` / `check.jsonl`
- 开发环境：宿主机不装运行时，所有命令经仓库根 `./dx`（Docker / `oven/bun`）。
- 不修改业务逻辑：`room-runtime.ts`、`player-driver.ts`、`app/*`、`lib/*`、
  HTTP/WS 调用与 hooks 的行为。

阶段 0–5 保留原执行顺序。A/B/C 已交付范围见 validation.md，布局以新版 design.md §6 为准。
不追补旧草案中的四标签、可折叠横条、拖拽面板或未使用的通用组件。

## 阶段 0 · 基线

1. 记录当前基线：`./dx bun run lint`、`./dx bun run typecheck`、`./dx bun run test`。
2. 启动预览（`./dx`/`preview.sh` 现有流程），保存入口与部室桌面/手机截图，
   作为“功能可对照”的基线（不要求视觉一致）。
3. 确认工作树状态，保留用户已有改动。

## 阶段 1 · Token 与 UI 原语

1. `packages/kyoushitsu-core/src/theme/theme.css`：
   - 增加 Day/Night 表面语义 token（见 design.md §2），旧名保留为别名。
   - 增加排版、圆角、动效 token；不改 `theme.ts` 的 `data-theme` 键。
2. `packages/kyoushitsu-react/src/styles/index.css`：
   - 建立 `[data-surface="day"]` / `[data-surface="night"]` 作用域与基础 reset。
   - 暂不删除旧规则；新增层放在旧层之后，按区块逐步接管。
3. `src/components/ui`：
   - 重做 button/input/label/card/alert；按需选用 tabs、dialog、sheet、popover、
     tooltip、avatar、badge、separator、scroll-area、empty-state。
   - 变体集中、无硬编码十六进制；全部支持键盘与焦点环。
4. 验证：typecheck + lint + 受影响单测。

## 阶段 2 · 入口/身份（Day）

1. 重做 `routes/home.tsx` 的页面骨架（masthead / invitation / station / footer）。
2. `features/entry/classroom-scene.tsx` 重绘（保留原创 SVG 与主题，不引图库）。
3. `features/entry/entry-panel.tsx`、`features/identity/identity-panel.tsx`
   使用新原语；保持全部可访问名称与流程分支。
4. 响应式：手机顺序 masthead → 邀请 → 入口 → 插画 → footer。
5. 验证：`entry-desktop`、`entry-phone` 两个 Playwright 项目 + 截图。

## 阶段 3 · 部室外壳（Night）

1. `routes/room.tsx`：只加表面标记与错误/等待态样式，不改逻辑。
2. `features/room/room-contents.tsx`：按 design.md §6 重排为
   Topbar / Stage / Inspector rail / Up-next strip / Composer。
3. 保留所有实体与 props；组件可拆分到新文件（如 `room-inspector.tsx`）。
4. 验证：typecheck、`room-controls` 相关项目、截图。

## 阶段 4 · Inspector 面板

1. `chat-panel.tsx`、`queue-panel.tsx`、`governance-panel.tsx`、
   `room-sources.tsx`、`room-speed-dial.tsx` 迁到 Night 表面与新原语。
2. 出席名单归入“出席”，连接状态保留在顶部；权限与命令逻辑不动。
3. Danmaku 设置改为播放器 chrome popover；overlay 挂点不变。
4. 验证：`room-controls`、`danmaku-room`、`media-room` 相关项目。

## 阶段 5 · 播放器 chrome、cinema 与移动端

1. `features/player/player-stage.tsx` / `player-panel.tsx` / `player-stage.css`：
   只改呈现层，保留 `player-driver` 契约与全部 `data-testid`。
2. cinema 模式保留交流与 `+` 菜单；fullscreen 按既有契约收敛浮层。
3. 移动端：分段标签 + 独立滚动 + 输入区安全边距；触控目标 ≥44×44。
4. 验证：`media-room`、`danmaku-room`、`room-controls` 全项目。

## 阶段 5B · 共同观看（mobile-required，首轮实现完成，真机待验）

1. 先复现长聊天和长队列的滚动问题，记录手机键盘前后画面、输入框位置。按 design.md §6
   调整观看区和内容区，复查 320/375、768/812、850/851、1199/1200、桌面及短横屏。
2. 补齐聊天跟随、历史阅读、新消息返回和草稿保护。覆盖消息轮换、隐藏面板和全屏切换。
3. 复用空房添加与邀请路径，验证房主、获授权成员、普通成员、复制失败和断连。
4. 核对现有成员及播放事件，先排除初始同步和重连误报。记录可展示与不可判断的事件。
5. 双人验收使用隔离内存后端、可播放样片和独立会话。A 桌面建房、添加并开始播放，
   复制链接给 B。B 手机从链接中途加入，按浏览器需要点击加入播放，核对同一节目及进度追赶。
   双方互发聊天和弹幕，B 上翻时 A 连发消息，B 返回最新。A 暂停、跳转、恢复，
   B 核对同步及无权限操作。B 留草稿进入全屏、发送消息、退出继续交流，A 换集后双方核对节目。
   再以手机作房主验证添加、邀请和换片。记录操作中画面是否离屏、是否被迫滚动整页。
6. 复用 room-controls、media、danmaku、real-cookie 桌面/手机及 room-layout 项目，
   只补缺失行为。真机单列输入法与横竖屏结果，模拟器不能替代。结果写入 validation.md，
   区分真实同步、受控样片及未验证项。逐项核对 A9–A12 后再收尾。

## 阶段 6 · 清理与收尾

1. 删除旧 CSS 区块与 deprecated token 别名，确认无死代码/重复样式。
2. `./dx bun run lint` + `./dx bun run typecheck` + `./dx bun run test`。
3. 全量 Playwright（以配置为准，当前 15 个项目）。
4. `./dx sh -c 'cd packages/kyoushitsu-react && bun run build'`。
5. 用 browseros-neo 打开预览，做桌面/手机视觉走查：入口、身份、部室、
   cinema、全屏、弹幕、聊天、番組表、治理、来源、等待/错误态。
6. Phase 3.3：核对 After Hours 契约，并同步 room-runtime.md 中旧侧栏顺序和手机回流约定。
7. Phase 3.4：分阶段提交（token/原语 → 入口 → 部室 → 清理）。

## 验证命令

```bash
./dx bun run lint
./dx bun run typecheck
./dx bun run test
./dx sh -c 'cd packages/kyoushitsu-react && bun run build'

# 预览需先运行（见开发 spec / preview.sh），然后：
PLAYWRIGHT_BASE_URL=http://127.0.0.1:5173 \
  node_modules/.bin/playwright test --config packages/kyoushitsu-react/playwright.config.ts \
  --project=entry-desktop --project=entry-phone

PLAYWRIGHT_BASE_URL=http://127.0.0.1:5173 \
  node_modules/.bin/playwright test --config packages/kyoushitsu-react/playwright.config.ts
```

## 风险文件与回滚点

| 文件 | 风险 | 回滚点 |
| --- | --- | --- |
| `packages/kyoushitsu-react/src/styles/index.css` | 2300 行，选择器相互覆盖 | 每阶段一个提交；旧层最后删除 |
| `features/player/player-stage.tsx` + css | 759 行，播放器/全屏/弹幕挂点 | 保留全部 testid 与 driver 契约 |
| `features/room/room-contents.tsx` | 布局重排影响所有面板 | 先完成外壳再逐个迁移面板 |
| `e2e/*.spec.ts` | 选择器依赖 DOM 结构 | 只做等价更新并逐条说明 |
| `packages/kyoushitsu-core/src/theme/theme.css` | 全站颜色来源 | 旧 token 别名保留至阶段 6 |

## 完成定义

- PRD 的全部验收标准满足。
- 全量自动化门禁通过。
- browseros-neo 视觉走查完成并记录截图/结论。
- 视觉合同 spec 已更新。
- 无障碍名称、键盘路径、44px 触控目标与 reduced-motion 行为均保持。
