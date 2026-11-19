/**
 * dsh-host-credential.mjs —— **模板**（不是运行时件 · 本文件不会被任何代码探测）
 * ============================================================================
 *
 * 为什么有这个文件
 * ----------------
 * `/api` 通道自带 cookie 鉴权门（0.1.5 起）：没有合法 cookie 一律 401。CLI 要读宿主，
 * 就得自己签一枚 cookie，而签名密钥只存在于宿主自己的凭据文件里。工具包**不发布**
 * 任何凭据解析件 —— 那是宿主专有的东西 —— 于是公开包里 `dsh-rpc-client.mjs` 的第三条
 * 密钥来源（可选依赖 `./dsh-host-credential.mjs`）在干净环境里永远不存在，真实主机上
 * 全部 CLI 打 RPC 一律 401。
 *
 * 本模板就是那条缺口的**填法**：拷到同目录、改名、按你机器的实际格式对齐，CLI 立刻能用。
 *
 * 怎么用（三步）
 * --------------
 *   1. 把本文件烤成 `dsh-host-credential.mjs`（去掉 `.example`），放在 `dsh-rpc-client.mjs`
 *      的**同一个目录**里（即 `src/lib/`，或安装后包内的同位置）。
 *   2. **先验接口再抄**：在你的机器上先跑一遍你自己的读法，确认它真的能拿到密钥 ——
 *      ```js
 *      import { readSigningSecret } from './dsh-host-credential.mjs'
 *      console.log(readSigningSecret() === undefined ? '无凭据' : '拿到了')   // 只打这一句
 *      ```
 *      打"拿到了"而不是打密钥本身（见下面红线 ①）。
 *   3. 跑一条只读 CLI 验通（例如 `dsh-context-check --all`）。仍然 401 ⇒ 看 README
 *      「在真实主机上怎么提供凭据」的排障段。
 *
 * 三条红线（拷走以后请原样保留）
 * ------------------------------
 *   ① **不打印密钥**。不要 `console.log(secret)`，不要在错误信息里带它，不要把它拼进
 *      任何一行日志。要报就报「有 / 没有」「长度对不对」。
 *   ② **不落盘**。本函数只读不写；不要为了"省点开销"把密钥缓存到文件、SQLite、注册表
 *      或任何持久位置。密钥的唯一边源就是宿主的凭据文件。
 *   ③ **不进日志**。异常信息、崩溃报告、遥测、`--verbose` 输出都不许带密钥或它的前缀。
 *
 * 优先级
 * ------
 *   **优先本机凭据件（就是本文件），env 仅 CI / 临时用。**
 *   `DSH_RPC_COOKIE_SECRET` 是给一次性容器、临时排障、CI 夹具准备的：它在进程环境里，
 *   任何能读 `/proc/<pid>/environ`（Linux）或进程属性（Windows）的东西都拿得到，也容易
 *   被误打进 shell 历史和 CI 日志。长期运行的机器请走本文件。
 *
 * 本发行版的实测键路径（2026-11 在 DSH 0.1.5 主线实测；你的宿主版本可能不同，所以
 * 第 2 步要求"先验接口再抄"）：
 *
 *     <DSH_HOME>/.credentials.yaml
 *       records:
 *         client-connection/browser-session:      ← 记录键里有斜杠，YAML 键名整体一串
 *           kind: grant
 *           payload:
 *             version: 1
 *             secret: <base64，32 字节>
 *
 * 实现约束（公开件同款）
 * ----------------------
 *   · 零第三方依赖（不引 YAML 解析器：只做缩进级键名扫描，够用且不会因为引号风格崩）。
 *   · 读不到 / 格式不对一律返回 `undefined`（= **无凭据**语义，与"凭据文件不存在"一致），
 *     绝不抛、绝不让上层走另一条路。
 *   · home 解析复用 `./dsh-home.mjs`（`DSH_HOME` → `BUTLER_DSH_HOME` → `~/.dsh`）。
 */

