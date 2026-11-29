# 明辨康途 · 数据字典

> 一页说清：数据存在哪、谁写、谁读、保留多久、怎么删。用于答辩与交接。
> 原则：健康档案默认只存本机；账号为匿名假名标识；对话与照片默认不落库。

## 表一：浏览器端（localStorage）

| 键名 | 存储 | 写入方 | 读取方 | 内容 | 保留策略 |
| --- | --- | --- | --- | --- | --- |
| `mingbian.profile.v1` | localStorage | 结果页记录查看 | 档案面板 / 关心提醒 | 最近查看的方向与时间 | 上限 200 条，可一键清除 |
| `mingbian.timeline.v1` | localStorage | 结果页 / 手动打卡 | 时间轴图表 | 每日严重度、症状、来源（auto/manual） | 14 天展示，可清除 |
| `mingbian.feedback.v1` | localStorage | 反馈提交失败时降级保存 | 档案「我的反馈」 | 评分、标签、文字、上下文 | 随清除按钮删除 |
| `mingbian.anonId.v1` | localStorage | 首次访问生成 | 反馈 / 时间轴归属 | 匿名 UUID，不含个人信息 | 清缓存即失效 |
| `mingbian.revisit.v1` | localStorage | 结果页设为复诊提醒 | 页面打开时检查 | 提醒日期、方向、状态 | 到期弹一次，可清除 |
| `mingbian.loginHint.v1` | localStorage | 登录提示 | 结果页软门槛 | 提示时间戳 | 7 天内不重复提示 |
| `mingbian.skin.ai.v1` | localStorage | AI 识图设置 | 皮肤模块 | 是否允许外发照片分析 | 默认 false |
| `mingbian.pwa.dismissed` | localStorage | PWA 引导 | PWA 引导 | 是否已关闭安装提示 | 永久（除非清除） |
| `mingbian.envCity.v1` | localStorage | 天气提示 | 天气模块 | 用户手动输入的城市名 | 可清除 |
| `mingbian.weatherCache.v1` | localStorage | 天气模块 | 天气模块 | 天气结果缓存 | 1 小时过期 |
| `mingbian.largeText` | localStorage | 无障碍设置 | 页面样式 | 是否启用大字号 | 可切换 |

> 说明：当前版本未发现独立的「慢性随访」localStorage 键与 IndexedDB 照片存储（`mingbian.chronic.*` 不在代码中）。如后续新增，须同步本表。

## 表二：服务端 KV（绑定名 `FEEDBACK_KV`）

| 键前缀 | 内容 | TTL | 谁写 |
| --- | --- | --- | --- |
| `fb:` | 反馈记录（评分/标签/文字/Top3/症状/UA） | 无 | 反馈接口 |
| `rl:` | 反馈限流计数 | 约 70 秒 | 反馈接口 |
| `chat:` | 对话限流计数 | 约 70 秒 | `/api/chat` |
| `skin:ip:` | 皮肤识图限流计数 | 约 70 秒 | `/api/skin/analyze` |
| `nlu:` | 症状抽取限流计数 | 约 70 秒 | `/api/nlu` |
| `users:` | 匿名账号（username/salt/hash/recoveryHash） | 无 | 注册/注销 |
| `uname:` | 用户名到 userId 索引 | 无 | 注册/注销 |
| `sessions:` | 登录会话（userId/expiresAt） | 7 天 | 登录/登出 |
| `timeline:` | 登录用户时间轴 | 无 | `/api/timeline` |
| `metrics:` | 匿名运营统计（按日） | 无 | `/api/metrics/event` |
| `evals:latest` | 评测产物（判红率等） | 无 | `/api/evals/publish` |

> KV 非强一致：用户名唯一性依赖 `uname:` 索引，极端并发仍可能重名；注销为分批删除，非原子操作。

## 表三：仓库内数据文件

| 文件 | 内容 | 规模 | 谁生成 |
| --- | --- | --- | --- |
| `data/refs.json` | 病种指南出处 | 按病种 | 人工维护 |
| `data/direction-eval.json` | 方向 Top-N 评测集（gold 人工判定） | 约 100 条 | 人工 + 脚本 |
| `data/review-cases.json` | 医生盲评病例 | 100 例 | 脚本生成 |
| `data/review-key.json` | 盲评答案键（仅研究者持有，禁止外发） | 100 条 | 脚本生成 |
| `data/review-csv-template.csv` | 盲评 CSV 空模板 | 表头 | 手工 |
| `docs/evals-latest.json` | 危险信号与分级评测产物 | 若干类 | `tools/run-evals.js` |

## 数据流（5 行）

1. 用户输入（勾选、一句话、拍照）→ 本地 `parseSymptoms` / 像素分析。
2. 可选：`/api/nlu` 或 `/api/chat` 把口语转成症状 id（模型只抽取，不判定）。
3. 本地 `scoreConditions` / `flagsFor` 产出方向、分级、危险信号。
4. 用户主动提交反馈 → `POST /api/feedback` → KV `fb:*`（含 Top3 与症状名，不含年龄/用药/照片）。
5. 匿名运营事件 → `POST /api/metrics/event` → KV `metrics:<日>`（仅症状数量与判红等级）。

## 删除与导出

- **用户清除本机数据**：档案面板「清除」→ 删除 `profile` / `timeline` / `feedback` 等本机键；浏览器清站点数据则全部失效。
- **注销账号**：`POST /api/account/delete` → 删除 `users:{userId}`、该用户全部 `sessions:*`、`timeline:{userId}`、`uname:{username}`，以及其名下 `fb:*`（级联）。
- **开发者导出**：管理端反馈列表（`/api/feedback/list?key=`）、评测产物（`/api/evals/latest`）、KV 按前缀导出。
- **不落库的数据**：对话内容只用于实时请求，不写 KV；照片默认本机，AI 识图不落库。

## 答辩口径

> 健康档案默认只在本机；账号是匿名假名，不含手机号/邮箱/真实姓名；对话与照片默认不落库；反馈仅保留评分、标签、文字与方向上下文，可注销级联删除。