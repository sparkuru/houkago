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