import fs from 'node:fs';
import path from 'node:path';
import { resolveDshHome } from './dsh-home.mjs';

/** 凭据文件相对 DSH home 的位置。 */
const CREDENTIALS_FILE = '.credentials.yaml';

/** 记录键（YAML 里 `records:` 下的那一级键名）。 */
const RECORD_KEY = 'client-connection/browser-session';

/**
 * 读取宿主签名密钥。
 *
 * @param {{home?: string, credentialsFile?: string}} [opts]
 *        `home` 覆盖 DSH home（隔离实例 / 夹具用）；`credentialsFile` 直接给文件路径。
 * @returns {string | undefined} base64 编码的 32 字节密钥；读不到或格式不对 ⇒ `undefined`。
 */
export function readSigningSecret(opts = {}) {
  let text;
  try {
    const file = opts.credentialsFile ?? path.join(resolveDshHome(opts.home), CREDENTIALS_FILE);
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return undefined; // 文件不存在 / 没权限 ⇒ 无凭据（不抛、不改别的行为）
  }

  const raw = lookupKeyPath(text, ['records', RECORD_KEY, 'payload', 'secret']);
  if (raw === undefined) return undefined;

  const value = unquote(raw);
  if (value === undefined || value === '') return undefined;
  // 只认「32 字节的 base64」：半截凭据（尾逗号、截断、占位符）在这里就被挡掉，
  // 而不是签出一枚必被拒的 cookie 之后才在上游报 401。
  return decodesTo32Bytes(value) ? value : undefined;
}

/**
 * 按缩进栈扫一遍 YAML，取出给定键路径上的**标量原文**（不做类型转换）。
 *
 * 为什么不用 YAML 解析器：这只需要"某个固定路径上的一个字符串"，而引 YAML 依赖会让
 * 一个零依赖的工具包多出一条运行期依赖树。缩进扫描对 `key: value` 这种形态足够稳，
 * 遇到它不认识的写法就返回 `undefined`（= 无凭据），符合本文件的失败语义。
 *
 * @param {string} text - 文件全文。
 * @param {string[]} keyPath - 期望的键路径（逐级）。
 * @returns {string | undefined} 该路径行的值原文（已剥掉行尾注释以外的空白）。
 */
function lookupKeyPath(text, keyPath) {
  /** @type {{indent: number, key: string}[]} */
  const stack = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/u, '');
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue;
    const m = /^([ ]*)([A-Za-z0-9_./-]+):(?:[ ]+(.*))?$/u.exec(line);
    if (m === null) continue;
    const indent = m[1].length;
    const key = m[2];
    while (stack.length > 0 && /** @type {{indent:number}} */ (stack[stack.length - 1]).indent >= indent) stack.pop();
    stack.push({ indent, key });
    if (stack.length !== keyPath.length) continue;
    if (stack.every((entry, index) => entry.key === keyPath[index])) return m[3] ?? '';
  }
  return undefined;
}

/**
 * 去掉标量两侧的引号与行尾逗号。
 *
 * 那两个都是实测踩过的：YAML 写出侧会把 `secret: "..."` 加引号，而某些导出工具会在
 * 每个标量后面留一个逗号 —— 直接拿去签名，长度差一位，401 报得毫无线索。
 *
 * @param {string} raw - 标量原文。
 * @returns {string | undefined} 干净值。
 */
function unquote(raw) {
  let v = raw.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  v = v.replace(/,\s*$/u, '').trim();
  return v;
}

/**
 * 是否是一个恰好解出 32 字节的标准 base64 串（不做任何打印）。
 * @param {string} value - 候选密钥。
 * @returns {boolean} 是否可用。
 */
function decodesTo32Bytes(value) {
  try {
    const normalized = value.replaceAll('-', '+').replaceAll('_', '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    return Buffer.from(padded, 'base64').length === 32;
  } catch {
    return false;
  }
}

export default { readSigningSecret };
