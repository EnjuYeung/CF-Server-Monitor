# main → codex 改动吸收分析

日期：2026-10-19。第二至第四轮比较见后文。状态：比较及用户确认的基础改进已完成，隔离验收通过，已推送 codex 并部署生产；备份及测试/发布产物已按要求清理。

用户最终决定：吸收 HTTP 请求超时、自定义到期提醒 1–365 天、根 LICENSE 和离线 2 分钟选项；自动续期保留提前 1 天顺延。**SMTP、GPU 增强、月流量阈值告警本次均不吸收，不新增对应支持。** 现有周期流量报告与原有采集/协议继续保留。

## 比较基准与结论

已执行 `git fetch --prune origin`。本仓库没有名为 `main` 或 `codex` 的本地短分支，本文按远端 main 与实施前的独立二开分支比较，固定快照如下：

| 标记 | 分支 / 基线 | 完整提交 |
| --- | --- | --- |
| M | origin/main | dfb9bf19c23479398c3835c5f96328364e194c85 |
| C | codex/self-hosted-native-agent，实施前的比较基准 | 30a7ba323c1c5bb8b67f1d1cb4741860da6a604e |
| B | 共同祖先 | e25e47b028c91871ebf40da2d60adfb8cc347d4a |

`git rev-list --left-right --count M...C` 得到 **18 / 26**。B→M 净改动 **51 文件、2723 行新增、1156 行删除**；M 与 C 的末端快照相差 **295 文件**，包含二开架构及同仓库 Agent，不能将这个数量解读为 main 新增了 295 个文件。

main 有值得吸收的功能，按用户确认逐项适配现有模块。本次仅落实请求超时、自定义到期提醒天数、根目录许可文件及离线表单一致性。后文保留其余候选的比较证据，但不代表支持承诺或待实施计划；不整批 merge 或 cherry-pick。

