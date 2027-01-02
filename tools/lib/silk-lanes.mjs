// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2027-01-01 06:19 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK-LANES — việc cha / con của intake (open-backend PHASE-009 · 64, L-401): biên nhận đóng việc + bộ gộp chỉ đọc.
//   `intake close` ghi docs/silk/intake/<task>.close.json (bizcity_task_close@1): kết quả, tài sản Business / Trust, lỗi theo mã sổ (owner/repo:L-nnn), test đã chạy kèm mã thoát,
//   commit đứng lúc đóng, bản công cụ. Việc cha đóng tự ghi danh sách con trực tiếp. Mỗi việc một tệp ⇒ nhiều agent ghi song song không đè nhau.
//   `lanes` đọc biên nhận mở / đóng ở HEAD (Git, không mạng), dựng cây, tìm: con chưa đóng, cha bỏ sót con, mồ côi, lệch tổ tiên, đóng sai ref / sai bản công cụ,
//   test chưa chạy / hỏng, lỗi không có trong sổ, cùng lỗi mở hai lần, cùng sợi CREATE hai lần. Không sổ mới, không CSDL: chỉ tệp trong repo.
//   Tương thích: biên nhận mở cũ (không có khoá lane) và không có con thì không bị đòi biên nhận đóng, trừ khi gọi với require_close (phạm vi phát hành / thí điểm).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { receiptPath, START_SCHEMA } from './silk-intake-record.mjs';
import { ownRepo } from './silk-library.mjs';
import { canonicalSlug } from './repo-alias.mjs';

export const CLOSE_SCHEMA = 'bizcity_task_close@1';
export const LANES_SCHEMA = 'bizcity_lane_report@1';
export const OUTCOMES = ['DONE', 'NO-OP', 'BLOCKED'];
export const DISPOSITIONS = ['opened', 'linked', 'verified', 'closed', 'reopened'];
const DECISIONS = ['CREATE', 'EVOLVE', 'REUSE', 'NO-OP'];
const TASK_RE = /^[A-Za-z0-9][\w.-]{0,79}$/;
const FL_REF = /^([\w.-]+\/[\w.-]+):(L-\d{1,5})$/;
const ASSET_ID = /^(?:[\w.-]+\/[\w.-]+:)?[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/;
const HEX40 = /^[0-9a-f]{40}$/;
const LEDGER_FILE = 'docs/LOI-DA-GAP.md';
const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const tryGit = (repo, args) => { try { return git(repo, args); } catch { return null; } };
const lines = (s) => (s ?? '').split('\n').filter(Boolean);
export const closePath = (task, dir = 'docs/silk') => `${dir}/intake/${task}.close.json`;
const readJson = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };

/** Phân tích `--failure owner/repo:L-n=disposition[@tệp test]`. */
export function parseFailureArg(s) {
  const m = /^([^=]+)=([a-z]+)(?:@(.+))?$/.exec(String(s ?? '').trim());
  if (!m) throw new Error(`--failure "${s}": dạng owner/repo:L-<số>=opened|linked|verified|closed|reopened[@tệp test]`);
  return { ref: m[1], disposition: m[2], ...(m[3] ? { test: m[3] } : {}) };
}
/** Phân tích `--test "<lệnh>=<mã thoát>"` (mã thoát là số nguyên; không có ⇒ từ chối, không đoán). */
export function parseTestArg(s) {
  const m = /^(.+)=(-?\d+)$/.exec(String(s ?? '').trim());
  if (!m) throw new Error(`--test "${s}": dạng "<lệnh>=<mã thoát>", mã thoát là số nguyên (test chưa chạy thì không khai)`);
  return { command: m[1].trim(), exit: Number(m[2]) };
}

function closeProblems({ task, outcome, reason, assets, failures, tests }) {
  const bad = [];
  if (!TASK_RE.test(String(task))) bad.push('--task phải là mã việc (chữ, số, . _ -)');
  if (!OUTCOMES.includes(outcome)) bad.push(`--outcome phải là ${OUTCOMES.join(' | ')}`);
  if (outcome !== 'DONE' && String(reason ?? '').trim().length < 8) bad.push(`--outcome ${outcome} cần --reason ≥ 8 ký tự`);
  for (const a of assets) if (!ASSET_ID.test(String(a?.id)) || !DECISIONS.includes(a?.decision)) bad.push(`tài sản "${a?.id}=${a?.decision}" sai khuôn`);
  for (const f of failures) {
    if (!FL_REF.test(String(f?.ref))) bad.push(`lỗi "${f?.ref}": cần mã sổ đầy đủ owner/repo:L-<số>`);
    if (!DISPOSITIONS.includes(f?.disposition)) bad.push(`lỗi ${f?.ref}: trạng thái "${f?.disposition}" ngoài ${DISPOSITIONS.join(' | ')}`);
  }
  for (const t of tests) if (!t || typeof t.command !== 'string' || !t.command.trim() || !Number.isInteger(t.exit)) bad.push('test cần lệnh và mã thoát số nguyên (test chưa chạy thì không khai)');
  return bad;
}

