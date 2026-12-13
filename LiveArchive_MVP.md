# LiveArchive — 2026 年度 Live Tier Maker

## 1. 给 Codex 的执行指令

你是负责交付完整 MVP 的全栈工程师。请直接在当前仓库实现可运行的网站，而非仅输出设计、伪代码或静态页面。先检查仓库现状，保留已有可复用代码；空仓库则初始化项目。完成数据库迁移、前后端、测试、Docker Compose 和 README。自行处理常规技术决策，遇到外部服务限制时提供可用降级路径，不伪造成功结果。按阶段实现并实际运行测试，最后报告启动命令、测试结果及未完成事项。

## 2. 产品目标与范围

面向个人观演年度总结，覆盖 2026 年所有实际参加的现场演出（不限企划、国家或演出类型）。核心闭环：Eventernote 导入 → 整理海报 → 补充歌单与视频 → 拖拽排名 → 查看详情 → 导出高清年度榜单。默认单用户、本地部署、中文界面；保留日文原始演出名称。年份默认 2026，数据结构支持未来年份。不要求账号系统、公开分享、自动识别歌单或自动下载视频。

## 3. 技术栈与目录

- 前端：React + TypeScript + Vite + Tailwind CSS，dnd-kit，Zustand，html-to-image；React Router。
- 后端：Go + Gin + GORM + goquery；PostgreSQL；媒体文件本地持久化。
- Docker Compose：frontend、backend、postgres；前端通过同源 `/api` 代理访问后端；数据库与媒体使用持久卷。
- 建议目录：`frontend/src/{pages,components,features,api,store,types}`、`backend/{cmd/server,internal/{handler,service,repository,model,importer},migrations}`、`tests/fixtures`、`compose.yaml`、`.env.example`、`README.md`。
- 依赖版本锁定；不得将密钥、用户数据或真实媒体提交到仓库。

## 4. 页面与交互

### 4.1 年度首页 `/`
显示年度场次数、演出数、城市数（未知城市单独统计）、Tier 分布、最近编辑；入口为 Tier 榜单、演出库、导入。统计场次按 session 去重，不因拆分合并而改变。

### 4.2 Tier Maker `/tier`
- 默认等级 SSS、SS、S、A、B、C、D，另有未排名池；可新增、改名、改色、重排、删除等级（删除后条目回未排名池）。
- 支持跨等级拖拽、同级排序、拖回未排名池；移动端提供显式移动菜单，键盘可操作。
- 海报模式（主视觉为主，可选 Day 标记）与信息卡片模式（海报、名称、日期、场馆）实时切换。
- 单击选中并显示快捷操作；双击打开详情弹窗；显式详情按钮进入独立页面；拖拽结束不触发点击。右键菜单可作为补充，不能成为唯一入口。
- 搜索演出库；按企划筛选仅用于浏览，不删除或改变榜单；导出默认全榜，若导出筛选结果需显式选择。
- 自动保存排序，失败时提示并恢复或允许重试；刷新后保持数据。
- 高清 PNG 导出：可自定义标题、背景、卡片尺寸、是否显示日期、是否隐藏空等级；不包含编辑按钮、未排名池（可选包含）。使用独立导出容器，等待字体和图片加载；跨域图片失败时明确提示并允许使用占位图；支持 2x/3x 像素倍率并对超大画布给出提示。

### 4.3 演出库 `/lives`
海报墙、时间轴两种视图；按日期、企划、名称搜索筛选。新增、编辑、删除演出及场次，支持上传/粘贴海报。删除前确认影响范围。提供手工录入、CSV/JSON 批量导入和 Eventernote 导入入口。

### 4.4 演出详情 `/lives/:id?session=:sessionId`
顶部为主视觉、原始名称、日期、场馆、城市、企划、出演人员、当前 Tier、Eventernote 原始链接。多日演出有 Day 切换及合并概览。弹窗与独立页面复用详情组件；返回榜单保留滚动位置。

核心布局：桌面左侧视频播放器（16:9），右侧歌单图片查看器；下方分别为视频列表、歌单缩略图和个人感想；移动端纵向排列。支持多个视频和多张歌单图，空状态有明确添加入口。

