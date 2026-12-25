# API 与数据

[返回首页](../README.md)

统一前缀 `/api/v1`。错误为 `{"error":{"code":"400","message":"…"}}`。本地单用户版聚合读取年度数据，统计、筛选、详情直接复用同一快照。数据库使用 UUID、JSONB 和 DATE，复合外键约束归属与年份，榜单内场次唯一。

| 方法和路径 | 用途 |
| --- | --- |
| GET /health | 数据库连通检查 |
| GET /events?page=1 | 每页 50 个演出 |
| GET /boards/:year | 自动初始化，返回 board、tiers、entries、events、sessions、media、suggestions |
| POST /boards/:year/:action | 带 revision 的原子写入，成功后重新获取快照。冲突 409 |
| POST /assets | multipart 的 file 字段，返回 id |
| GET /assets/:id | 本地原图 |
| POST /sessions/:id/enrich | 根据已保存且核对过的 Eventernote 来源编号补全空白资料，图片仅接受指定 S3 域名的对应活动图片，禁用跳转和内网访问 |
| POST /imports/eventernote/preview | JSON 含 User 和 Year，仅预览 |
| GET /backup | schemaVersion 1、Data 各表、Files 按图片 ID 编码的 Base64 |
| POST /backup | 原始 JSON 文件内容。预览校验并回滚，返回 digest。确认后用相同文件 POST /backup?confirm=对应摘要 |

## 年度写入操作

JSON 键大小写不敏感，保留下划线。

| action | 参数 |
| --- | --- |
| create / edit | title、project、description、poster（图片 ID）与场次字段。新增到现有演出传 EventID，编辑传 SessionID |
| import | Rows 为勾选的场次数组，字段同导入，Group 为临时归组名 |
| remove / delete | SessionID，分别删除该场或所属演出当前年度的场次 |
| series | ids 为年度快照 suggestions 中选中的 First.ID 数组，按版本原子归组，保留独立榜单条目 |
| regroup | SessionID 和目标 EventID，若新建则传 Title 等演出字段 |
| notes | SessionID、notes、setlist_text |
| rate | SessionID、rating 对象。mode 为现地或配信，values 按 [评分说明](../README.md) 的七项及三项独立指标顺序传入 10 个整数，0 跳过，1–10 计分。comment 最多 80 字 |
| clearRating | SessionID，清除该场个人评分和短评 |
| media / removeMedia / moveMedia | SessionID，编辑删除移动时带 ID。kind 为 video 或 setlist_image，传 url 或 asset、title、category、notes。移动 position 使用目标相邻位置的两倍再加减一 |
| tier / dropTier | label、color，更新或删除带 ID |
| order | groups 数组按等级排列，每组 tierId 和 entryIds，空串或 null 为未排名。等级与条目均需恰好一次 |
| merge / split | 合并传 ids，跨等级传 target 等级 ID 或 pool。拆分传 id |
| settings | title 与 settings（JSON 对象字符串） |

## 备份约束

备份不解压外部文件，不以用户文件名构造路径。恢复时验证数据库约束、图片大小、签名和 SHA-256，重新生成存储名。单个 JSON 上限 256 MiB，导出图片合计上限 180 MiB。未引用图片保留 24 小时后在下一次业务写入清理。较大档案建议停写后配套保存 PostgreSQL 逻辑备份和 media 卷。备份含私人感想与图片，未经加密。
