# LiveArchive

本机单用户年度观演档案。首次打开为 2026 年空榜，右上角可切换年度。主界面使用中文，演出名保留原文。

## 启动

安装 Docker 与 Compose v2，切换到 Linux 容器。在仓库根目录运行

```sh
docker compose up --build
```

打开 [首页](http://127.0.0.1:8260/) 或 [健康检查](http://127.0.0.1:8260/api/v1/health)。后台启动可加 `-d --wait`。首次构建需要访问镜像仓库、Go 和 npm 模块源。若无法连接引擎，先确认 Docker Desktop 已启动且 `docker info` 能显示服务端版本。

- `docker compose ps` 查看三个服务，`docker compose logs backend` 排查后端。后端启动时自动执行幂等建表与索引迁移。
- `docker compose down` 保留 PostgreSQL 的 db 卷与原图的 media 卷。**不要使用 down -v**，它会删除数据卷。
- 可复制 `.env.example` 为 `.env`。PORT 为本机端口，IMAGE_MB 为单图上限（默认 20，范围 1–128），POSTGRES_PASSWORD 为首次建库配置。默认口令仅供隔离的本地开发，修改已有库密码需同步修改数据库角色。后端接受 DATABASE_URL、LISTEN、MEDIA_DIR。
- Nginx 仅向 127.0.0.1 映射端口，并将同源 /api 转发至 Go。没有认证，不要暴露到公网或不受信任的局域网。数据库和后端均未直接映射主机端口。

## 使用

1. 在「我的 Live」添加演出和初始场次，或从首页导入。演出详情可新增场次。名称、企划、简介和海报由该演出的所有场次共享。每场的日期按当地日历保存，场馆、出演人员、歌单、视频和感想单独维护。删除演出会连同所选年度的场次和明细一起删除。
2. 选中 Day 后添加视频、上传歌单图及填写感想。上传区可点击、拖放或聚焦后 Ctrl+V 粘贴，支持 JPEG、PNG、WebP 和 GIF，最多 4000 万像素。选定缩略图后可前移、后移、备注、放大和全屏。感想与文字歌单需点击保存再切换。
3. 支持 YouTube 视频 ID、Bilibili BV 号链接的受限嵌入，直接 MP4/WebM 链接由浏览器播放，其他链接仅跳转。实际播放受平台授权、地区、外链策略及浏览器编解码器限制。嵌入不可用时可打开原页面。视频不会自动下载或备份文件内容。
4. 「年度 Tier」拖拽排序，或用 Tab 和 Enter 选择卡片，使用等级菜单与前移、后移。双击预览，Esc 关闭。点击详情进入独立页面。同演出可合并，跨等级须指定目标，同等级保留最前位置。拆分按日期回到原等级。调整合并场次的归组前先拆分。首页场次和城市按场次表汇总，榜单分布按条目计数。
5. 选择展示模式后导出 PNG。默认全榜，不含未排名。导出支持 2x / 3x，可调标题、底色、卡片大小、日期、空行、筛选与未排名池。使用系统字体，建议安装中日文字体。大图可减小卡片或倍率。
6. 「设置」下载完整 JSON 备份。恢复时先选择文件检查年度、演出、场次和图片数量，确认后整体替换所有年度。建议先下载当前备份并妥善保管。恢复过程中请暂停其他编辑。

## 导入与限制

[CSV 示例](frontend/public/example.csv) 使用 UTF-8。JSON 为同字段对象数组。必填 title、event_date，日期格式 YYYY-MM-DD 且属于当前年度。支持 venue、city、country、project、day_label、source_url、performers、group。出演者可用逗号分隔或 JSON 字符串数组。最多 2000 行，请求体上限 4 MiB。

预览默认不勾选。逐行校对并确认实际参加的记录，同一归组名共用首条演出信息，也可选已有演出。没有归组名时独立建演出。导入后「我的 Live」会为同场馆、连续日期、相同标题前缀、明确标注 D1/D2 或 Day 1/Day 2 的单场演出提供「多日归组」建议。勾选确认后保留原名与各场海报，Tier 仍独立排名。Eventernote 按来源编号去重，其他导入按演出名、日期、场馆与 Day 标记去重，重复项跳过。若同日同场馆有两场，填写不同的 Day 标记。已有个人媒体和感想不会被导入更新。

2026-12-13 实测 [Eventernote](https://www.eventernote.com/) 的公开主页有 /users/{name}/events 列表入口。抽查了 [robots.txt](https://www.eventernote.com/robots.txt) 与 [使用条款](https://www.eventernote.com/pages/termsofservice)。公开列表的 .gb_event_list 下有 .date、.event h4 a、.place a、.actor a，li.next a 含 page 和 user_id。最小结构样本在 tests/fixtures/list.html。实际请求公开历史列表并成功解析分页、原名、日期、场馆、出演者、详情 URL 与 ID。未验证所有账号、年份或私人记录。网站记录不能证明真实出席。确认导入后，浏览器会逐场请求公开详情和场馆页，按需保存演出图片、场馆、城市和国家。只补空缺，不改已有场馆、海报和个人笔记。图片来自页面链接，未必是官方海报。若中途关闭页面，可在「我的 Live」点击「补全海报和地点」重试。企划需自行补充。

只请求固定 HTTPS 主机，拒绝重定向，限制用户名和分页参数，每次读取 robots，间隔至少 1.5 秒，每页小于 4 MiB，单请求 12 秒，总计 50 秒，最多顺序读取 12 页并按年筛选。分页上限可能漏掉较早记录。页面变化、登录、验证码、访问限制或网络错误时，请用 CSV、JSON 或手录。使用者须遵守网站条款，确保有权保存与导出图片、链接和内容，勿公开传播未授权媒体。

## API 与数据

统一前缀 `/api/v1`。错误为 `{"error":{"code":"400","message":"…"}}`。本地单用户版聚合读取年度数据，统计、筛选、详情直接复用同一快照。数据库使用 UUID、JSONB 和 DATE，复合外键约束归属与年份，榜单内场次唯一。

| 方法和路径 | 用途 |
| --- | --- |
| GET /health | 数据库连通检查 |
| GET /events?page=1 | 每页 50 个演出 |
| GET /boards/:year | 自动初始化，返回 board、tiers、entries、events、sessions、media |
| POST /boards/:year/:action | 带 revision 的原子写入，成功后重新获取快照。冲突 409 |
| POST /assets | multipart 的 file 字段，返回 id |
| GET /assets/:id | 本地原图 |
| POST /sessions/:id/enrich | 根据已保存且核对过的 Eventernote 来源编号补全空白资料，图片仅接受指定 S3 域名的对应活动图片，禁用跳转和内网访问 |
| POST /imports/eventernote/preview | JSON 含 User 和 Year，仅预览 |
| GET /backup | schemaVersion 1、Data 各表、Files 按图片 ID 编码的 Base64 |
| POST /backup | 原始 JSON 文件内容。预览校验并回滚，返回 digest。确认后用相同文件 POST /backup?confirm=对应摘要 |

写入操作名和主要参数如下。JSON 键大小写不敏感，保留下划线。

| action | 参数 |
| --- | --- |
| create / edit | title、project、description、poster（图片 ID）与场次字段。新增到现有演出传 EventID，编辑传 SessionID |
| import | Rows 为勾选的场次数组，字段同导入，Group 为临时归组名 |
| remove / delete | SessionID，分别删除该场或所属演出当前年度的场次 |
| series | ids 为年度快照 suggestions 中选中的 First.ID 数组，按版本原子归组，保留独立榜单条目 |
| regroup | SessionID 和目标 EventID，若新建则传 Title 等演出字段 |
| notes | SessionID、notes、setlist_text |
| media / removeMedia / moveMedia | SessionID，编辑删除移动时带 ID。kind 为 video 或 setlist_image，传 url 或 asset、title、category、notes。移动 position 使用目标相邻位置的两倍再加减一 |
| tier / dropTier | label、color，更新或删除带 ID |
| order | groups 数组按等级排列，每组 tierId 和 entryIds，空串或 null 为未排名。等级与条目均需恰好一次 |
| merge / split | 合并传 ids，跨等级传 target 等级 ID 或 pool。拆分传 id |
| settings | title 与 settings（JSON 对象字符串） |

备份不解压外部文件，不以用户文件名构造路径。恢复时验证数据库约束、图片大小、签名和 SHA-256，重新生成存储名。单个 JSON 上限 256 MiB，导出图片合计上限 180 MiB。未引用图片保留 24 小时后在下一次业务写入清理。较大档案建议停写后配套保存 PostgreSQL 逻辑备份和 media 卷。备份含私人感想与图片，未经加密。

## 目录与开发

- frontend/src 下 main.tsx 为导航、统计和设置，library.tsx 为演出库和导入，details.tsx 为详情，board.tsx 为拖拽及导出，store.ts 为 Zustand 和请求层，ui.tsx 与 style.css 为公共界面。
- backend 下 main.go、actions.go、schema.sql、assets.go、backup.go、importer.go 分别负责 HTTP 与事务入口、业务写入、迁移、媒体、备份和公开页面解析。依赖由 go.mod、go.sum 与 package-lock.json 锁定。
- frontend/tests、backend/main_test.go、tests/fixtures 和 tests/restart.ps1 为回归测试与样本。

非 Docker 开发需要 Go 1.25.5、Node 22.14+、本地 PostgreSQL 17。创建空数据库并授权建表，在两个终端分别运行（PowerShell 示例）。

```powershell
cd backend
$env:DATABASE_URL='host=127.0.0.1 port=5432 dbname=archive user=postgres password=替换为本机密码 sslmode=disable'
go run .
```

```powershell
cd frontend
npm ci
npm run dev
```

访问 http://127.0.0.1:5173 ，Vite 将 /api 代理到 127.0.0.1:8080。

## 验证

在 backend 下运行 `go test ./...`、`go vet ./...`、`go build ./...`。设置 TEST_DB 为**专用测试数据库**的键值式 DSN 后再运行 `go test -count=1 ./...`，执行 PostgreSQL 测试。未设置时跳过数据库集成测试。

在 frontend 下运行 `npm ci` 和 `npm run build`（含 tsc）。浏览器测试会恢复备份，只在独立空实例运行。以下命令从根目录执行，使用新 PowerShell 终端。

```powershell
$env:PORT=8261
docker compose -p livearchive-e2e up -d --build --wait
cd frontend
npx playwright install chromium
npm test
cd ..
./tests/restart.ps1
docker compose -p livearchive-e2e down -v
```

本机已有 Chrome 可设置 `$env:CHROME_CHANNEL='chrome'` 跳过 Chromium 安装。重启测试需要 PowerShell 7 和上一步生成的首页截图。最后一条命令仅清理专用测试卷。