本文的 `M 路径:行号` 和 `C 路径:行号` 均指上述不可变快照，可用 `git show <完整提交>:<路径>` 复核。源码树入口：[main 固定快照](https://github.com/EnjuYeung/CF-Server-Monitor/tree/dfb9bf19c23479398c3835c5f96328364e194c85)、[codex 固定快照](https://github.com/EnjuYeung/CF-Server-Monitor/tree/30a7ba323c1c5bb8b67f1d1cb4741860da6a604e)。

## 必须保留的部署与运行边界

依据用户要求、AGENTS.md 和 architecture.md，吸收后继续满足：

- Vue 3 页面由 Node.js 24 单主控提供；使用本地 SQLite WAL 和现有持久数据目录。
- 主控运行于 Docker bridge，容器使用 HTTP/WS，外部反代终止 HTTPS/WSS；同机原生 Agent 仍可访问宿主映射端口。
- 保留最多 50 Agent、10 看板用户的目标、7 天历史、地区识别与一致性备份。
- 原生 Agent 保持 Linux amd64/arm64 两个目标，由本仓库构建、主控 `/agent` 与 `agent-releases` 归档分发；不改回上游镜像或 GitHub Release 下载。
- 保留 Agent 协议、节点实例寿命、认证接收时间、统一上报处理、通知 outbox 和前端取消/恢复机制。
- 不引回 Workers、D1、Durable Objects、Turnstile、周轮换历史表或外部数据库。

在现有 SQLite 中增量加字段、在现有 Node 进程中增加通知渠道、在现有 `gpu_info` 中使用可选字段，本身不需要改变部署拓扑。它们仍须验证旧安装、协议和备份兼容。

## 全部 18 个 main 独有提交

按 B→M 顺序列出；短 SHA 均可在本仓库唯一解析。

| 提交 | 实际改动与最终状态 | 对 codex 的建议 |
| --- | --- | --- |
| 428d2be | 报告调度槽位、250ms 看板批量推送及延迟展示调整 | 批量推送已覆盖；报告槽位后被主线删除，保留 codex 自己的调度 |
| 2951a88 | Mikus 樱花由 Canvas 改成 CSS 动画 | codex 已删除此装饰，不恢复 |
| 8e80872 | 到期提醒支持自定义 0–365 天 | 优先吸收，0 仍表示关闭；修正旧布尔配置兼容陷阱 |
| d76af45 | 流量报告基线、失败重试、错过周期处理 | 后被 e083e48 撤销；仅作历史参考，不整块移植 |
| 561b18c | Turnstile 服务端验证增加超时 | codex 没有 Turnstile，排除 |
| d6cf2ee | GitHub OAuth、流量基线按钮、持久通知任务、剪贴板函数等混合变更 | OAuth 单列可选；通知目的已有 outbox 覆盖；报告体系后被删除；剪贴板回退已覆盖 |
| 1cbc7ba | GPU 显存、SM 频率、功率图表 | 用户确认不吸收、不新增支持 |
| e083e48 | 删除流量报告、基线、通知任务体系及相关测试 | 不吸收这些删除，保留报告与 outbox |
| 0bd0378 | 新增 SMTP，依赖 cloudflare-smtp | 用户确认不吸收、不新增支持 |
| 84aefa1 | SMTP 配置校验、TLS 参数、失败原因、错误分类 | 随 SMTP 一并排除 |
| 1bc4eb2 | 通知表单布局、前端最小离线时间、主题商店同步、media-src | 布局按需取用；不修改 codex 离线范围；主题商店已删除；媒体来源扩展非必需 |
| b7cc47b | 提前 min(提醒天数,5) 天顺延日期、顺延通知、自动续期节点退出到期提醒 | 用户确认保留 codex 提前 1 天规则，不引入此行为变化 |
| f31dd18 | 月流量阈值告警、配置、存储和 HTTP/WS 接入 | 用户确认暂不吸收、不新增支持 |
| 19af7d1 | 修正阈值 null/0/正数三态，补齐列 | 随月流量阈值告警一并排除 |
| a5cff8d | 分区编码主键查询优化，删除旧索引/缺列回退 | 不移植其存储机制；codex 已有本地索引逐桶查询 |
| b63f341 | 可选 HTTP 超时、启动配置 15 秒超时、Turnstile 缓存处理 | 仅吸收超时能力，保留 codex 调用方取消信号 |
| 8b03d93 | 后台生成上游 Docker Agent 安装命令 | 不纳入默认范围；它不是主控 Docker 部署改进 |
| dfb9bf1 | 新增根 MIT LICENSE | 可独立补齐；保留原版权，考虑运行镜像中的许可文件交付 |

特别注意：`428d2be → d76af45 → d6cf2ee` 的报告与可靠投递演进被 `e083e48` 大量撤回。不能按提交标题将这些阶段累加为 main 最终功能。该删除提交说明涉及 Workers Cron/CPU 约束，codex 的本地调度没有直接跟随的理由。

## 优先考虑的小范围改动

### HTTP 请求超时

来源：b63f341。M `src/frontend/utils/http.js:120` 创建超时控制器，`:127` 将其交给 fetch；M `src/frontend/main.js:72` 为启动配置启用 15 秒。C `src/frontend/main.js:24` 的启动读取没有超时，确有改进空间。

不能直接替换 HTTP 工具：C `src/frontend/state/dashboardState.js:280` 创建快照控制器，`:314` 将 signal 传出，C `src/frontend/composables/useDashboardState.js:12` 交给 HTTP，C `src/frontend/utils/http.js:110` 传到 fetch。配置变化和停止分别在 C `dashboardState.js:263`、`:369` 取消。移植要组合调用方取消和超时，保留分来源 token、401 清理、随机后台路径及晚到响应隔离。

M 在响应头返回后就清理计时器，未覆盖后续 JSON 正文读取。若采用“完整请求超时”，正文读取也应计时。建议先为启动配置等明确的读取路径启用；历史、备份和写操作分别约定，不能一律套用 15 秒，也不能把客户端超时解释成后台操作已回滚。Turnstile 重试和缓存处理不吸收。

### 自定义到期提醒 1–365 天

来源：8e80872。M `src/utils/settings.js:17` 的上限为 365，C `src/shared/notificationConfig.js:5` 仍为 7。C `SettingsPanel.vue:707` 只提供 1–7 天。UI 可借鉴 main 的自定义输入状态，M `SettingsPanel.vue:935`、`:966` 避免输入过程中因中间值等于预设而折叠输入框。

核心陷阱是 C `notificationConfig.js:84` 将旧布尔 true 映射到“当前最大值”。只将 MAX 改成 365 会令原本的 7 天变成 365 天；M 也保留了这处问题。应将 **旧 true → 7** 与 **新输入上限 → 365** 分离，继续复用 codex 的共享读取/原始输入校验/部分更新。C `test/notification-config.test.js:18` 明确约定旧 true 为 7。

### 许可文件与离线表单一致性

M `LICENSE:1` 新增主控根 MIT 许可，C 根文件缺失；C `agent/LICENSE:1` 已有相同文本，C `Dockerfile:25` 目前只复制 Agent 许可。建议补主控根许可及其交付位置，不将其误认为 Agent 专有许可。

另发现 C `src/shared/notificationConfig.js:2` 允许最短 2 分钟离线告警，而 C `SettingsPanel.vue:695` 的选项从 3 分钟开始。可顺手补齐 2 分钟选项。此项是对照时发现的 codex 一致性问题，**不是直接移植 main 的最短 5 分钟行为**；M 后端 `src/utils/settings.js:14` 实际也仍允许 2 分钟。

## 未采纳候选：月流量阈值告警

用户已确认本次不吸收、不新增支持；以下仅保留比较结论。

来源：f31dd18 + 19af7d1。main 的最终三态约定有价值：节点阈值 **null/空 = 跟随全局，0 = 显式关闭，1–100 = 节点覆盖**。M `src/utils/traffic.js:9` 使用 1024³ 字节作界面 GB，`:34` 支持 total/dl/ul/max；M `src/database/schema.js:86` 增加阈值与告警状态。codex 已有月流量、限额及算法，但 C `schema.js:29`、`src/services/serverInput.js:55`、`src/shared/notificationConfig.js:335` 都没有阈值告警字段。

C `src/services/notifications/traffic.js:212` 是周期流量报告，不等价于阈值告警。建议两者并存，新告警默认关闭，先保持现有通知数量和行为。

建议接入边界：

1. 共用纯计算与三态规则；新输入遵守 codex 的严格校验，不能直接复制 main 的 parseInt/夹取逻辑。
2. 全局项进入共享 notificationConfig，节点项进入 serverInput，贯穿新增、编辑、批量编辑、导入导出和 SQLite 旧安装补列。
3. HTTP/WS 复用 AgentReports 的共同处理流程；使用按采样先后判定的有效最新月流量，避免延迟补报覆盖状态或误判重置。
4. 告警状态变化与 `enqueueNotification` 在同一个同步 SQLite 事务提交，由 outbox 异步投递；继续检查节点删除/重建寿命。

不能搬 M `src/services/notification.js:706` 的“先发远程通知、后 CAS 更新状态”。CAS 不能撤回已经发送的重复通知，也不能保证进程中断时事件和状态一致。C `src/services/outbox.js:4` 已有入队接口，`:23` 区分未配置/失败/送达，应该沿用。

还需决定账期重置语义。M `notification.js:690` 以“当前用量低于上次告警用量的 50%”推断重置，`:700` 用阈值和限额签名抑制重复，签名不包含流量算法。若上次 80 GB 告警，主控重启后新周期首次已是 45 GB，未低于 40 GB，之后可能继续被旧状态抑制。它不能直接被描述为严格的“每账期一次”。是否继续这种近似规则，或按明确账期标识/重置日实现，应在决定纳入该功能后继续讨论。

## 其他未采纳候选

### SMTP 邮件通知

用户已确认本次不吸收、不新增支持。

来源：0bd0378 + 84aefa1。可吸收 `smtp://` 目标约定、地址/凭据/TLS 校验、多收件人、测试错误提示；M `src/services/notification.js:633`、`:734`、`:785` 分别是识别、解析和错误分类。codex 的 C `src/services/notifications/delivery.js:198` 尚无 SMTP 分支。

**功能可在现有 Node 主控中完成，无需增加容器；main 的实现不能直接使用。** M `notification.js:817` 明确说明 cloudflare-smtp 依赖 cloudflare:sockets，M `package.json:39` 新增该依赖。应改用兼容 Node 的 SMTP TLS 传输，保留 465 隐式 TLS、587 STARTTLS 等约定，不沿用仅因 Workers 而禁止 25 端口的理由。

接口继续返回 C `delivery.js:388` 的 delivered/failed/unconfigured，由现有 outbox 决定投递状态。测试通知继续使用 C `src/handlers/admin.js:333` 的未保存草稿和共享校验，错误原因应脱敏。永久错误是否停止队列重试是另一项策略，不能随 SMTP 移植悄悄改变现有持续退避行为。

### GPU 图表与原生 Agent 采集

用户已确认本次不吸收、不新增上述增强支持。

来源：1cbc7ba。M `src/frontend/views/ServerDetail.vue:246`、`:262`、`:278` 新增显存、SM 频率和功率图表，依赖 `gpu_info` 的 mem_used/mem_total（MiB）、sm_clock（MHz）、power（W）等可选键。

codex 的主控已能保留这些扩展键：C `src/database/schema.js:299` 序列化整个 gpu_info，C `src/utils/metrics.js:208` 传出；不必为它更换数据库或增加服务。但 C `agent/internal/cfprobe/metrics_common.go:152` 仅查询 index/name/utilization.gpu，`:185` 仅上报 id/name/info。**只移植页面，当前自带 Linux Agent 用户不会因此获得新指标。**

完整吸收需补 Agent 可选采集，兼容不支持某项查询的驱动；并处理 C `ServerDetail.vue:1420` 将 gpu_info 列为静态字段、`:1622` 忽略实时合并的问题。新字段晚出现、多 GPU、GPU 移除、真实零值与缺失值必须正确区分。沿用可选字段和现有自托管版本链，保持旧 Agent 兼容；新增二进制发布还需对应的构建与隔离分发验收。

### 自动续期规则和通知

用户已确认继续保留 codex 当前提前 1 天规则，不引入主线的续期时机、通知及提醒范围变化。

来源：b7cc47b。M `src/services/notification.js:1317` 提前 min(提醒天数,5) 天推进日期，`:1329` 将所有自动续期节点排除到期提醒，`:1346` 有渠道时发送“自动续费成功”。C `src/services/notifications/expiry.js:30` 仍固定提前 1 天，且没有日期顺延通知。

这是业务行为变化：提醒设为 7/30 天会从提前 1 天变为 5 天；提醒关闭时会从提前 1 天变为到期当天，但仍可能收到顺延通知。建议第一批保持 codex 现有规则，单独讨论是否需要改变时间、排除提醒和新增通知。

两分支的续期辅助函数都只推进记录日期，C `src/shared/billing.js:226` 和 M `src/utils/serverBilling.js:227` 没有支付或服务商 API。若新增事件，建议称“到期日期已自动顺延”，把日期修改与事件入队放在同一事务，避免日期已推进却丢失通知。保留现有辅助函数的 UTC 日期约定和按配置时区发提醒的区别。

## 已覆盖或默认不吸收的部分

| 内容 | 核查证据与理由 |
| --- | --- |
| 250ms 看板批量推送 | C `src/realtime/RealtimeHub.js:35`、`:653`、`:663` 已有全列表合并和详情即时推送，不覆盖节点寿命与样本上限保护 |
| 长历史查询优化 | M `src/database/schema.js:198` 依赖双周表与 partitionId，`:247` 使用编码主键；C `schema.js:87` 的 (server_id,timestamp) 索引与 `:119` 的逐桶 seek 已实现同类目的。不能删除必要索引或恢复周分区 |
| 持久通知与重试 | C `src/services/outbox.js:9` 已实现，周期报告的 claim、基线与入队在 C `notifications/traffic.js:222` 原子提交；保留现有报告，不取 main 后续删除 |
| 离线与时间处理 | C `notifications/offline.js:45` 使用接收时间，serverPresence 保护上报周期；C `notifications/time.js:49` 支持错过整点后的检查，继续配合日期去重。不倒退成 main 的持久样本时间和严格整点匹配 |
| 剪贴板回退 | C `src/frontend/views/admin/index.vue:695` 已有 API/textarea 回退、执行结果判断和清理，模块提取不是新增用户能力 |
| Docker Agent 安装 | M `src/frontend/views/admin/index.vue:1999` 使用上游 GHCR 镜像，`:2001` 使用 host 网络；提交没有主控 Dockerfile。会绕开当前原生 Agent 构建与版本链，默认排除 |
| GitHub OAuth | 可在 Node 重实现，部署拓扑不必变；但 M `src/handlers/githubAuth.js:82` 固定回 /admin、`:217` 仅设置 cookie，与 C `src/middleware/auth.js:104` 的随机入口/会话版本和 `:127` 的 Bearer 认证不同，还需接 TOTP。默认本轮不纳入，不能直接抄回调 |
| Turnstile、Mikus、主题商店 | codex 已删除对应能力；相关优化不构成当前缺陷，不恢复这些组件 |
| CSP media-src | M `src/utils/csp.js:69` 允许媒体复用图片来源，是新增跨域媒体能力；C 已有 default-src self 回退。无对应需求时不作为必要修复 |

## 已确认的实施范围

用户已确认下表，无待决的功能范围问题；本次不产生新的架构 ADR：

| 范围 | 内容 | 用户决定 |
| --- | --- | --- |
| 本次实施 | HTTP 可选超时、自定义提醒天数、根许可文件；补齐离线 2 分钟 UI | 按推荐落实 |
| 不吸收 | 月流量阈值告警 | 暂不新增支持，现有流量报告保留 |
| 不吸收 | SMTP 邮件渠道 | 暂不新增支持 |
| 不吸收 | GPU 展示 + 原生 Agent 采集 + 实时更新 | 暂不新增上述增强支持 |
| 保持现状 | 自动顺延日期的时机及通知 | 继续提前 1 天，不增加主线通知/排除规则 |

实现细节按上述范围及现有模块职责处理。没有创建 ADR，因为没有新的架构取舍。GitHub Issues 仍为问题与规格入口，本轮未创建或修改远端事项。

## 实施与验收结果

本次按已确认范围实施；下表区分实际验证、保持原规则及用户排除项。完整证据、命令、环境和一次容器检查脚本修正见 TEST_REPORT.md。

| 编号 | 用户行为 / 操作 | 预期与验证方式 | 当前状态 |
| --- | --- | --- | --- |
| ABS01 | 配置请求无响应、只有响应头、慢正文；调用方取消与 401 | HT01–HT06 真实 HTTP；AS05/AS06 浏览器分别在 15692/15398ms 显示重试提示并保留认证；既有认证/实例浏览器回归 4/4 | 通过 |
| ABS02 | 保存 0/1/7/8/365，拒绝 366/小数/负数；读取旧 true；输入自定义 12 | NC13/NC14、AS01–AS03 真实表单、REST、SQLite 重启及本地投递；true 仍为 7，输入焦点保持，三语言回读 | 通过 |
| ABS03 | 月流量阈值告警候选 | 用户确认本次不吸收、不新增支持；现有周期报告仍参加完整回归 | 跳过（范围排除） |
| ABS04 | SMTP 候选 | 用户确认本次不吸收、不新增支持 | 跳过（范围排除） |
| ABS05 | GPU 新图表及采集候选 | 用户确认本次不吸收、不新增这些增强支持 | 跳过（范围排除） |
| ABS06 | 自动续期 | 不改主线新行为；NC14 实测提前 5 天不顺延、提前 1 天才顺延，仍只有原到期提醒事件 | 原规则回归通过 |
| ABS07 | 安装、核心流程、异常/边界、持久化、回归与构建 | npm ci、geoip:download、build、test:all、test:acceptance 均退出 0；191 项 Node、19 项主控、7 项原生 Agent；实际 Docker bridge 检查 AD01–AD05 | 通过 |
| ABS08 | Agent 安装、更新或分发专项 | 本次未修改原生 Agent、安装/更新/分发实现或版本；未运行 test:agent-deployment，保留 Linux 双目标并在 AD02 校验实际目录 | 不适用 |
| ABS09 | 离线 2 分钟、手机/明暗/键盘 | AS01/AS02 保存及刷新为 2，AS04 的 1440/375px 四组截图已查看，横屏无溢出，控件至少 44px | 通过 |
| ABS10 | 根 MIT 许可与运行镜像交付 | LICENSE 与原 Agent 许可完全一致；AD02 校验 /app/LICENSE SHA-256=89b8f89a15bf1eeea3292b91b832fc87afea696d4fba37b291cdff52dde7a572 | 通过 |

初轮仅作 Git/源码分析；用户确认后完成上述实现和隔离验证，随后按新授权将功能提交 b046f9f 推送 codex 并部署 https://jm.zedy.cc，生产镜像为 58c76d62665d。生产 .env 和业务数据保留，原始测试证据、生产副本及发布脚本/日志/截图均已按要求删除；实测结果及清理记录见 TEST_REPORT.md，可重跑的测试源码保留。

## 第二轮比较（2026-11-02）

上文是第一轮记录；本节对比之后 main 的新增提交，并记录用户对第二轮范围的决定。服务器缓存的 `origin/main` 仍停在 `dfb9bf1`，本轮通过独立克隆读取 GitHub 实时内容。

| 标记 | 分支 / 基线 | 完整提交 |
| --- | --- | --- |
| M2 | origin/main，与原作者 huilang-me main 一致 | 609cc0b0998793510453be8eadced2064b28ad7d |
| C2 | codex/self-hosted-native-agent，实施前 | 85883bab259319693e6345520893f317e54b34a9 |
| B | 共同祖先 | e25e47b028c91871ebf40da2d60adfb8cc347d4a |
| A | 上游 cfsm-agent main；codex Agent 基线仍为 v1.0.16 的 10e4938 | 99b8219（较基线新增 25 个提交） |

`git rev-list --left-right --count M2...C2` 得到 **45 / 30**，其中 27 个 main 提交晚于第一轮快照 M。

### 第一批：已实施（只改主控）

| 内容 | 来源 | 适配说明 |
| --- | --- | --- |
| 详情与历史缓存上限、过期清理 | 1c77b4d | 沿用上游容量 1000/200；公开接口另加 UUID 校验，上游没有。保留 codex 仍在使用的按节点清理 |
| 剩余价值按剩余时长折算 | 310d664 | 总价值跟随上游同口径，避免出现剩余价值大于总价值；保留逐台卡片所需的导出 |
| 详情页最后更新 | 4a8d3f5 | 上游用采样时间；codex 的 REST last_updated 和在线判定都是接收时间，因此 last_updated 用主控接收时间，图表改按采样时间定位 |
| 精简安装命令 | bbfbd8b | 保留 codex 必需的下载地址；不引入上游 GitHub 下载和多平台分支；弹窗按实际配置显示 Ping 模式 |
| 设置页保存栏吸底 | ee8ecbf | 背景改为不透明叠色，避免表单文字透出；按钮不少于 44px，补齐中英日提示 |
| 删除未使用的日期适配器 | 0a657b4 | 图表使用 category 坐标，无时间刻度；只取依赖清理，不取该提交的后台入口和 GitHub 登录改动 |

### 第二批：已实施、发布并完成实际节点升级（Agent v1.3.2）

用户于 2026-11-03 确认实施计划并要求开始。选择适配 A 的 `3d1c73768442159d0c0e136121d15a84d35e1025`，独立版本递增为 **v1.3.2**，保留 v1.0.16 来源基线。

| 内容 | 本项目适配 |
| --- | --- |
| 网卡读取失败保留流量基线并告警 | 区分失败与真实零值；失败不写流量检查点，启动/配置刷新恢复匹配网卡及当前账期的已保存累计，恢复后按有效基线计算增量；普通日志记录首次故障、恢复及检查点写入失败 |
| 外部命令超时 | 采集/查询命令执行上限 30 秒，输出管道额外等待上限 1 秒；保留服务启动及后台更新进程生命周期 |
| 上报随退出取消 | 普通 HTTP、WS 回退及校正确认绑定 Agent 上下文；读取正文失败时不接受部分配置或确认上报成功；保留 300 样本失败补发 |
| 安装前校验流量校正 | 在清理旧安装、停止服务、替换程序及写配置之前校验参数并读取网卡；同时拒绝 NaN/Inf，读取失败不应用或确认校正 |

完整构建、200 项 Node、161 项 Go 及竞态、19 项主控、9 项原生 Agent、11 项真实部署验收通过；双架构程序及清单与候选镜像逐字节一致。隔离环境的真实 v1.3.1 自动升级、回退及再升级、非法安装保护与配置/流量保留均通过。2026-11-03 按后续授权将功能提交 `6b22fe5` 推送 codex，并于北京时间 16:09:50 发布 `server-monitor:upstream-batch2-20261103`（ac6fd4067353）；公网 HTTPS/WSS、双架构下载校验、16/16 新上报、数据与其他应用保持，测试和老旧产物已清理。随后按用户升级授权手动升级 15 台，另 1 台已自动更新；北京时间 16:55:31 复核 **16/16 实际运行程序与主控上报均为 v1.3.2**，配置、服务、月流量及路由器网络保持。验证命令、逐项结果、保留回滚材料及限制见 `TEST_REPORT.md`。

生产发布与节点升级顺序：先保留当前主控镜像和 v1.3.1 归档，完成在线一致性备份；按原 Compose 配置切换已验收候选镜像，确认 `/agent/latest`、双架构校验清单、历史归档及原有节点上报，再分批升级节点并核对版本、配置与月流量。`AUTO_UPDATE=1` 节点继续按启动/24 小时周期检查，关闭者使用后台安装命令覆盖安装。既有安装指定版本的形式为：

```sh
curl -fsSL https://monitor.example.com/agent/install.sh | sh -s -- install \
  --download-url=https://monitor.example.com/agent --install-version=v1.3.2
```

回退节点时先关闭本地自动更新，使用相同命令指定 `--install-version=v1.3.1 -auto_update=0`；主控使用发布前保留的镜像及原配置重建。升级和回退均沿用既有节点 ID、配置及流量文件；本批没有数据库结构变更。

### 可选项（未实施）

| 内容 | 判断 |
| --- | --- |
| 自动发现（b5e7d83 等及 A 的 b31b827 等） | 需同时改主控、Agent 和后台，批量上新机时再做 |
| 设置导入导出（609cc0b） | SQLite 备份已覆盖灾备，只对跨实例迁移有用；上游导出含明文通知凭据，也能导入自定义脚本，不能照搬 |
| iOS 主屏图标与 manifest（dd785ea） | 需要添加到主屏时再做 |
| 新增语言与通知语言（fa60c60、ad41c7d） | 暂缓；需补 codex 独有文案的翻译，下拉框也与现有方形循环按钮冲突 |
| 三网面板自动补位（ed8c869） | 暂缓；生产 16 个节点的电信、联通、移动均已启用，没有效果 |
| 自定义 User-Agent（5ddd42c、b616b77） | 只有配置了 WAF 规则才有用，生产未经 Cloudflare，也要发布 Agent |

### 不需要吸收

- D1 与 Workers 优化：a5b6ca5、1355c85、0da0709、8b7180f、ee6020b、bee3602。codex 使用 SQLite，没有对应问题。
- codex 已解决：e5e9a02（非 ASCII 用户名）、0a657b4 的后台入口归一化、42ad10a 的请求体限制与删除后断开连接。
- 单进程不需要：ee8ecbf 的刷新缓存按钮。
- A 的 9d5bb18（上报熔断）：为 Workers 额度设计，失败时丢弃样本，与 codex 保留 300 个样本补发相反。
- A 的磁盘按 fsid 去重、trimafs、MIPS、Windows、macOS 改动：不影响当前 Linux 原生节点。
- GitHub 登录：上游已删除。

第一轮确认不吸收的 SMTP、GPU 增强（含 A 的 6d0c8fd）、月流量阈值告警和上游续期规则继续排除。

## 第三轮比较（2026-11-14）

状态：**已实施并通过免费云隔离验收**（结果见本节末“实施与验收结果”）。比较部分的结论来自阅读两个固定快照的源码；“待复现”项已在原代码复现属实后才修改。

本轮除列出 main 的新增功能外，按用户要求对两边都有的功能比较实现（代码量、性能、逻辑、数据准确度）。部署架构差异不比较。

| 标记 | 分支 / 基线 | 完整提交 |
| --- | --- | --- |
| M3 | origin/main，与原作者 huilang-me main 一致 | 1be24f0eabdcc2d06c215c45258382b02e438b49 |
| C3 | codex/self-hosted-native-agent | 387fe342869403dc3430effbd130e62261cfe381 |
| B | 共同祖先 | e25e47b028c91871ebf40da2d60adfb8cc347d4a |

`git rev-list --left-right --count M3...C3` 得到 **59 / 35**，其中 14 个 main 提交晚于第二轮快照 M2。服务器的 `origin/main` 跟踪引用已于本轮更新到 M3。上游 Agent 仓库不在本轮范围，只在某项功能必须改 Agent 时提及。

下文 `M 路径:行号`、`C 路径:行号` 指 M3、C3 快照。

### 共有功能的实现比较结论

**main 在共有功能上没有成块的实现优势。** 同源部分（计费辅助函数、指标聚合策略、月流量透传、节点详情页）两边基本逐行相同；已分叉的部分 codex 更严谨。main 的价值主要在新增功能。

| 维度 | 结论 | 主要证据 |
| --- | --- | --- |
| 代码量 | codex 更精简且没有丢共有功能 | 前端约 1.7 万行对 2.4 万行；历史存储 C `src/database/schema.js` 329 行对 M 866 行（差额为周分区与编码主键）；后台页 C 1509 行对 M 2650 行 |
| 性能 | 实质等价 | main 的样本先截断再排序、延迟窗口只取延迟列，在 2MB 上报上限和 2 小时窗口下无可见收益；读库失败沿用缓存是为 D1 抖动设计 |
| 逻辑 | codex 更好 | 上报拒绝超前 60 秒或早于 7 天的采样时间（C `src/services/agentReports.js:103`）；离线按接收时间并随上报周期放宽；告警状态与入队同一事务并由 outbox 重试；到期提醒按日去重；看板按节点实例隔离并拒收快照外节点 |
| 数据准确度 | codex 更好，main 仅公网 IP 补位一处领先 | 延迟与丢包保留小数，M `src/database/schema.js:595` 用 parseInt 截断；历史写入失败 codex 抛出、M `schema.js:674` 只记日志仍返回成功；首页延迟区分“超时”和“无采样”，M 把 0 画成 0 ms |

两边一致、不构成差距但需要知道的口径：流量上限与显示按 1024 进制换算却标 GB（C `src/frontend/composables/useServerCardData.js:74`、`src/frontend/utils/api.js:275`），用户确认保持现状；长区间历史每个时间桶只取一行，短暂尖峰在 24 小时和 7 天图上可能不可见；一包上报的多个采样样本只形成一条历史记录，是术语表已定的约定。

已核实不存在的疑点：超时不会在历史图中画成 0 ms。Agent 超时上报字符串 `"null"`（C `agent/internal/cfprobe/agent.go:591`），落库为空值（C `src/database/schema.js:252`），前端读到空值断线（C `src/frontend/views/ServerDetail.vue:1200`）。

### 确认吸收自 main（7 项，未实施）

| 内容 | 来源 | 适配要求 |
| --- | --- | --- |
| 资源告警规则支持 TCP/UDP 连接数 | b18b36f；M `src/utils/settings.js:84` | Agent 已上报这两个值，只改主控；缺失值保持为空，不能当作 0，避免误发恢复；阈值按 codex 的严格校验，不照搬上游的夹取 |
| Agent 未探到公网 IP 时用来源地址补位 | 612027c；M `src/utils/metrics.js:38` | 复用经可信代理解析的来源地址，不读原始请求头；过滤私网与 Docker bridge 地址，过滤后为空则保持为空 |
| URL 输入框清除按钮、手机首页统计两列、详情图表横轴刻度防挤 | 82a697c；M `src/frontend/styles/main.css:3616`、`src/frontend/views/ServerDetail.vue:1143` | 清除按钮放大到 44px 触控尺寸 |
| 导出节点失败时给出提示 | M `src/frontend/views/admin/components/DatabasePanel.vue:98` | C 同文件 `:101` 失败时静默 |
| 财务弹窗显示缺到期日、已过期的节点数 | M `src/frontend/views/Dashboard.vue:349` | C `src/frontend/utils/finance.js:209` 仍在计算但未显示 |
| 开启自动更新前确认 | M `src/frontend/views/admin/index.vue:2152` | 防误触 |
| Agent 密钥改常量时间比较 | M `src/middleware/auth.js:179` | C `src/handlers/update.js:27`、`src/realtime/RealtimeHub.js:366` 两处 |

### 对照中发现的 codex 自身问题（非来自 main）

以下问题在 main 中同样存在或无对应实现，不是吸收项；单列是为避免日后误认为修复来自上游。

**确认纳入本轮（6 项，未实施）**

| 内容 | 证据 | 说明 |
| --- | --- | --- |
| 详情页切换范围时晚到响应覆盖图表；新范围无数据时不清图；初始化未完成即离开页面会泄漏连接和监听 | C `src/frontend/views/ServerDetail.vue:1668`、`:1255`、`:1764` | 三个小缺陷 |
| 后台“WS 超时分钟”设置对看板不生效 | C `src/frontend/composables/useDashboardState.js:13` | 让设置对看板生效；不照搬 main 的隐藏即断开 |
| 到期判定时区不一致 | 前端按 UTC 零点解析到期日；C `src/shared/billing.js:221` 自动续费按 UTC 日期，到期提醒按通知配置时区 | 前后端统一到通知配置的时区。现状下北京时间 0–8 点两者差一天，到期当天 08:00 起即显示已过期 |
| 主控停机超过离线阈值后重启，可能先发全员离线再发恢复 | C `src/services/scheduler.js:31`、`src/services/notifications/offline.js:45` | **待复现**，属实再改 |
| outbox 未送达记录永不过期 | C `src/services/outbox.js`、`src/database/schema.js:103` | 过期时长实施前由用户确定 |
| 按月自动续费遇月末日期永久漂移（如 31 日漂到 28 日） | C `src/shared/billing.js:216` | 修正规则实施前由用户确定 |

**只记录并各开一个 GitHub Issue（本轮不实施）**

| 内容 | 证据 | 待定事项 |
| --- | --- | --- |
| 流量报告用开机以来的网卡计数求差，节点重启后少算；“每日”窗口是两次报告之间而非自然日 | C `src/services/notifications/traffic.js:27`、`:122`、`:231` | 报告按自然日还是报告间隔、改用月流量累计还是继续用网卡计数，需用户单独确定口径；[EnjuYeung/CF-Server-Monitor#1](https://github.com/EnjuYeung/CF-Server-Monitor/issues/1)。**2026-11-14 用户选择改用月流量累计、窗口保持报告间隔，已修复** |
| 飞书、钉钉、企业微信、Server 酱、WxPusher 只看 HTTP 状态，业务失败也标记为已送达 | C `src/services/notifications/delivery.js:251` | 各渠道失败响应格式需逐个核对；[EnjuYeung/CF-Server-Monitor#2](https://github.com/EnjuYeung/CF-Server-Monitor/issues/2)。**2026-11-14 已按官方文档与实测返回修复；用户决定配置错误停止重试并保留原因** |

### 本轮确认不吸收

- 用户确认不需要：iOS Scriptable 多节点与延迟小组件（0b62b14 等）、App 访问口令（8f86307、1be24f0）。
- 按部署差异排除：登录下发 `cfsm_ua` Cookie（7f44660）、Docker 安装命令补参数（7d7dd34，codex 不分发 Docker Agent）。
- 收益不足：语言包按需加载（切换语言变为异步，当前规模无感）、看板隐藏即断开（与现有恢复补取逻辑冲突）、保存设置函数内的字段白名单（上层已过滤）。
- 第二轮“可选项”六项继续暂缓，复核均仍存在于 M3：自动发现、设置导入导出、iOS 主屏图标、新增语言与通知语言（现为 7 种）、三网面板自动补位、自定义 User-Agent。设置导出仍明文包含 Telegram token 与 Webhook 地址。
- 第一轮排除的 SMTP、GPU 增强、月流量阈值告警和上游续期规则继续排除。

本轮没有新增术语，未修改 GLOSSARY.md；没有新的架构取舍，未创建 ADR。

### 第三轮实施决定（2026-11-14）

| 待定事项 | 用户决定 | 实现 |
| --- | --- | --- |
| outbox 未送达记录过期时长 | 24 小时 | 发送时跳过、调度清理时删除超过 24 小时的未送达事件（含未配置渠道）；已送达记录仍保留 7 天 |
| 按月续费月末漂移修正规则 | 记录原始账单日 | `servers.billing_anchor_day`（1–31），取保存到期日时的日号；续费取 min(账单日, 当月天数)。账单日只在与到期日吻合时沿用，新填日期即改为新日号；旧库升级按当前到期日初始化，已漂移节点需重新填一次到期日 |
| 两个只记录的问题 | 各开一个 GitHub Issue | 已创建：流量报告口径 [EnjuYeung/CF-Server-Monitor#1](https://github.com/EnjuYeung/CF-Server-Monitor/issues/1)；五个渠道只看 HTTP 状态 [EnjuYeung/CF-Server-Monitor#2](https://github.com/EnjuYeung/CF-Server-Monitor/issues/2) |
| 旧备份 | 发布后连同 11-03 回滚材料一并删除 | 见 TEST_REPORT.md 发布记录 |

### 第三轮实施与验收结果

| 内容 | 实现要点 | 验证 |
| --- | --- | --- |
| TCP/UDP 连接数告警 | 共享配置新增 tcpConn/udpConn，整数阈值；告警窗口把缺失计数保持为 null，评估时跳过而不恢复；最新广播样本的缺失计数为 null | R3-01–R3-03、UB01 |
| 公网 IP 补位 | `getClientIpFallback` 使用 proxy-addr 解析的 `request.clientIp`/WS 握手地址，复用 `isPublicIp` 并另排除 CGNAT；只在 ip_v4/ip_v6 都为空或 "0" 时补 | R3-04 |
| 清除按钮、手机两列、横轴 | 44px 触控区域；两列等高，三项时末项占满；`autoSkipPadding: 16` | UB02、UB06、DV03 |
| 导出失败、财务计数、自动更新确认 | 红色 role=alert 提示；财务弹窗底部计数；编辑弹窗内确认框，Esc/取消不开启 | UB03–UB06 |
| 常量时间比较 | `src/utils/secret.js`：SHA-256 摘要后 timingSafeEqual；HTTP、WS 及 API_SECRET 初始登录三处 | R3-05 |
| 详情页三缺陷 | 请求序号丢弃过期响应；空范围清图并清平均值；卸载标记阻止初始化后续步骤 | UB08、UB09 |
| 看板 WS 超时 | 状态模块按 /api/config 的分钟数连接，超时暂停连接与轮询；关闭保持暂停，继续重连补取；不在页面隐藏时断开 | R3-10、UB10 |
| 到期时区 | `getExpireTimestamp`/`getZonedDateString`；前端卡片、详情、财务与后端续费、提醒都以通知时区当天 0 点为界 | R3-09、UB07 |
| 重启离线 | 启动后一个离线期限内，未收到新上报的节点保持原告警状态 | OR01（原代码复现失败、新代码通过） |
| outbox 过期、账单日 | 见上表 | R3-06–R3-08、UB05 |

全量回归：211 项 Node、Go Agent、19 项主控 + 9 项原生 Agent 验收、五组原有浏览器回归及本轮 10 项浏览器验收通过。原生 Agent 未改动。

2026-11-14 按用户授权将功能提交 `382b7ec` 推送 codex，并于北京时间 19:59:09 部署 https://jm.zedy.cc（镜像 6f42273fa211）。断网生产副本与正式切换均验证数据库 v1→v2 补列、17/17 账单日初始化及原有数据不变；切换后 17/17 节点恢复上报，公网 HTTPS/WSS 与新行为实测通过。本次及 11-03 的备份、测试数据和回滚镜像已按要求删除，记录见 TEST_REPORT.md。

2026-11-14 按用户决定修复上述两个 Issue（#1 改用账期累计、窗口保持报告间隔；#2 配置错误停止重试并保留原因），提交 `9c1cb7d` 推送 codex 并于北京时间 20:31:39 部署（镜像 21d0d9fc73d8），两个 Issue 已关闭；验收与发布记录见 TEST_REPORT.md。

## 第四轮比较（2026-12-01）

从第三轮看过的 `1be24f0eabdcc2d06c215c45258382b02e438b49` 比到 `a1c78a5fb77c83e4a151f73167e959de1985d0f5`，共 4 个新提交。`origin/main` 与原作者 `main` 一致，codex 实施前基准为 `adb623bc00c75b3b794d604e712ec661db677a99`。沿用逐项适配内置前端、主控和原生 Agent 现有契约的原则。

| 上游改动 | 用户确认范围 |
| --- | --- |
| `a1c78a5` 节点编辑直达 | 吸收。只在后台安全入口处理链接，配置和节点列表均加载成功后打开既有编辑弹窗。消费 `edit`，保留 `apiIndex` 等参数。首次读取失败时可在后台刷新后重试。 |
| `1e4931f` 圆环卡片流量顺序 | 吸收。圆环卡片的实时速率和累计流量都与条形卡片保持一致，先接收、后发送。 |
| `0b387f7` Passkey | 用户确认不吸收。继续使用现有密码、TOTP 和恢复码。 |
| `1e4931f` 配色预设、延迟线路数量和同机命名 Probe 实例 | 暂缓。继续使用现有三网详情和安装流程。 |
| `ec0019a` 第三方 App README 链接和 Mikus 加载标题 | 沿用已有范围，不引入。 |

[本轮上游差异](https://github.com/EnjuYeung/CF-Server-Monitor/compare/1be24f0...a1c78a5)。验证见 `TEST_REPORT.md` 的第四轮记录。
