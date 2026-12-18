# 开发与测试

[返回首页](../README.md) · [API 与数据](api.md)

## 项目结构

Nginx 将同源 /api 请求转发至 Go 服务。后端启动时自动建表并更新索引，可通过 DATABASE_URL、LISTEN、MEDIA_DIR 配置。

- frontend/src 下 main.tsx 为导航、统计和设置，library.tsx 为演出库和导入，details.tsx 为详情，setlist.tsx 为歌单阅读与编辑，supplement.tsx 为补全及归组，board.tsx 为拖拽及导出，store.ts 为 Zustand 和请求层，ui.tsx 与 style.css 为公共界面。
- backend 下 main.go、actions.go、schema.sql、assets.go、backup.go、importer.go 分别负责 HTTP 与事务入口、业务写入、迁移、媒体、备份和公开页面解析。enrich.go 负责资料补全，series.go 负责多日归组。依赖由 go.mod、go.sum 与 package-lock.json 锁定。
- frontend/tests、backend/main_test.go、tests/fixtures 和 tests/restart.ps1 为回归测试与样本。

## 本地开发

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
$env:TEST_URL="http://127.0.0.1:8261"
docker compose -p livearchive-e2e up -d --build --wait
cd frontend
npm ci
npx playwright install chromium
npm test
cd ..
./tests/restart.ps1
docker compose -p livearchive-e2e down -v
```

本机已有 Chrome 可设置 `$env:CHROME_CHANNEL='chrome'` 跳过 Chromium 安装。重启测试需要 PowerShell 7 和上一步生成的首页截图。最后一条命令仅清理专用测试卷。

## Eventernote 公开页面解析

2026-12-13 实测 [Eventernote](https://www.eventernote.com/) 的公开主页有 /users/{name}/events 列表入口。抽查了 [robots.txt](https://www.eventernote.com/robots.txt) 与 [使用条款](https://www.eventernote.com/pages/termsofservice)。公开列表的 .gb_event_list 下有 .date、.event h4 a、.place a、.actor a，li.next a 含 page 和 user_id。最小结构样本在 [列表样本](../tests/fixtures/list.html)。实际请求公开历史列表并成功解析分页、原名、日期、场馆、出演者、详情 URL 与 ID。未验证所有账号、年份或私人记录。网站记录不能证明真实出席。

确认导入后，浏览器会逐场请求公开详情和场馆页，按需保存演出图片、场馆、城市和国家。只补空缺，不改已有场馆、海报和个人笔记。图片来自页面链接，未必是官方海报。若中途关闭页面，可在「我的 Live」点击「补全海报和地点」重试。企划需自行补充。

只请求固定 HTTPS 主机，拒绝重定向，限制用户名和分页参数，每次读取 robots，间隔至少 1.5 秒，每页小于 4 MiB，单请求 12 秒，总计 50 秒，最多顺序读取 12 页并按年筛选。分页上限可能漏掉较早记录。页面变化、登录、验证码、访问限制或网络错误时，请用 CSV、JSON 或手录。使用者须遵守网站条款，确保有权保存与导出图片、链接和内容，勿公开传播未授权媒体。
