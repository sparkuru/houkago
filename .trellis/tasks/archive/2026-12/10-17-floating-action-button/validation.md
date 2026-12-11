# 实现与验收记录

## 2026-11-07 用户反馈跟进

- 悬浮菜单的水平测量现在以图标实际内容边缘为基准，计入菜单自身的焦点留白；左右两侧、上下展开和安全区内的图标与主按钮中心对齐。
- 复制房间链接支持 Clipboard API 不存在或被拒绝时尝试原生复制；成功时展示短暂反馈，无法复制时提供可选择的链接和关闭操作。
- 使用独立的内存房间 fixture（本机 5195，关闭后保留用户原有预览），桌面与手机 room-controls 完整回归 16/16 通过；随后增强回退测试，实际验证原生复制写入剪贴板，桌面与手机 2/2 通过。截图复核桌面与手机图标中心线；容器缺少中文字体，截图不能用于中文字形视觉验收。
- `./dx bun run contract:drift`、`./dx bun run lint`、`./dx bun run typecheck`、`./dx bun test packages/kyoushitsu-react/test`（54/54）和 React 生产构建通过；构建保留既有 dash.js 与 chunk-size 提示。未执行实体设备、真实局域网 HTTP 或 Safari 验证。
- 房间控制页面的进一步改造仍需根据本轮参考方案确定方向；原控制页面在本轮未改造。任务继续保持 in_progress。

### 房间控制页第一版

用户随后选择推荐的紧凑设置面板。房间控制改为单列：房间摘要、房主设置、
成员；移除双栏卡片、入室表单嵌套边框与权限明细竖线，入室方式与保存并排，
访客只读视图和房主治理行为保持。手机使用安全区内可滚动 sheet。

- 内存 fixture 上桌面/手机 room-controls 全量 16/16 通过；最终样式精简后重点
  用例再次 2/2 通过，涵盖布局顺序、320px 溢出、密码表单、权限、访客、焦点和关闭。
- 带本地中文字体的最终截图：`/tmp/houkago-1017-review/`；已检查桌面和 375px
  首屏。权限、成员的其他状态由浏览器行为测试覆盖；实体设备和辅助技术未验证。
- `./dx bun run lint`、`./dx bun run typecheck`、React 单测 54/54 和生产构建通过；
  构建有既有 dash.js CommonJS 与大 chunk 提示。最终移除无效 CSS 后重新运行重点
  浏览器用例和 diff 检查。用户原有 9999 预览保留，可供视觉反馈；任务继续进行。

### 侧边导航重做

用户复评后要求以侧边导航重新组织。桌面提供概览、访问与权限、成员导航；
手机使用顶部导航，来宾不展示房主设置。待审数量显示在成员入口；切换页面
保留未提交的入室设置。入室方式、权限预设和三个权限提供含义说明，并明确
密码模式的现有服务端限制；不更改入室或权限协议。

- 内存 fixture 上桌面/手机房间控制、真实双用户和媒体项目并发运行：41/42
  通过，唯一失败在进入房间前等待注册按钮超时；该桌面用例单独重跑通过。
- 最终权限说明之后，桌面/手机重点回归 12/12 通过，涵盖草稿保留、访客视图、
  密码模式、审批、移除、权限、成员在线历史和双用户播放控制。随后增加待审
  数量断言，桌面/手机审批 2/2 通过。
- `./dx bun run lint`、`./dx bun run typecheck`、React 单测 54/54 和构建通过；
  构建保留既有 dash.js CommonJS 与 chunk-size 提示。
- 带中文字体截图位于 `/tmp/houkago-sidebar-final/`，已查看桌面概览、设置、成员
  与手机设置。真实设备及辅助技术未验证，最终视觉效果仍需用户确认；现有
  9999 预览保留并已加载侧边导航。

### 侧边导航排版修整

根据用户对三页文字与排版的反馈，统一窗口内的无衬线字体、标题字重、辅助
文字和行距；整理概览状态、权限行与成员表的对齐，去掉重复的装饰标记和
预设状态标签。手机概览改成全宽权限行，避免窄屏中文拆字。