/** Biên nhận mở ở cây làm việc (dùng khi đóng việc cha). */
function startsInTree(repo, dir) {
  const files = lines(tryGit(repo, ['ls-files', '--cached', '--others', '--exclude-standard', '--', `${dir}/intake/`])).filter((f) => f.endsWith('.json'));
  return files.map((f) => readJson(join(repo, f))).filter((j) => j?.schema_version === START_SCHEMA);
}

/**
 * Đóng một việc: ghi biên nhận (không commit). Việc phải có biên nhận mở ở cây làm việc. Cha đóng ⇒ ghi danh sách con trực tiếp đang có.
 * `platform_commit` / `profile_digest` do `bizcity tool run` điền (người dùng không khai).
 */
export function intakeClose(repo, { task, outcome, reason = '', assets = [], failures = [], tests = [], runs = [], platform_commit = 'unknown', profile_digest = 'unknown', dir = 'docs/silk', now = new Date().toISOString() } = {}) {
  const bad = closeProblems({ task, outcome, reason, assets, failures, tests });
  if (bad.length) throw new Error(bad.join('; '));
  const start = readJson(join(repo, receiptPath(task, dir)));
  if (!start || start.schema_version !== START_SCHEMA || start.task_id !== task) throw new Error(`chưa có biên nhận mở việc ${task} (${receiptPath(task, dir)}) — chạy intake start trước khi code`);
  const head = tryGit(repo, ['rev-parse', 'HEAD'])?.trim();
  if (!head) throw new Error('không đọc được HEAD — chạy trong repo app');
  const children = startsInTree(repo, dir).filter((s) => s.lane?.parent_task_id === task).map((s) => s.task_id).sort();
  const receipt = {
    schema_version: CLOSE_SCHEMA, task_id: task, parent_task_id: start.lane?.parent_task_id ?? null, outcome, ...(reason ? { reason } : {}),
    base_sha: start.base_sha, head_sha: head, closed_at: now, children, assets, failures, tests, runs,
    environment: { platform_commit, profile_digest },
  };
  const path = closePath(task, dir);
  writeFileSync(join(repo, path), JSON.stringify(receipt, null, 2) + '\n');
  return { path, receipt };
}

/** Biên nhận mở / đóng ở một ref (Git). */
function receiptsAt(repo, ref, dir) {
  const starts = new Map(), closes = new Map(), where = new Map();
  for (const f of lines(tryGit(repo, ['ls-tree', '-r', '--name-only', ref, '--', `${dir}/intake/`])).filter((p) => p.endsWith('.json'))) {
    let j = null; try { j = JSON.parse(git(repo, ['show', `${ref}:${f}`])); } catch { j = null; }
    if (j?.schema_version === START_SCHEMA && typeof j.task_id === 'string') { starts.set(j.task_id, j); where.set(f, j.task_id); }
    else if (j?.schema_version === CLOSE_SCHEMA && typeof j.task_id === 'string') { closes.set(j.task_id, j); where.set(f, j.task_id); }
  }
  return { starts, closes, where };
}

/** Mã có trong bảng sổ lỗi. null = không đọc được (UNKNOWN, không bao giờ coi là có). */
function ledgerIds(text) {
  if (typeof text !== 'string') return null;
  return new Set([...text.matchAll(/^\|\s*(L-\d{1,5})\b/gm)].map((m) => m[1]));
}

function otherLedger(dirOf) {
  if (!dirOf) return null;
  const f = ['LOI-DA-GAP.md', LEDGER_FILE].map((x) => join(dirOf, x)).find((x) => existsSync(x));
  return f ? readFileSync(f, 'utf8') : null;
}

