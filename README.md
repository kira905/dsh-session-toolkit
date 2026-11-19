# dsh-session-toolkit

[English](README.en.md) · 中文（默认）

> ### 这是什么
> **长会话的交接工具组**：把「聊到一半」的事实采集成一份可交接的档，让下一个会话接着干。
>
> ### 它解决什么
> 上下文是有上限的。会话越长，模型越容易忘掉早期细节，最后要么崩、要么答得越来越飘。这里不做「压缩摘要」，而是**采集事实**：目标、判据、进度、剩余清单、口径来源逐字保留，只更新该更新的两格 —— **宁可长，不许缺靶**。
>
> ### 一条命令跑起来
> ```powershell
> npm i -g @kira905/dsh-session-toolkit
> dsh-context-check          # 看当前会话上下文用了多少（与输入框旁那个圆环同源）
> dsh-session-tail <id>      # 取会话尾部，交给下一个会话读
> ```
>
> ### 先看它长什么样（真实输出）
> ```text
> 用法
>   dsh-context-check [--session <id>] [--threshold 300000] [--json] [--all]
>
> 看会话上下文用了多少（与输入框旁那个圆环同源），接近阈值就该把自己接手的工作移交到新会话。
> ```
>
> 装法与三条只读自检见下方「装完自检」。