- 带中文字体的最终桌面与手机截图位于 `/tmp/houkago-sidebar-typography-final/`；
  已查看概览、访问与权限和成员页面。补充 320px 权限文本单行及桌面成员表
  列对齐断言，桌面/手机完整 room-controls 回归 16/16 通过。
- `./dx bun run lint`、`./dx bun run typecheck` 和 React 生产构建通过；构建保留
  既有 dash.js CommonJS 与 chunk-size 提示。真实设备和辅助技术未验证，最终
  视觉接受仍由用户判断；保留现有 9999 预览。

### 参考现有产品再调整

用户要求移除页眉房间名称，并检索参考改善访问设置和成员页面。依据
[Linear 设置与成员界面](https://linear.app/changelog/2024-12-18-personalized-sidebar)
和 [GitHub 成员、权限示例](https://www.northbase.design/systems/github/permissions)，
限制内容行宽、将入室方式说明与控件分组、使成员数量靠近标题并说明名册含义。
手机和较窄平板改为纵向设置行；入室方式说明通过 `aria-describedby` 关联控件。

- 桌面/手机 room-controls 回归 16/16，真实双用户审批、入室模式和成员在线
  历史回归 6/6；新增 320、600、768px 控件边界与页眉名称移除断言。
- `./dx bun run lint`、`./dx bun run typecheck`、React 生产构建通过；保留既有
  dash.js CommonJS 和 chunk-size 提示。实体设备和屏幕阅读器未验证。
- 最终中文截图位于 `/tmp/houkago-reference-layout-final/`，已检查桌面设置与成员、
  手机设置与成员；用户原有 9999 预览保留，等待其视觉反馈。

### 房间控制中心深度重构

用户要求减少成员页面线条、重构三个页面及真实状态反馈。窗口根据当前面板内容
调整高度；成员的申请、在线、历史和名册使用轻量表面分组；概览有真实待审时可
直达申请。房主标题人数来自仅房主可见的成员名册，来宾不显示无法确定的总数。
入室草稿、权限更改和申请处理依据实际服务端匹配快照显示待处理/成功/失败；
成员移除成功依据 HTTP 成功响应，列表继续以服务端名册为准。密码不由服务端
回显，也没有请求 ID，反馈只确认可观察到的密码模式，不宣称核验了密码内容。

自动检查：全仓 lint、7 个 workspace 类型检查、聚合测试 480/480、React 构建
通过；构建仍有既有 dash.js CommonJS 与 chunk-size 提示。桌面/手机 room-controls、
real-cookie、media 完整回归 46/46；后续人数与文案修正后受影响用例 10/10，最后
状态色与回调整理后审批、移除、主交互和拒绝/重试用例 6/6。模拟的 WebSocket
拒绝仅用于确定性错误分支，成功和双用户流程使用内存服务的真实 HTTP/WS。
涵盖 1440、1024、768、390、320、812×375、1280×640、200% 字体、键盘焦点、
Escape、焦点回归、滚动锁定和 reduced motion；密码草稿在拒绝后保留并可重试。

八维复核：

- 排版：正文与标题沿用项目字体；表格数字右对齐，长账号可换行；200% 时权限
  预设重排为多行，避免逐字挤压。
- 留白：概览在 1280×900 下对话框约 408px 高，替代先前 810px；内容较多时内部滚动。
- 层级：概览的状态/权限分组与可操作待审入口分离；成员请求置于成员列表之前。
- 色彩：基于现有 token，浅色分组上 muted、绿、危险色的计算对比约为 5.62、5.05、
  5.55；浅色按钮文字对绿色约 5.16。未对所有状态组合做自动对比扫描。
- 动效：仅保留项目短时反馈，reduced-motion 覆盖按钮、输入、表格和对话框；
  截图禁用动效，另有 reduced-motion 行为断言。
- 微交互：草稿、等待确认、确认、拒绝、重试及成员移除有可见状态；键盘和关闭
  焦点回归通过。原生 select 的展开呈现由浏览器/系统决定。
- 响应式：桌面侧栏、手机顶部导航和底部 sheet 在上述尺寸通过边界检查；窄屏和
  字体放大时配置项可重排和滚动。模拟环境不代表实体设备、软键盘或 Safari。
- 原创性：沿用 Warm Club 纸色、暖墨和青绿，不添加虚构头像、装饰性图案或新依赖；
  主观完成度仍需用户视觉判断。

最终桌面和手机三页截图：`/tmp/houkago-control-center-last-check/`；多尺寸及 200%
截图：`/tmp/houkago-control-center-delivery/`。没有屏幕阅读器、实体设备或 Safari
验证。用户已有 9999 预览保留；本轮未提交或归档。

## 状态与范围

本 task 是 `10-12-room-player-experience` 的子 task，范围仅限当前房间的
`RoomSpeedDial`。用户已确认不抽取跨页面 FAB，并以「开始实现」授权实现。
当前 task 保持 `in_progress`；本次实现已获提交授权，仍未推送、未归档。

未改动后端、HTTP/WS 契约、权限模型、播放器生命周期或房间权威状态；没有新增
依赖、socket、optimistic state 或第二个全局悬浮按钮。

## 实现结果

- `room-speed-dial.tsx`
  - 使用 `visualViewport`、`ResizeObserver` 和条件更新重新测量菜单，保持水平限位、
    上下展开、safe-area、portal、normalized position/storage 契约。
  - 菜单展开时开始拖动会先收起菜单；拖动后的合成 click、键盘 Enter/Space 和下一次
    正常点击不会互相吞掉；继续保留 pointer capture、方向键移动、Escape/focus return。
  - action 支持原生 `disabled`/`title` 语义，保留现有 callback/dialog/navigation 行为，
    补充可拖动与 Enter/Space 提示。
- `index.css`
  - 补齐 launcher/action 的 expanded、pressed、dragging、disabled、hover、focus-visible
    层级；below 菜单使用向下进入方向；label 使用内容宽度 + 最大宽度换行，避免窄屏中文
    逐字压缩后把动作项推出视口。
  - 复用 Warm Club semantic token、52px icon/launcher、44px label 命中区、8px 间距，保留 reduced-motion 和 safe-area 规则。最终移除菜单标签与图标圆钮的独立阴影，仅保留主 launcher 的浮层阴影，避免阴影叠加形成菜单右侧和底部的矩形灰边。
- `room-controls.spec.ts`
  - 增加 Space 打开、展开中拖动收敛、四角/边缘上下方向和最终 action viewport 几何断言。

## 工程检查

| 检查 | 结果 |
| --- | --- |
| `./dx bun run contract:drift` | 通过；18 个生成文件 byte-stable，浏览器验证前完成 |
| `./dx bun run lint` | 通过；Biome 检查 286 个文件，无修复 |
| `./dx bun run typecheck` | 通过；所有 workspace package exit 0 |
| `./dx bun run test` | 459 pass / 0 fail，89 个文件，2360 个断言 |
| `./dx bun test packages/kyoushitsu-react/test` | 54 pass / 0 fail，11 个文件，250 个断言 |
| `./dx bun run --filter houkago-kyoushitsu-react build` | 通过；保留既有 chunk size warning，无新增错误 |
| `git diff --check` | 通过 |
| 临时诊断日志扫描 | changed product/e2e files 无 `console.log` 或诊断残留 |
| 房间运行时规范同步 | 记录 action label 的内容宽度约束与拖动后合成 click 抑制清理规则 |

## 浏览器与预览证据

复用已有健康的项目预览：前端 `http://127.0.0.1:9999`，API
`http://127.0.0.1:9998`；使用项目本地 `houkago-dev:playwright` 镜像及 fixture
房间。最终矩阵命令为：

```sh
docker run --rm --network host \
  --user "$(id -u):$(id -g)" \
  -e HOME=/app/.devhome \
  -e PLAYWRIGHT_BASE_URL=http://127.0.0.1:9999 \
  -e PLAYWRIGHT_HOUSOU_URL=http://127.0.0.1:9998 \
  -v /home/wkyuu/cargo/repo/07-houkago:/app \
  -w /app houkago-dev:playwright \
  ./node_modules/.bin/playwright test \
  --config packages/kyoushitsu-react/playwright.config.ts \
  --project=room-controls-desktop --project=room-controls-phone
```

结果：14 pass / 0 fail（桌面 7、手机 7，46.2s）。另在最终源码上重跑关键截图用例：
4 pass / 0 fail（桌面/手机各覆盖 speed dial 与自由放置）。截图临时证据位于
`/tmp/houkago-floating-action-button/final-screens/`，包括 normal/cinema、边缘放置、
短/高视口、phone 375×812、desktop 1280×900/2048×1196；测试还覆盖 320、768、812、
1199/1200/1440、短高 1280×640、横向 812×375、cinema、reduced-motion 和注入的
safe-area padding。

覆盖的最终状态包括：

- 鼠标/触控拖动、点击/快速连续点击、键盘 Enter/Space/方向键/Escape、焦点进入/返回；
- `aria-expanded`、`aria-controls`、关闭态 `aria-hidden`/`inert`、backdrop dismissal；
- 菜单上/下展开、action 全部在视口内、16px/safe-area 限位、位置刷新后恢复；
- room/player/queue/attendance/composer/cinema 仍可达，现有 callback/dialog/copy feedback
  流程通过。

宿主机直接启动 Chromium 曾因缺少 `/usr/bin/google-chrome` 和 `libatk-1.0.so.0`
失败；按项目规范改用上述已有镜像后验证通过，没有安装宿主机系统包。

## 最终八维复核

| 维度 | 最终观察与修正 |
| --- | --- |
| 排版 | label 不再被 flex 压缩成逐字换行；短/长文案使用可读换行和完整 `title`，按钮盒体保持稳定。 |
| 留白 | 继续使用 4/8px 节奏，action 与 launcher 保持 12px 菜单间隔，8px action gap；未改变房间布局流。 |
| 视觉层级 | launcher 使用 accent，expanded/dragging 提升层级；菜单标签与图标使用纸色 surface + 边框直接浮于内容之上，仅 launcher 保留 floating elevation，避免形成组阴影矩形边界。 |
| 色彩 | 沿用 Warm Club 的 paper/wood/teal semantic token；hover/pressed/focus/disabled 不只依赖颜色，focus ring 保留。 |
| 动效 | transform/opacity 入场 260/180ms、退出 180/140ms；above/below 方向一致，reduced-motion 仍移除装饰性位移与 stagger。 |
| 微交互 | 修复拖动后误吞下一次 click/Enter；展开中拖动先收菜单；触控、键盘、backdrop、Escape 和 focus return 均有最终状态断言。 |
| 响应式 | 375 手机、320 窄屏、横屏、短高、768/812 中间尺寸及 1280/1440/2048 桌面通过；边缘菜单和 safe-area 不越界。 |
| 原创性 | 保持既有 Warm Club 教室/共同观看心智模型，仅打磨当前房间入口；未引入通用 neon/dark gaming 模板或第二套设计系统。 |

剩余仅为实体设备 Safari、真实软键盘和辅助技术阅读器的人工差异，Chromium
mobile emulation 不宣称覆盖这些环境；相关自动化已通过。现阶段 human review 为
`human-optional`，不阻塞当前实现交付；提交、归档、推送和部署仍需另行授权。

## 来宾权限自定义选项与明细精简

- 在独立内存预览中，桌面与手机浏览器通过房间控制、响应式与权限确认测试
  6/6，以及双客户端真实权限同步测试 2/2。自定义选项只聚焦明细，权限确认后
  才展示选中态；测试覆盖失败、重试和服务器确认。
- 检查了 1440px、390px 和 200% 文字的浏览器截图；移动端预设按两列排列。
  实体设备 Safari 和屏幕阅读器未在本次验证。
- `bun run lint`、工作区 `typecheck` 和 Trellis 任务上下文校验通过。