/** Kiểm một việc đã có biên nhận mở. `add(level, code, msg)`. */
function checkTask(repo, t, s, c, ctx, add) {
  const { starts, headSha, platform_commit, require_close, ledger, opened, created } = ctx;
  const parent = s.lane?.parent_task_id ?? null;
  if (parent) {
    const p = starts.get(parent);
    if (!p) add('INVALID', 'ORPHAN', `việc cha ${parent} không có biên nhận mở ở ${headSha.slice(0, 8)}`);
    else {
      const want = [...(Array.isArray(p.lane?.ancestry) ? p.lane.ancestry : []), parent].join('>');
      if ((s.lane.ancestry ?? []).join('>') !== want) add('INVALID', 'ANCESTRY_MISMATCH', `tổ tiên ghi ${(s.lane.ancestry ?? []).join('>') || '(trống)'} ≠ ${want}`);
    }
  }
  const kids = [...starts.values()].filter((x) => x.lane?.parent_task_id === t).map((x) => x.task_id).sort();
  if (!c) { if (require_close || !!s.lane || kids.length) add('MISSING', 'CHILD_OPEN', `việc ${t} chưa có biên nhận đóng`); return; }
  if (c.outcome === 'BLOCKED') add('UNKNOWN', 'TASK_BLOCKED', `việc ${t} đóng ở trạng thái BLOCKED: ${c.reason ?? ''}`.trim());
  if (!OUTCOMES.includes(c.outcome)) add('INVALID', 'CLOSE_SHAPE', `outcome "${c.outcome}" ngoài ${OUTCOMES.join(' | ')}`);
  const missed = kids.filter((k) => !(c.children ?? []).includes(k));
  if (missed.length) add('MISSING', 'PARENT_MISSED_CHILD', `việc cha ${t} đóng mà không gộp việc con ${missed.join(', ')}`);
  const okRef = HEX40.test(c.head_sha ?? '') && tryGit(repo, ['merge-base', '--is-ancestor', c.head_sha, headSha]) !== null
    && (!HEX40.test(s.base_sha ?? '') || tryGit(repo, ['merge-base', '--is-ancestor', s.base_sha, c.head_sha]) !== null);
  if (!okRef) add('INVALID', 'CLOSE_WRONG_REF', `biên nhận đóng trỏ ${String(c.head_sha ?? '?').slice(0, 12)}, không nằm giữa base của việc và ${headSha.slice(0, 8)}`);
  if (platform_commit) {
    const got = c.environment?.platform_commit;
    if (!got || got === 'unknown') add('UNKNOWN', 'TOOL_PIN_UNKNOWN', 'biên nhận đóng không ghi commit Platform đã dùng');
    else if (got !== platform_commit) add('INVALID', 'TOOL_PIN_MISMATCH', `biên nhận đóng dùng Platform ${got.slice(0, 8)}, cổng đòi ${platform_commit.slice(0, 8)}`);
  }
  for (const x of c.tests ?? []) {
    if (!Number.isInteger(x?.exit)) add('INVALID', 'TEST_NOT_RUN', `test "${x?.command}" không có mã thoát`);
    else if (x.exit !== 0 && c.outcome === 'DONE') add('INVALID', 'TEST_FAILED', `việc DONE mà test "${x.command}" thoát ${x.exit}`);
  }
  for (const f of c.failures ?? []) {
    const m = FL_REF.exec(String(f?.ref));
    if (!m || !DISPOSITIONS.includes(f?.disposition)) { add('INVALID', 'FAILURE_SHAPE', `lỗi "${f?.ref}" sai khuôn`); continue; }
    // [2027-01-02 07:41 PM Johnny Chu - Chu Hoàng Anh] OB-L5 L-409 — phần repo của mã lỗi qua bảng tên cũ / mới (open-backend ⇒ khoá chuẩn open-silk) trước khi tra sổ và đếm
    const slug = canonicalSlug(m[1]); const key = `${slug}:${m[2]}`;
    const ids = ledger(slug);
    if (ids === null) add('UNKNOWN', 'FAILURE_UNRESOLVED', `không đọc được sổ lỗi của ${m[1]} để kiểm ${m[2]} (khai --with ${m[1]}=<thư mục>)`);
    else if (!ids.has(m[2])) add('INVALID', 'FAILURE_NOT_IN_LEDGER', `${f.ref} không có trong sổ lỗi`);
    if (f.disposition === 'opened') opened.set(key, [...(opened.get(key) ?? []), t]);
  }
  for (const a of c.assets ?? []) if (a?.decision === 'CREATE') created.set(a.id, [...(created.get(a.id) ?? []), t]);
}

const fail = (status, code, msg) => ({ schema_version: LANES_SCHEMA, status, problems: [{ level: status, code, task: null, msg }], warnings: [], tasks: [], counts: {} });

/**
 * Gộp biên nhận việc thành báo cáo lane (chỉ đọc, không mạng).
 * base: chỉ các việc có biên nhận mở / đóng đổi trong merge-base(base, head)..head (cha / tổ tiên vẫn tra ở cả head).
 * platform_commit: commit Platform cổng đòi (biên nhận ghi khác ⇒ INVALID, ghi 'unknown' ⇒ UNKNOWN).
 * with: { 'owner/repo': <thư mục có docs/LOI-DA-GAP.md> } để giải mã lỗi ở repo khác (không có ⇒ UNKNOWN).
 * Trạng thái: INVALID > MISSING > UNKNOWN > PASS; không có việc nào trong phạm vi ⇒ NO_TASKS (không phải PASS).
 */