> ### 它不附带什么（先看清楚，省得装完失望）
>
> 这套开源出来的是**能用的工具 + 装完自检 + 设计文档**。有两块**不在开源范围里**：
>
> 1. **「自己盯着活干」的那套引擎**：定时调度、队列盯守、管家日报、自主决定要不要动手 —— 这几件还没整理出来放（整理完会陆续放）。它的**设计本身是公开的**，写在 [`ops-handoff-design`](https://github.com/kira905/ops-handoff-design) 仓里，想自己实现的人照着做得到。
> 2. **「出事喊到人」的通道**：企业微信、语音播报这类 —— **不随开源发布**。
>
> 所以：装完你拿到的是一套**能用的工具**，不是一个会自己上班的管家。

---

> **本仓是命令行工具，不挂宿主界面，不需要 `dsh.bundle`（插件 `package.json` 里那行「让 DSH 启动时自动挂上我」的声明）、不需要写 `cordis.patch.yml`（DSH 读的插件挂载清单）。** 装它 = `npm i -g @kira905/dsh-session-toolkit`（或 `npx -p @kira905/dsh-session-toolkit dsh-context-check`）。装进 `profile`（放插件的那个格子：`~/.dsh/profiles/<名字>`）也对，但那条 `declares no dsh.bundle` 警告是**正常现象**，不是故障。

## 装完自检（三条只读验法）

`<profile>` 换成你实际用的 profile（放插件的那个格子，默认 `web`），`<数据根>` 换成你的 DSH 数据根（默认 `~/.dsh`）。

```powershell
# ① 组合树里有没有它（只读、约 0.6 秒、不启服务）
dsh --profile <profile> --dump-config | Select-String "dsh-session-toolkit"
# 期望：bundle 层出现一行 "# == <登记名>"、insert 层出现 "- id: <entry>"（问的都是「它挂上没」）；
#       本仓包名 @kira905/dsh-session-toolkit —— 带 scope 装的写带 scope 名、老工装 / 手写的可能是裸名，两种都搜一遍
#       ⚠️ 若该包会 insert 一行，还要数一遍"同一个 id 出现了几次"，必须 == 1

# ② 组合列表里有没有它（只读）
Get-Content <数据根>/profiles/<profile>/package.json | Select-String "@kira905/dsh-session-toolkit"
# 期望：dependencies 与 dsh.profile.bundles 两处都有（CLI 类只需要 dependencies；bundles 里也可能写裸名 dsh-session-toolkit）

# ③ 命令在不在 —— 【只查存在，不执行】
Test-Path <数据根>/profiles/<profile>/node_modules/.bin/dsh-context-check.CMD   # 装进 profile 的
Test-Path "$env:APPDATA\npm\dsh-context-check.CMD"                           # npm i -g 装的
# 期望：True。两条路径按你实际用的装法挑一条
```

> 探针只做存在性检查（只看命令文件在不在，不执行任何命令）。
> 要不要用 `--help` 验，见本仓当前说明与该命令的参数表。

---

把「**长会话怎么安全地交给下一个会话 / 下一台机器**」这条链上**只读、可复跑**的工具抽出来，
通用化后独立成仓。

> **这不是插件**，也不是一个应用：它是一组 **Node.js 脚本**（零第三方依赖）——
> **六个顶层件（五个带 CLI）+ 七个共享 lib**（共 13 件），全部按 **DSH 的目录约定**读写数据，
> 可单独跑、可被别的脚本 import。

---

## 设计依据

本仓是「**ops-handoff-design**（方法论文档仓）」所述体系的一个实现，设计依据：

- **它为什么存在、边界在哪** → 《长会话的自动交接与接力》**§3.2**（交接档的七段结构与"结构契约"）·
  **§3.3**（档内容禁止清单）· **§5**（接力动作链与顺序铁律）· **§8.4**（三项预算各管一段，不许互相顶替）
- **多机之间怎么过河** → 《多机交接与云中继》**§4.2**（落地层：5 个动作）
- **会话生命周期的自治边界** → 《自治式运维管家》**§2**（会话生命周期覆盖矩阵）·
  《体系全景与家规》**§3.8**（会话生命周期的自治）

文档仓地址：[Gitee](https://gitee.com/kira905/ops-handoff-design) ·
[GitHub](https://github.com/kira905/ops-handoff-design)；组件索引表在文档仓的《发布说明》**§4.5**，本仓对应其中一行。

---

## 一、十三件是什么

（v0.1.1 起补发：`context-check` / `session-axis-set` / `archive-inactive-sessions` 三个入口
及其依赖的四个共享 lib。补发件的来源见 [CHANGELOG](./CHANGELOG.md) 的 `v0.1.1` 一节。）

| 件 | 角色 | 读 / 写 |
|---|---|---|
| `src/relay-facts.mjs` | **交接「事实采集器」**：把"这一棒干了什么、还剩什么"变成机器可核的素材——看板账本里的卡与执行记录、变更流水尾部、本会话写过的文件、近 7 天的交接档目录扫描；另含"降级事实档"渲染（模型不可用时的兜底档） | **纯只读**（除渲染函数返回字符串外不落盘） |
| `src/session-tail-for-llm.mjs` | **「会话取尾」**：多帧 zstd 解帧，把会话尾部若干 turn 渲染成**给模型读**的视图（不截 200 字符、带事件类型与 turn 边界），并带**硬预算闸**（I/O ≤2 MB / 解帧 ≤3 s） | **纯只读**（只读会话日志）；带 CLI |
| `src/dsh-sessions-land.mjs` | **「会话落地器」编排件**：把"另一个实例/另一台机器的会话"落到本机。它自己做**前置校验与判定**（工作副本是不是密文、输出有没有被降级成警告、pull 是不是 non-ff、"上次成功且仓 HEAD 未变则跳过"），真正的拉取/合并交给 `--ps` 指定的脚本 | 只读判定 + **记账**（状态文件，原子写）；带 CLI |
| `src/lib/dsh-home.mjs` | **实例 home / 工作区根 / 报告目录的唯一解析点**（显式参数 + 环境变量可注入） | 只读环境 |
| `src/lib/session-file-name.mjs` | 会话日志**文件名判据的真源**（认全世代：旧名 + `session.vN` 名；读写两侧口径不同，写死） | 无 I/O |
| `src/lib/sessions-land-skip.mjs` | 「跳过落地」判据——**纯函数**（给定输入必然同结果）+ 状态文件原子读写 | 读/写一个状态文件 |
| `src/context-check.mjs` | **上下文用量自查**：通过宿主 RPC 读会话投影（`contextPressure`），报当前 / 全部会话的占用与阈值余量；接近阈值就是"该移交了"的信号 | **纯只读**（只发 RPC）；带 CLI |
| `src/session-axis-set.mjs` | **接力轴标注**：给会话标题打 / 换 `【续】`、`【已交接】`（调 `session.rename`，与接力链同一路径）；含 `--self-test`（纯函数 + 假服务，零生产写入） | 只调 RPC，不碰文件；带 CLI |
| `src/archive-inactive-sessions.mjs` | **非活跃会话归档**：把超时、无未闭合 turn 的会话目录**整目录搬进** `<DSH_HOME>/_archived-sessions/`（**从不删除**，带 manifest）；逐世代校验字节一致后才删源；可选 `--synced-only` 只归档"已同步到副本仓"的 | 移动目录 + 写 manifest + 写元数据库；带 CLI |
| `src/lib/dsh-rpc-client.mjs` | **宿主 HTTP RPC 客户端**（可发布件）：端点表 + 新旧双栈回落 + wire 自适应；cookie 来源 = 显式参数 / 环境变量 / 可选宿主凭据件（公开环境不存在 ⇒ 无凭据） | 只发 HTTP，不读文件、不碰家目录 |
| `src/lib/archive-meta-store.mjs` | **归档元数据库**（加速缓存，非权威源）：原子写 + 跨进程锁 + 损坏 fail-closed + `.bak` 轮转；三态语义（真实轮数 / 零轮 / 未知） | 读写一个 JSON 库（`<归档根>/archive-meta.json`） |
| `src/lib/projcache-read.mjs` | **session_projcache 读写口径统一入口**：分片优先、旧单文件兜底；键两种命名形态都认；读侧绝不创建目录 | 只读为主（另有同址原子写入口） |
| `src/lib/zstd-frames.mjs` | **zstd 多帧拆帧**（严格帧结构解析）：取完整帧边界，遇撕裂帧返回 `tornStart` 而不猜 | 无 I/O（纯函数） |

> 补发的四个 lib（`dsh-rpc-client` + 归档三件）是三个入口的**依赖闭包**，单独 import 也可用；
> `dsh-rpc-client` 与宿主专有的凭据解析件是**分开**的 —— 公开件不写死任何凭据路径，
> 宿主上"有就用、没有就当无凭据"。

**为什么"落地动作"不在仓里**：那个动作是"把 git 仓里的会话目录合并进本机目录"，
必须贴近你**自己的**同步脚本（加密仓解锁、合并策略、路径习惯都与你有关）。
所以本仓只带上**判定与记账**——也就是最容易被写错、最值得复用的那一半。

---

## 同源说明

本仓**部分文件与一套内部生产实现同源**（同一份工程长期演进下来的两处落点）。

- **同源程度**：按**行级同源度**口径统计（同名可比件里，仓内文件的非空行有多少能在参照件中找到，多重集扣减），本仓「≥50% 行同占比」= **100%**。
- **这意味着**：本仓是那套实现的**提炼导出** —— **既不是逐字副本，也不是完全重写的独立实现**。拿单个文件当"独立参考实现"读之前，请先跑下面的判据。
- **怎么复跑**：同源度扫描器见 `dsh-quality-toolkit` 的 `dsh-sim-scan.mjs`（`--repo <本仓> --prod-root <参照根>`）；分档阈值与口径写在它的 `config/sim-scan.json` 里，不藏在代码里。
- **许可**：本仓许可见仓根 `LICENSE`（有子树例外时以子树 `LICENSE` 为准）。

## 二、运行环境 / 宿主兼容

| 项 | 说明 |
|---|---|
| 运行时 | **Node.js ≥ 20**（`engines.node`） |
| 依赖 | **零第三方依赖**：只用 `node:fs` / `node:path` / `node:os` / `node:zlib` / `node:child_process` / `node:url` |
| 宿主 peer 声明 | **不声明**（见下"为什么不设 peer"） |
| 宿主实测版本 | **`0.2.0-rc.2`** —— v0.1.0 的六件在这一个宿主版本上做过实跑冒烟；v0.1.1 补发的入口只做**隔离夹具冒烟**（未连宿主实跑），其它版本**未实测、不作承诺** |

**为什么不设宿主 peer 依赖**：peer 声明表达的是"我的代码要被这个版本的宿主**加载**"，
适用于插件（插件由宿主装配、import 宿主的包）。本仓所有件都**不通过宿主装配链加载**、
也**不 import 宿主的任何包**——它们是独立进程，只按**目录约定与文件格式**读写数据。
真正的"兼容区间"因此落在**目录约定**上（见下表），落成 peer 反而会传递一个错误的信号：
"版本对不上就不能用"，而实际判据是"目录约定与文件格式对不对得上"。

### 这些件依赖的接口面（= 实际的兼容边界）

| 用途 | 约定 |
|---|---|
| 实例家目录 | 环境变量 `DSH_HOME`；未设时回落 `~/.dsh`。旧私有名 `BUTLER_DSH_HOME` 作为**一次性兼容读**保留 |
| 活跃会话 | `<DSH_HOME>/sessions/…`，日志文件名 `session.vN.jsonl.zstd`（**认全世代**，不按精确文件名比较） |
| 归档会话 | `<DSH_HOME>/_archived-sessions/…` |
| 归档元数据库 | `<归档根>/archive-meta.json`（**加速缓存**；`.bak` 落 `<DSH_HOME>/backups/archive-meta/`，可用 `ARCHIVE_META_BACKUP_DIR` 改道） |
| 投影缓存 | `<DSH_HOME>/storages/session_projcache/sessions/<key>.json`（分片）∪ `<DSH_HOME>/storages/session_projcache.json`（旧单文件） |
| 看板账本 | `<DSH_HOME>/task-board/ledger-v2.json`（形状：`tasks[]` 优先、`cards[]` 兼容） |
| 工作区树 | 环境变量 `DSH_WORKSPACE`（或由被重定向的 home 推导）；用到 `<工作区>/docs` 与 `<工作区>/docs/变更流水` |
| 宿主 RPC | `POST http://<host>:<port>/api/<ns>/<method>`（0.1.5+ 路径段形态）；cookie 鉴权；旧点号形态自动回落 |

---

## 三、安装

包已发布到 npm：**`@kira905/dsh-session-toolkit`**（零依赖）。两种方式：

```bash
# 方式 A（推荐）：npm —— 装完可直接用命令行入口
#   dsh-session-tail / dsh-sessions-land / dsh-context-check / dsh-session-axis-set / dsh-archive-inactive
npm install -g @kira905/dsh-session-toolkit
# 当库用则本地装：npm install @kira905/dsh-session-toolkit
#   然后 import '@kira905/dsh-session-toolkit/context-check' 等子路径

# 方式 B：git 克隆（要读源码 / 离线）
git clone https://gitee.com/kira905/dsh-session-toolkit.git
# 或 https://github.com/kira905/dsh-session-toolkit.git
cd dsh-session-toolkit
node --check src/relay-facts.mjs        # 逐件语法自检；也可以跑 npm run check
```

---

## 四、用法（逐件）

### 4.1 `session-tail-for-llm.mjs` —— 取会话尾给模型看

```bash
node src/session-tail-for-llm.mjs <会话id> [--turns N] [--max-bytes N] [--budget-ms N] [--home <DSH 家目录>] [--json]
```

- `--turns`（默认 4）取尾部几个 turn；`--max-bytes`（默认 2 MB）与 `--budget-ms`（默认 3000）
  是**硬预算**——超限时结果里 `budgetTruncated=true` 并写明是哪一类超限，**不会**静默截断成半份。
- `--home` 指定实例家目录（等价于设 `DSH_HOME`）。
- 退出码：`0` 取到；`1` 没取到（原因写在 `reason`）；`2` 用法错误。

作为库用：`readSessionTail({ sessionId, maxTurns, maxBytes, budgetMs, home })` ·
`findSessionFile(sessionId, { home, roots })` · `isMainEntry(argv1)`。

### 4.2 `dsh-sessions-land.mjs` —— 会话落地（编排）

```bash
node src/dsh-sessions-land.mjs [--json] [--dry-run] [--verbose] [--no-skip]
  --repo <会话仓目录> --ps <你的拉取脚本.ps1>
  [--sessions-dir <dir>] [--archive-dir <dir>] [--timeout-ms <n>]
  [--state-file <path>] [--max-age-ms <n>]
```

- **`--repo` 与 `--ps` 必须给**（也可走环境变量 `DSH_SESSIONS_REPO` / `DSH_SESSIONS_LAND_PS`）。
  本仓**不内置任何本机路径**——缺参数时以 **rc=2** 中止，不会去猜一个目录。
- `--dry-run`：只做判定与预览，不调用拉取脚本。
- `--no-skip`：禁用"上次成功且仓 HEAD 未变则跳过"（想强制跑一次时用）。
- `--state-file`：注入状态文件路径（测试隔离用）。

**退出码**（只作诊断；调用方请以 `--json` 输出的 `reason` 为准）：
`0` 正常 · `4` 仓工作副本未解锁（检测到密文，**拒绝**落地）· `5` 输出被降级 ·
`6` 输出无法解析 · `7` non-ff pull · `8` 脚本缺失 / 启动失败 / 超时 · `9` 仓忙 ·
`2` 用法错误（含未配置 `--repo` / `--ps`）。

作为库用：`run(argv)` · `land(opts)` · `parseCounts(stdout)` · `findDegradedMarker(stdout)` · `DEFAULTS`。

### 4.3 `relay-facts.mjs` —— 交接事实采集（库，无 CLI）

```js
import { collectFacts, renderFactsForPrompt, renderFactSheet, factSheetPath } from './src/relay-facts.mjs'

const facts = collectFacts({
  sourceSessionId: '<会话id>',
  home: '<DSH 家目录>',        // 或设环境变量 DSH_HOME
  docsDir: '<工作区>/docs',    // 不给则取 $DSH_WORKSPACE/docs
  changelogDir: '<工作区>/docs/变更流水',
  now: Date.now(),
})
console.log(renderFactsForPrompt(facts))
```

主要导出：`collectFacts` · `renderFactsForPrompt` · `renderFactSections(facts, opts)` ·
`renderFactSheet(facts, opts)` · `factSheetPath(mainline, opts)` · `readBoardCards` · `readChangelogTail` ·
`scanHandoffDocs` · `extractTouchedFiles` · `buildCardExecutorIndex` · `collectInFlightCards` · `findCardForSession`。

**全部路径经 `opts.*` 注入** ⇒ 单测可完全隔离、不碰生产路径。

### 4.4 `lib/dsh-home.mjs` —— 路径解析的唯一权威

```js
import { resolveDshHome, resolveDshWorkspace, resolveReportDir, resolveChangelogDir } from './src/lib/dsh-home.mjs'

resolveDshHome()                 // 显式参数 > $DSH_HOME > (旧名) > ~/.dsh
resolveDshWorkspace()            // 显式参数 > $DSH_WORKSPACE > 由被重定向的 home 推导
                                 // 都没有 => 抛错（本仓不内置任何机器专有默认值）
```

> ⚠️ 私有原版这里有一个写死的本机工作区常量 `DEFAULT_DSH_WORKSPACE`，本仓**已移除**
> （见 CHANGELOG「相对私有原版的改动」）。取不到时**明确报错**，绝不静默落到磁盘某处。

### 4.5 `lib/session-file-name.mjs` —— 会话日志文件名判据

```js
import { isSessionFileName, sessionFileGeneration, rankSessionFilesInDir, SESSION_FILE_NAME_CURRENT } from './src/lib/session-file-name.mjs'
```

三条口径写死：① 读取侧一律用判据函数，**禁精确字符串比较**；② 需要"代际"时从文件名提取，
**禁硬编码**；③ 写入侧用 `SESSION_FILE_NAME_CURRENT`。
需要读内容的场景**必须走候选链**（`rankSessionFilesInDir` / `collectSessionFilesByDir` 的 `.files`）。

### 4.6 `lib/sessions-land-skip.mjs` —— 跳过落地判据

```js
import { resolveSkipStatePath, readSkipState, writeSkipState, makeSkipState, shouldSkipLanding } from './src/lib/sessions-land-skip.mjs'

const state = readSkipState(resolveSkipStatePath())
shouldSkipLanding({ state, repoHead, localCount, now, maxAgeMs, enabled })
```

判据**fail-safe**：任何一项判不出来（状态缺失/损坏/时钟倒退/本机数未知）⇒ **不跳过**。

### 4.7 `context-check.mjs` —— 上下文用量自查

```bash
node src/context-check.mjs                     # 查当前会话（读 DSH_SESSION_ID）
node src/context-check.mjs --threshold 300000  # 自定义阈值（默认 300000）
node src/context-check.mjs --json              # 机器可读
node src/context-check.mjs --session <id>      # 查指定会话
node src/context-check.mjs --all               # 列出全部会话（按用量降序）
```

- 数据源 = 宿主 `session.list` 投影里的 `contextPressure`（与 GUI 输入框旁的圆环同源）。
- 退出码：`0` 正常未超阈值 · `7` **已超阈值**（该移交了）· `2` 查不到会话 / 服务不可用。
- 端点由 `DSH_WEB_URL` 指定（默认 `http://127.0.0.1:3080`）。

### 4.8 `session-axis-set.mjs` —— 接力轴标注

```bash
node src/session-axis-set.mjs --session <sid> --axis 续 --base "<主线名>"          # 默认 dry-run
node src/session-axis-set.mjs --session <sid> --axis 续 --base "<主线名>" --apply  # 真写
node src/session-axis-set.mjs --self-test                                          # 自检（假服务，零生产写入）
```

- 只调 `session.rename`（与接力链同一条路）；**不碰文件、不写台账、不建会话**。
- `--base` 省略时从当前标题剥掉已知轴前缀取基名；剥不出 ⇒ **拒绝写入**。
- 退出码：`0` 成功 / 幂等跳过 · `1` 调用失败 · `2` 用法错误 · `3` 会话不在列表里（拒绝写入）。

### 4.9 `archive-inactive-sessions.mjs` —— 非活跃会话归档

```bash
node src/archive-inactive-sessions.mjs --dry-run                # 预览，不移动
node src/archive-inactive-sessions.mjs                          # 真搬（>48h 未活跃 + 尾部无未闭合 turn）
node src/archive-inactive-sessions.mjs --min-size-mb 1          # 只归档 ≥1MB 的
node src/archive-inactive-sessions.mjs --include-empty          # 连空壳会话一起归档
node src/archive-inactive-sessions.mjs --sess-root=<dir>        # 换扫描根（测试用）
node src/archive-inactive-sessions.mjs --synced-only --synced-repo=<dir>  # 只归档已同步到副本仓的
```

- **从不删除**：整会话目录（含全部世代文件）复制、**逐文件 sha256 校验**、然后才删源；写 `manifest.json` 供恢复。
- 默认跳过「空壳」会话（整份日志无任何 user/assistant 消息）。
- `--synced-only`：**必须**给 `--synced-repo`（本仓不内置任何机器特定默认路径；缺参 ⇒ **fail-closed，一个都不归档**，rc=3）。
- 退出码：`0` 正常 / dry-run · `3` fail-closed（取不到 running 会话列表或缺 `--synced-repo`）。

### 4.10 `lib/dsh-rpc-client.mjs` —— 宿主 RPC 客户端（库）

```js
import { hostRpc, hostRpcValue, hostCookie, detectStack } from './src/lib/dsh-rpc-client.mjs'

const { status, body } = await hostRpc('http://127.0.0.1:3080', 'session.list', {})
```

- 兼容 0.1.4（点号端点）与 0.1.5+（路径段 + `args` 包装）双栈；wire 参数名自适应学习。
- cookie 三个来源：① `hostCookie(base, { cookieSecret })` 显式 ② `DSH_RPC_COOKIE_SECRET` ③ **可选**宿主凭据件（公开环境不存在 ⇒ 无凭据）。**本件不读文件、不碰家目录。**
- 导出面：`hostRpc` / `hostRpcJson` / `hostRpcValue` / `hostCookie` / `clearCookieCache` / `detectStack` / `explainRpcFailure` / `hasHostCredential` / `ENDPOINT_TABLE` / `REMOVED_ENDPOINTS`。
- 失败不再只给状态码：`hostRpcValue` 与三个 CLI 在 401 时走 `explainRpcFailure()`，把「缺的是哪条来源」「怎么补」和上游原始错误一起打出来。

### 4.10a 在真实主机上怎么提供凭据（CLI 打 RPC 报 401 时看这里）

`/api` 通道从 0.1.5 起带 cookie 鉴权门：没有合法 cookie 一律 `401`。**「浏览器能打开 GUI」不代表「CLI 能连」** —— 浏览器是用启动 token 换 cookie 的，CLI 得自己签一枚，而签名密钥只存在于宿主自己的凭据文件里。

公开包**不发布**凭据解析件（那是宿主专有的），所以干净安装后第三条密钥来源并不存在。三条来源的优先级：显式参数 > `DSH_RPC_COOKIE_SECRET` > **本机凭据件**。长期运行的机器请走第三条 —— 前两条是给 CI / 一次性容器 / 临时排障的：env 会进 shell 历史，也会被同机进程读到。

**三步**：

1. **拷模板改名**：把 `src/lib/dsh-host-credential.example.mjs` 拷成**同目录**的 `dsh-host-credential.mjs`（去掉 `.example`）。运行时只在**这个文件名**上做可选依赖探测，模板本身一行都不被读。
2. **确认「没有凭据」时不崩**：先跑
   ```js
   import { readSigningSecret } from './src/lib/dsh-host-credential.mjs'
   console.log(readSigningSecret() === undefined ? '无凭据' : '拿到了')   // 只打这一句，别打密钥
   ```
   它读 `<DSH_HOME>/.credentials.yaml` 里 `records["client-connection/browser-session"].payload.secret`。**读不到 / 格式不对一律返回 `undefined`（= 无凭据），绝不抛**。你的宿主版本键路径可能不同 —— **先在机器上验一遍再抄**，别照抄本仓的写法（模板头部写了怎么验）。
3. **跑一条只读 CLI 验通**：`dsh-context-check --all`（或 `--json`）。有输出就是通了；仍然 401 就直接读它打出来的那句话 —— 现在它会说清缺哪条来源、下一步该做什么，而不是一个裸状态码。

**三条红线（拷走请原样保留）**：**不打印密钥 · 不落盘 · 不进日志**。

⚠️ **升级注意**：`dsh-host-credential.mjs` 放在包里，`npm install` / 升级会把它覆盖掉 ⇒ 升级后重拷一次；或者把它放在包外，用 `hostCookie(base, { cookieSecret })` 显式注入。

### 4.11–4.13 归档三个共享 lib

- `lib/archive-meta-store.mjs`：`upsertMany` / `setState` / `readStore` / `recoverFromBackup` 等；**库是加速缓存、不是权威源**；损坏 ⇒ 写侧 fail-closed；`.bak` 保留 3 份。
- `lib/projcache-read.mjs`：`projcacheSessionsTable` / `lookupProjcacheRecord`（分片优先、旧单文件兜底）；**上游换代时要更新 `PROJCACHE_SHARD_KNOWN_VERSIONS`**。
- `lib/zstd-frames.mjs`：`scanZstdFrames(buffer)` → `{ frames, tornStart }`；撕裂帧一律丢弃，**不猜长度**。

---

## 五、环境变量一览

| 变量 | 作用 | 缺省 |
|---|---|---|
| `DSH_HOME` | 实例家目录 | `~/.dsh` |
| `BUTLER_DSH_HOME` | 旧私有名，**兼容读**（仅当 `DSH_HOME` 未设时生效） | — |
| `DSH_WORKSPACE` | 工作区根（放 `docs/` 的那棵树） | 由被重定向的 home 推导；否则**报错** |
| `DSH_SESSIONS_REPO` | 会话仓目录（落地器） | 无，必须给 |
| `DSH_SESSIONS_LAND_PS` | 落地脚本路径（落地器） | 无，必须给 |
| `DSH_SESSIONS_DIR` / `DSH_ARCHIVE_DIR` | 活跃 / 归档会话目录 | `<DSH_HOME>/sessions`、`<DSH_HOME>/_archived-sessions` |
| `DSH_SESSIONS_LAND_STATE` | 跳过判据的状态文件路径 | `<DSH_HOME>/sessions-land.json` |
| `DSH_WEB_URL` | 宿主 web 端点（`context-check`） | `http://127.0.0.1:3080` |
| `DSH_BASE_URL` | 宿主 web 端点（`session-axis-set`） | `http://localhost:3080` |
| `DSH_HOST_API_URL` | 宿主 web 端点（`archive-inactive` 取 running 会话） | `http://localhost:3080` |
| `DSH_RPC_COOKIE_SECRET` | 宿主 RPC 的 cookie 签名密钥（base64 · 32 字节）；不给则尝试宿主凭据件，都没有 ⇒ 无凭据 | — |
| `ARCHIVE_META_BACKUP_DIR` | 归档元数据库 `.bak` 的落点（测试 / 隔离用） | `<DSH_HOME>/backups/archive-meta` |

Windows（cmd）示例：`set DSH_HOME=%USERPROFILE%\.dsh` · `set DSH_WORKSPACE=<工作区根>`；
POSIX（bash）示例：`export DSH_HOME=~/.dsh` · `export DSH_WORKSPACE=~/dsh`。
（PowerShell 把环境变量读作 `env:` 驱动器下的项，赋值语法见官方文档。）

---

## 六、许可

**AGPL-3.0-only + 商业授权（双许可）** —— 全文见 [LICENSE](./LICENSE)。

个人、学习、开源项目可自由使用与修改；若要在**闭源**或**商业**场景中使用，
可另行取得**商业授权**（本仓暂无公开联系邮箱，**请通过本仓 Issue 联系**）。

> ⚠️ **术语澄清**：**AGPL-3.0 本身并不禁止商用**——它只要求衍生作品同样开源。
> "要么按 AGPL 开源、要么取得商业授权"这个组合才是"双许可"的含义。

---

## 七、仓库布局

```
dsh-session-toolkit/
├─ src/
│  ├─ relay-facts.mjs            交接事实采集器（库）
│  ├─ session-tail-for-llm.mjs   会话取尾（库 + CLI）
│  ├─ dsh-sessions-land.mjs      会话落地编排（库 + CLI）
│  ├─ context-check.mjs          上下文用量自查（CLI）
│  ├─ session-axis-set.mjs       接力轴标注（CLI）
│  ├─ archive-inactive-sessions.mjs  非活跃会话归档（CLI）
│  └─ lib/
│     ├─ dsh-home.mjs            home / 工作区解析唯一权威
│     ├─ session-file-name.mjs   会话日志文件名判据真源
│     ├─ sessions-land-skip.mjs  跳过落地判据 + 状态文件
│     ├─ dsh-rpc-client.mjs      宿主 RPC 客户端（可发布件）
│     ├─ dsh-host-credential.example.mjs  本机凭据件**模板**（不参与运行时探测）
│     ├─ archive-meta-store.mjs  归档元数据库（缓存 + 锁 + 原子写）
│     ├─ projcache-read.mjs      projcache 读写口径统一入口
│     └─ zstd-frames.mjs         zstd 多帧拆帧（严格结构解析）
├─ CHANGELOG.md
├─ LICENSE            AGPL-3.0 全文 + 商业授权段
├─ README.md / README.en.md
└─ package.json
```

---

## 八、已知限度（如实说）

- `dsh-sessions-land.mjs` **不含**拉取/合并脚本本体（见 §一 末段），需要你自己提供 `--ps`。
- 这三件工具面向的是**已有的 DSH 目录结构**；它们不是通用意义上的"会话文件处理库"。
- 解帧只覆盖 DSH 会话日志的**多帧 zstd** 形态；换一种容器格式需要改 `session-tail-for-llm.mjs`。
- 本版在**一个宿主版本**（见 §二）上实跑冒烟；跨版本矩阵未做。
- `archive-inactive-sessions.mjs --synced-only` **必须**显式给 `--synced-repo`：本仓不内置任何机器特定路径，
  缺参即 fail-closed（一个都不归档）。
- `lib/dsh-rpc-client.mjs` 在公开环境**没有内置凭据**：需要宿主 RPC 的功能（`context-check` /
  `session-axis-set` / `--synced-only` 的 running 会话查询）要靠本机凭据件（见 §4.10a）、显式 `cookieSecret`
  或 `DSH_RPC_COOKIE_SECRET` 注入。没有凭据时它们**明确报错**（并说清缺哪一条来源），
  不会静默返回空结果 —— 这条对 `--synced-only` 尤其要紧：空的 running 列表会让归档器误以为没有会话在跑。
- `lib/archive-meta-store.mjs` 是**加速缓存**，不是权威源；库损坏时写侧 fail-closed（不覆盖），
  可用 `recoverFromBackup()` 从 `.bak` 恢复。
