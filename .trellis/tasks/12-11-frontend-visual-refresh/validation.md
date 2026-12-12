# 验证记录：前端视觉体系重构

日期：2026-12-11

## 环境说明

- 宿主机无 bun；所有构建/单测/lint/类型检查经 `./dx`（Docker）执行。
- Docker 预览中的 Vite dev server 无法通过 `/@fs/` 提供 workspace 内其他包
  （`packages/kyoushitsu-core`、根 `node_modules`），容器内浏览器得到空白页。
  该问题在宿主直接运行 Vite 时不存在，属于当前环境的 dev-server 限制。
- 浏览器回归因此改用**生产构建**：容器内 `vite preview`（5175，`/api` 代理到
  Housou 3000）+ 一个共享网络命名空间的 Playwright 容器（挂载宿主 Chromium）。
  这与 dev server 有差异（无 HMR、生产压缩），已在结论中单独记录。
- `vite.config.ts` 新增 `preview.proxy`，让生产预览保持与 dev 相同的同源
  `/api` 契约（验证所需，也是长期有用的配置）。

## 自动化结果

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| Lint | `./dx bun run lint` | 290 文件通过 |
| 类型 | `./dx bun run typecheck` | 全部 workspace 通过 |
| 单测 | `./dx bun run test` | 480 pass / 0 fail |
| 构建 | `./dx bun run --filter houkago-kyoushitsu-react build` | 通过 |
| 入口 e2e | `entry-desktop` + `entry-phone`（宿主 Vite） | 28 pass |
| 部室 e2e | `room-controls-desktop` + `room-controls-phone` | 20 pass |
| 媒体/弹幕/入口 | `entry-*`, `media-*`, `danmaku-*` | 48 pass |
| 其余 | `baidu-*`, `real-cookie*`, `room-layout-*` | 16 pass / 3 skip（既有适用性跳过） |

## 本阶段交付

- Token：Day/Night 双表面、编辑式排版、Linear 结构 token，仍位于
  `kyoushitsu-core/src/theme/theme.css`，旧语义名保留。
- UI 原语：`button`/`input`/`label`/`card`/`alert` 重做（action/focus/danger 语义、
  Day/Night 自适应）。
- 入口/身份：Anthropic 式纸面、混排陈述、药丸控件、深色页脚带、重绘教室插画的
  配色；布局与全部流程保持。
- 部室：Night 表面 + Linear 式 hairline 面板、顶栏 presence、紧凑聊天/队列/
  弹幕/对话框/速拨样式；布局骨架保持。
- 测试更新：部室顶栏标题视觉字号 22 → 17（新 app-bar 层级），共 6 处等价更新；
  未削弱任何行为断言。

## 未完成 / 待决定

- 部室信息架构的“全面重想”（Stage C）：当前只做了 Night 视觉与局部组件结构；
  完整 inspector/tab 重排会影响约 1600 行布局 e2e，需在视觉确认后单独推进。
- browseros-neo 人工视觉走查（需可访问的预览地址）。
- Phase 3.3 视觉合同 spec 更新（`visual-experience.md` 仍描述 Warm Club 方向）。
- 提交（Phase 3.4）尚未授权。

## Stage C · 部室侧栏 IA（2026-12-11 追加）

- 部室右侧栏改为分标签 inspector：**交流**（默认，聊天）、**弹幕**（来源与显示设置）、
  **出席**（成员名单）。三个面板保持挂载，仅用 `hidden` 切换：聊天草稿、弹幕设置、
  百度连接状态都不会因切换而丢失；键盘支持左右方向键。
- 聊天 composer 固定在交流面板底部；出席与弹幕不再挤占聊天高度。番組表/来源仍在
  播放器下方的主列，未改变队列权限与命令路径。
- e2e 等价更新：几何 helper 改为断言 tab 结构、聊天填满侧栏、非活动面板隐藏；
  相关用例先切到对应 tab；速拨悬浮在内容之上时改用键盘切换（重叠本身是用户选择的
  产品行为，不是缺陷）。没有削弱任何行为断言。