export function lanes(repo, { base = null, head = 'HEAD', dir = 'docs/silk', root = null, require_close = false, platform_commit = null, with: others = {} } = {}) {
  const headSha = tryGit(repo, ['rev-parse', `${head}^{commit}`])?.trim();
  if (!headSha) return fail('UNKNOWN', 'GIT_UNREADABLE', `không đọc được ${head}`);
  const { starts, closes, where } = receiptsAt(repo, headSha, dir);
  let scope = new Set([...starts.keys(), ...closes.keys()]);
  if (base) {
    const from = tryGit(repo, ['merge-base', base, headSha])?.trim();
    if (!from) return fail('UNKNOWN', 'GIT_UNREADABLE', `không đọc được ${base}...${head}`);
    scope = new Set(lines(tryGit(repo, ['diff', '--name-only', '--no-renames', from, headSha, '--', `${dir}/intake/`])).map((f) => where.get(f)).filter(Boolean));
  }
  if (root) scope = new Set([...scope].filter((t) => t === root || (starts.get(t)?.lane?.ancestry ?? []).includes(root)));
  const own = ownRepo(repo);
  // [2027-01-02 07:41 PM Johnny Chu - Chu Hoàng Anh] OB-L5 L-409 — --with nhận tên cũ hay mới, khoá theo tên chuẩn
  const withDirs = Object.fromEntries(Object.entries(others).map(([k, v]) => [canonicalSlug(k), v]));
  const ledgers = new Map();
  const ledger = (slug) => {
    if (!ledgers.has(slug)) ledgers.set(slug, ledgerIds(slug === own ? tryGit(repo, ['show', `${headSha}:${LEDGER_FILE}`]) : otherLedger(withDirs[slug])));
    return ledgers.get(slug);
  };
  const problems = [], warnings = [], tasks = [];
  const ctx = { starts, headSha, platform_commit, require_close, ledger, opened: new Map(), created: new Map() };
  for (const t of [...scope].sort()) {
    const s = starts.get(t) ?? null, c = closes.get(t) ?? null;
    const add = (level, code, msg) => problems.push({ level, code, task: t, msg });
    if (!s) add('INVALID', 'CLOSE_WITHOUT_START', `có biên nhận đóng ${t} nhưng không có biên nhận mở`);
    else checkTask(repo, t, s, c, ctx, add);
    tasks.push({ task_id: t, parent_task_id: s?.lane?.parent_task_id ?? null, start: s, close: c });
  }
  for (const [ref, who] of ctx.opened) if (who.length > 1) warnings.push({ code: 'DUPLICATE_FAILURE_OPEN', ref, tasks: who, msg: `${ref} được ${who.join(', ')} cùng ghi "opened" — một lỗi, đếm một lần` });
  for (const [id, who] of ctx.created) if (who.length > 1) problems.push({ level: 'INVALID', code: 'DUPLICATE_CREATE', task: who.join(','), msg: `sợi ${id} được ${who.join(', ')} cùng CREATE — một việc CREATE, việc kia REUSE / EVOLVE` });
  const status = !tasks.length ? 'NO_TASKS' : ['INVALID', 'MISSING', 'UNKNOWN'].find((r) => problems.some((p) => p.level === r)) ?? 'PASS';
  const children = tasks.filter((x) => x.parent_task_id);
  return {
    schema_version: LANES_SCHEMA, status, repo: own ?? 'unknown/unknown', head_sha: headSha, base, root, require_close, platform_commit,
    counts: {
      tasks: tasks.length, roots: tasks.length - children.length, children: children.length, children_closed: children.filter((x) => x.close).length,
      closed: tasks.filter((x) => x.close).length, blocked: tasks.filter((x) => x.close?.outcome === 'BLOCKED').length,
      failures_unique: new Set(tasks.flatMap((x) => (x.close?.failures ?? []).map((f) => { const m = FL_REF.exec(String(f?.ref)); return m ? `${canonicalSlug(m[1])}:${m[2]}` : f?.ref; }))).size, // [2027-01-02 07:41 PM Johnny Chu - Chu Hoàng Anh] OB-L5 L-409 — hai tên một repo đếm một lỗi
      assets_unique: new Set(tasks.flatMap((x) => (x.close?.assets ?? []).map((a) => `${a.decision} ${a.id}`))).size,
    },
    problems, warnings, tasks,
  };
}

/** Bản chữ ngắn cho dòng lệnh. */
export function lanesReport(r) {
  const out = [`lanes: ${r.status} — ${r.counts?.tasks ?? 0} việc (${r.counts?.children ?? 0} con, ${r.counts?.children_closed ?? 0} con đã đóng) @ ${String(r.head_sha ?? '?').slice(0, 8)}`];
  for (const p of r.problems) out.push(`  ${p.level} ${p.code} ${p.task ?? ''}: ${p.msg}`);
  for (const w of r.warnings) out.push(`  ! ${w.code}: ${w.msg}`);
  return out.join('\n');
}