视频：支持 YouTube、Bilibili 的合法嵌入链接，以及直接 MP4/WebM URL 的 HTML5 播放；保存标题、分类、备注。仅解析允许的平台域名和视频 ID，禁止任意 HTML/iframe 注入；不自动播放，不绕过平台限制。嵌入失败提供原页面跳转。X 等不稳定来源先作为外链。本地视频上传列为 P1，不阻塞 MVP。

歌单：支持多图上传、拖放、Ctrl+V 粘贴、排序、删除、缩略图切换、放大缩小、全屏预览；图片归属具体场次，支持备注和可选文字歌单。粘贴仅在相应编辑区域生效。支持独立场次的个人感想，不因榜单合并而丢失。

## 5. 数据模型

使用 UUID、created_at、updated_at；日期使用当地日历日期（YYYY-MM-DD），避免时区导致日期偏移。

| 实体 | 主要字段 |
|---|---|
| live_events | id, title, project, poster_asset_id(nullable), description |
| live_sessions | id, event_id, day_label, event_date, venue, city, country, performers(JSONB), source_url, source_event_id(nullable), notes, setlist_text |
| boards | id, year, title, settings(JSONB), revision |
| tiers | id, board_id, label, color, position |
| tier_entries | id, board_id, tier_id(nullable=未排名), event_id, position, custom_poster_asset_id(nullable) |
| tier_entry_sessions | entry_id, session_id, board_id |
| media_assets | id, storage_key, mime_type, size, sha256, original_name |
| session_media | id, session_id, kind(setlist_image/video), asset_id(nullable), url(nullable), title, provider, notes, position |

外键与索引必须完整；`tier_entry_sessions` 对 `(board_id, session_id)` 唯一，保证同一榜单每个场次仅出现一次；同一 entry 的场次必须属于同一 event 且年份符合 board。Eventernote source_event_id 非空时唯一，避免重复导入。媒体文件采用引用检查后清理，避免删除共享海报。普通演出也必须至少有一个 session。

### 拆分与合并规则
- 导入每个场次默认生成独立未排名条目；允许用户将同一演出的不同场次归组到同一 event（不自动按相似标题强制合并）。
- 拆分：一个 entry 拆成每场一个 entry，默认继承原 Tier，按日期顺序插入原位置。
- 合并：仅允许同一 event、同一 board 的条目；同等级默认使用原最前位置，不同等级必须由用户选择目标等级。
- 所有操作使用数据库事务，重新计算受影响排序；不修改 session 的歌单、视频、感想。
- 允许修正导入时的父演出归组；若影响已有合并条目，先拆分再归组，明确提示用户。

## 6. Eventernote 导入

参考 https://www.eventernote.com/ 的公开个人观演记录。先实际检查公开页面结构、分页、访问限制和字段，不假定存在官方 API，不编造 CSS selector。输入用户名或公开个人主页链接，选择年份，抓取公开观演记录并预览：名称、日期、场馆、出演人员、详情 URL、来源 ID（可获取时）。海报与企划属于尽力获取的可选字段，不保证存在。

实现独立 importer 接口及解析器 fixture 测试；限制允许的域名、路径、分页数量、响应大小、超时、请求频率和重定向目标，防止 SSRF；遵守站点条款和 robots 约束，不绕过登录、验证码或反爬限制。只导入用户确认的实际参加场次，区分页面记录与真实出席；未知字段留空。预览支持勾选、编辑、去重、手工归组。重复导入默认跳过，不覆盖已有个人媒体和感想。

若站点无法访问或不允许自动采集，必须保留可用的 CSV/JSON/手工导入路径，并清晰报告限制；不可将 mock 数据冒充真实导入。CSV 至少支持 title,event_date,venue,city,project,day_label,source_url；提供示例文件。

## 7. REST API

统一 `/api/v1` 前缀；JSON 错误格式 `{error:{code,message}}`；参数校验、分页、明确 HTTP 状态码。建议接口如下，可合理调整但须在 README 记录。