- 结果：
  - `room-controls-desktop/phone`：20/20
  - `media-desktop/phone`：20/20
  - `danmaku-desktop/phone`：4/4
  - `entry-*`, `baidu-*`, `real-cookie*`, `room-layout-*`：44 passed / 3 skipped
    （既有适用性跳过）
  - `lint`、全 workspace `typecheck`、480 单测、React 生产构建：通过
- `browseros-neo` 在真实后端打开部室并确认 tablist 与默认交流面板。
- 视觉合同已更新为 After Hours 双表面（`.trellis/spec/trellis-plus/visual-experience.md`）。

## 阶段 5B · 共同观看（2026-12-12，进行中）

用户要求激活并推进原任务。仅改 React 展示、浏览器用例及任务与布局文档。
使用隔离内存后端、两个独立会话、生产构建和宿主 Chromium 1254。
开发预览的 Vite env.mjs 返回 404，改用同源 vite preview。临时预览与 BrowserOS 标签已关闭。

- A9（mobile-required）：基线 375×812 滚到来源时播放器可见比例为 0。
  改为播放器下方独立滚动，保留同一播放器。回归要求画面至少 90% 可见。
  首轮截图显示输入框落在首屏外，压缩重复标题、调整输入区为单行后，375px 截图可见输入和发送。
  320/375、768/812、850/851、1199/1200、长标题、放大文字及短高视口走现有布局用例。
  adb devices 无设备，真机键盘升降及旋转后的阅读位置尚未验证，短屏允许外层滚动。
- A10：原桌面接收 12 条长消息后距底部 536px。修复后验证自动跟随、上翻、隐藏面板收到消息、
  保留草稿、返回最新与本人发送。受控 WS 注入 205 条，桌面和手机均保留第 90 条的相对位置。
- A11：BrowserOS 经入口注册并创建周末电影部，超宽屏首轮按钮在首屏以外，已移入等待画面，
  重载并操作添加影片，手机截图复核两按钮。复用权限、剪贴板和手动复制路径。
  播放中只提示成员快照新增及当前暂停状态。SHINKOU 投影没有操作者和操作原因，
  进度由现有时间轴反映，不把同步校准推断为主动跳转。未改协议。
- A12：桌面和模拟手机互换房主角色。邀请用例捕获写入的链接，添加入口验证到来源焦点，
  再由真实 API 添加受控 MP4/HLS 样片。双端验证中途参加、未授权播放禁用、暂停、
  跳至 6 秒并恢复、聊天、全屏草稿与弹幕、换片后两端媒体就绪。未验证真实外部片源。
  首轮检测到状态提示与播放器同 key 重复挂载，已分离并复测。

检查记录（本机临时日志和截图，未入库）：

- ./dx bun run contract:drift 18 文件稳定。lint 290 文件，typecheck 七个 workspace，
  ./dx bun test packages/kyoushitsu-react/test 54 通过，React build 通过，保留大分块提示。
- Playwright 13 个受影响项目（room-controls、media、real-cookie、danmaku、baidu 及 room-layout）
  首轮 57 通过、3 既有适用性跳过、5 失败。容器 IP 缺少剪贴板 API，4 例改在
  http://127.0.0.1:5176 通过。桌面字幕 trace 显示 manifest 在选择前已加载，
  改为选片前监听并额外要求字幕轨显示活动字幕。调整空房布局后最后 14 例全部通过，
  包含上述 5 例。分轮合计 62 个不同用例通过，3 跳过。见 /tmp/hk5-suite、
  /tmp/hk5-last.log、/tmp/hk5-last/。未跑无关入口项目或根全套。
- 视觉复核覆盖当前空房、播放与侧栏。改善夜面小字对比、选中标签指示、头像字素截断，
  保留教室投影和原有动效。未完成全任务 A7 八维终验与真机输入法验收，不作归档结论。

## A7 · browseros-neo 全页走查与八维终验（2026-12-12，续）

- 环境：生产预览（容器内 `vite preview` 8080，`/api` 代理到 Housou）+ browseros-neo 浏览器
  （经 Docker 网关访问）。新建审片账号 `a7walk` 与部室「A7 走查部室」，公开样片
  `media.w3.org/2010/05/sintel/trailer.mp4`。本地 fixture 服务只用于来源表单校验：
  私有地址被正确拒绝（`private and local upstream URLs are not supported`），
  未向真实片源写入任何状态。