| 方法 | 路径 | 用途 |
|---|---|---|
| GET/POST | /events | 列表/创建（含初始场次） |
| GET/PATCH/DELETE | /events/:id | 详情/修改/删除 |
| POST | /events/:id/sessions | 新增场次 |
| PATCH/DELETE | /sessions/:id | 修改/删除场次 |
| POST | /sessions/regroup | 修正父演出归组 |
| GET | /boards/:year | 榜单及条目 |
| PATCH | /boards/:year | 标题及显示设置 |
| POST/PATCH/DELETE | /boards/:year/tiers[/:id] | 等级管理 |
| PUT | /boards/:year/order | 批量更新等级及条目顺序 |
| POST | /entries/:id/split | 拆分 |
| POST | /boards/:year/merge | 合并 |
| POST | /assets | multipart 图片上传 |
| GET | /assets/:id | 图片读取 |
| POST | /sessions/:id/media | 添加媒体 |
| PATCH/DELETE | /media/:id | 修改/删除媒体 |
| POST | /imports/eventernote/preview | 导入预览 |
| POST | /imports/commit | 确认导入 |
| GET | /stats/:year | 年度统计 |
| GET/POST | /backup | 导出/恢复完整备份 |
| GET | /health | 健康检查 |

排序请求示例：`{revision:3,groups:[{tierId:null,entryIds:[...]},{tierId:"uuid",entryIds:[...]}]}`，校验所有条目恰好出现一次，事务更新并递增 revision，冲突返回 409。合并请求包含 entryIds、targetTierId。备份包含 schemaVersion、结构化数据及图片（ZIP 或其他明确可恢复的格式），恢复前预览并确认，不静默覆盖；验证文件路径和解压大小，防止路径穿越及压缩炸弹。

## 8. UI 视觉规范

深色背景、低饱和卡片、彩色 Tier 标签；海报是视觉主体，避免过多装饰。顶部导航：首页 / 年度 Tier / 我的 Live / 设置。Tier 左侧标签固定宽度，右侧卡片自动换行；未排名池置于下方。详情弹窗支持 Esc、焦点管理和滚动。日文长标题截断并可查看全文；导出时保证中日文字体可读。所有按钮具有真实行为，加载、空状态、错误、成功反馈齐全。不使用虚构真实演出作为默认用户数据；演示数据须明确标记并可清除。

## 9. 安全与部署

默认仅绑定 localhost；无认证的 MVP 不应直接暴露公网。上传限制 MIME、实际文件签名、大小（图片默认 20MB，可配置）；拒绝 SVG/HTML 等主动内容，随机存储名，避免路径穿越。外部 URL 仅允许 http/https（嵌入优先 HTTPS），禁止后端任意 URL 代理；如实现海报下载，需单独限制目标域名、私有 IP 和重定向。数据库连接、端口、媒体目录均可配置。Docker Compose 健康检查、迁移与持久卷齐备；提供本地非 Docker 开发方式。README 说明数据备份、恢复、导入限制与媒体版权责任。

## 10. 开发顺序与验收

1. 初始化项目、数据库迁移、健康检查、演出 CRUD、媒体存储。
2. 实现榜单拖拽、双展示模式、等级编辑、事务排序、拆分合并。
3. 实现详情弹窗及页面、视频播放、歌单图片查看、个人感想。
4. 实现 Eventernote 预览导入及 CSV/JSON 降级、去重和归组。
5. 实现高清导出、年度统计、完整备份恢复、响应式布局。
6. 执行测试、修复问题、完善 README。

必须验收：
- `docker compose up --build` 后可访问网站及健康接口，重启数据仍存在。
- 新建同一演出两场，上传不同歌单、添加视频与感想；合并、拆分后媒体仍正确归属，统计不变。
- 拖拽跨等级及同级排序，刷新后顺序正确；删除等级后条目回未排名池。
- 双击弹窗、详情按钮、移动端操作均可用；拖拽不误触详情。
- 两种展示模式均可导出 PNG，中文日文标题、海报、Tier 标签清晰且无编辑控件。
- Eventernote 解析 fixture 测试、重复导入测试、真实站点可用性检查（无法访问则明确记录）；CSV 导入仍可用。
- 备份恢复后榜单、图片、视频链接、感想一致。
- 后端测试覆盖排序冲突、跨演出合并拒绝、重复场次约束、上传校验；前端执行类型检查、构建及关键流程测试（建议 Playwright）。

## 11. 非 MVP 功能

本地大视频上传、自动搜索官方主视觉、OCR 歌单、最佳歌曲/MC 榜单、多人账号、公开分享链接、与独立演出聚合站同步。仅预留扩展接口，不因这些功能拖延第一版交付。

## 12. 最终交付报告

列出实际实现的功能、仓库结构、启动命令、访问地址、测试命令与真实结果、已知限制。明确区分已验证与未验证的 Eventernote 能力。不要只提供计划；以可运行代码和实际验证为交付标准。