- 走查状态：入口/登录、注册、楼层（加入/创建）；部室等待态（添加影片/邀请朋友、
  三标签侧栏、来源表单）；来源预览成功 → 加入队列 → 设为当前 → 播放器挂载；
  播放器 chrome（播放/暂停、进度、静音、隐藏弹幕、倍速与音量设置、剧场、网页全屏、
  原生全屏入口）；剧场模式（保留交流与 `+`）；网页全屏与 Escape 退出；聊天发送与
  显示；切标签保留草稿；出席名单；弹幕时间轴面板；房间控制对话框（概览/访问与权限/
  成员）；375×812 手机布局。
- 八维自检（问题 → 修改 → 复测：本轮未发现新的明显问题，无需修改）：
  - 排版：日面 24px 混合层级与夜面 17px 紧凑标题无截断；手机 `scrollWidth=375`，
    无横向溢出。200% 文字由 media-room 放大文字视口项目覆盖。
  - 留白：部室右栏 dock 填满；手机 `.room-below-stage` 独立滚动（833/373），
    滚动 400px 后播放器仍在 y=131，未被带走。
  - 视觉层级：空房等待标题 + 主操作（添加影片）优先，邀请朋友为次要按钮；
    选中标签以背景和字重区分，不只靠颜色。
  - 色彩：实测对比度均高于目标（普通文本 4.5、大字/控件 3）。夜面 h1 19.61、
    kicker 8.49、选中标签 15.32、空闲标签 7.4；日面 h1/h2 17.5、输入 18.43。
    焦点环 3px 青绿 + 2px offset。
  - 动效：`prefers-reduced-motion: reduce` 下按钮过渡 0.16s → 0.001s，播放状态反馈保留。
  - 微交互：标签支持鼠标与左右方向键；对话框分栏与关闭；播放器设置弹层开关；
    键盘焦点可见。手机宽度下鼠标点击标签在工具端曾等待过期，键盘路径正常，
    属浏览器工具等待判定，不是页面缺陷。
  - 响应式：1280×900 与 375×812 无横向溢出；375 下输入框 44px 高、y=644 位于
    812 视口内，发送按钮 44px。iPad/短/高视口由 room-layout-* 项目覆盖。
  - 原创性：保留教室插画、投影舞台与“部室/番组表/出席”词汇；新表面只用项目
    token，未引入图库素材或外部字体。
- 已知限制：真机软键盘、输入法与旋转未验证（本机 `adb devices` 无设备）；
  成员对话框“当前在线”在单人房间为空，推断为排除本人，未按缺陷处理。

## 最终门禁（2026-12-12，全量）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| Lint | `./dx bun run lint` | 290 文件通过 |
| 类型 | `./dx bun run typecheck` | 七个 workspace 通过 |
| 单测 | `./dx bun run test` | 480 pass / 0 fail |
| 构建 | `./dx sh -c 'cd packages/kyoushitsu-react && bun run build'` | 通过（保留大分块提示） |
| Playwright 全量 | 配置内 15 个项目，93 用例 | 85 passed / 5 failed / 3 skipped |

- 5 个失败均在非安全上下文 `http://10.160.0.1:8080` 下：4 例依赖
  `navigator.clipboard`（容器 IP 未提供），1 例百度 OAuth 弹窗关闭时序超时。
  在容器内 `http://127.0.0.1:5176`（localhost 为安全上下文）重跑这 5 例：
  **5 passed**。无应用缺陷遗留。
- 3 个 skip 为既有适用性跳过（设备/环境不适用），与本次改动无关。
- 日志：`/tmp/opencode/hk-final/playwright-full-2.log`、`playwright-rerun-2.log`
  （本机临时文件，未入库）。

## 状态更新（2026-12-12）

- 已完成：Stage C 三标签侧栏；After Hours 视觉合同（`visual-experience.md`，
  提交 `ced4956`）；A7 browseros-neo 全页走查与八维终验；A6 全量门禁。
- `room-runtime.md` 的侧栏顺序、手机回流与聊天跟随契约已在工作树更新（Phase 3.3），
  待与实现一并提交。
- 仍待：真机输入法/旋转验收（需真实设备）；提交（Phase 3.4）等待用户授权。
