#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-10 08:47 PM Johnny Chu - Chu Hoàng Anh] LCQ-02 — bộ so nợ bizcity_code_quality@1 (BIZCITY-CODE-QUALITY-v1.md). Không phụ thuộc gói ngoài (R-PLAT-5), không gọi mạng:
//   analyzer (ESLint + typescript-eslint + SonarJS, jscpd, dependency-cruiser) nằm ở thư mục công cụ ghim của REPO APP (`tools_dir` trong chính sách), chỉ nạp khi `scan`.
//   node tools/code-quality-check.mjs --self-test                         # SC-LCQ-1 vector cổng + đột biến; SC-LCQ-2 chuẩn hoá + dấu vân trên fixture
//   node tools/code-quality-check.mjs scan  --repo <dir> [--out r.json]   # quét theo bizcity.code-quality.json, ghi báo cáo
//   node tools/code-quality-check.mjs scan  --repo <dir> --changed <base>  # chỉ tệp đổi so với <base> (+ chưa commit): ESLint; jscpd / depcruise "skipped" — cho hook trước khi đẩy
// [2026-12-10 10:19 PM Johnny Chu - Chu Hoàng Anh] LCQ-02b — chế độ chỉ tệp đổi (ADR-0002 "Theo đề xuất"): báo cáo mang scope { mode: 'changed', base, files }; cổng chỉ so phần sổ nợ của các tệp đó với luật đã chạy;
//   "skipped" ngoài chế độ này = BỊ CHẶN; báo cáo từng phần không lập / thu sổ nợ. ĐẠT ở chế độ này KHÔNG thay quét đủ ở CI (chuẩn §5).
//   node tools/code-quality-check.mjs check --repo <dir> [--report r.json] [--now ISO] [--json]   # không --report ⇒ quét rồi so
//   node tools/code-quality-check.mjs debt  --repo <dir> --report r.json (--init | --shrink)       # sổ nợ ban đầu (cần PR duyệt) / chỉ giảm
//   node tools/code-quality-check.mjs debt  --repo <dir> --repin --base-policy <chính-sách-cũ.json>   # nới phạm vi đo mà không đổi danh sách nợ (§4b)
// [2027-01-01 02:07 AM Johnny Chu - Chu Hoàng Anh] LCQ-REPIN — ghim lại sổ nợ khi chính sách chỉ NỚI phạm vi đo và không làm đổi phát hiện nào; trước đây mọi đổi chính sách chỉ có --init (nuốt nợ mới)
//   node tools/code-quality-check.mjs record --repo <dir> --report r.json [--env local|ci] [--ledger <dir>]   # một lượt quét ĐỦ → bizcity_verification_run@1 ở sổ tập trung
//   node tools/code-quality-check.mjs board [--check] [--ledger <dir>]                           # sinh / kiểm ledger/code-quality/BANG-DIEM.md từ mọi bản ghi
// [2026-12-10 10:51 PM Johnny Chu - Chu Hoàng Anh] LCQ-05 — sổ tập trung (chủ chốt 2026-12-10: "lưu về bizcity-core hoặc bizcity-platform để xây thư viện tập trung"): mỗi lượt quét đủ của một repo
//   = một bản ghi bizcity_verification_run@1 (kind checker, metrics tổng hợp) ở ledger/code-quality/<repo>/<run_id>.json; KHÔNG có khuôn thứ hai, KHÔNG chép từng phát hiện
//   (chi tiết ở sổ nợ của repo). Lượt chỉ tệp đổi (partial) không vào sổ tập trung. Bảng điểm sinh lại được, có --check trong npm test.
// Thoát: 0 ĐẠT · 1 KHÔNG ĐẠT / BỊ CHẶN / CHƯA ĐO (fail-closed, R-STD-LCQ-8) · 2 dùng sai.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import { ROOT, validate } from './lib/json-schema.mjs';
import { checkRun } from './verification-run-check.mjs';

const DIR = join(ROOT, 'schema/code-quality');
export const SCHEMA = JSON.parse(readFileSync(join(DIR, 'code-quality.schema.json'), 'utf8'));
const VECTORS = JSON.parse(readFileSync(join(DIR, 'vectors/code-quality.vectors.json'), 'utf8'));
const FIX = join(ROOT, 'tools/fixtures/code-quality');
const POLICY_FILE = 'bizcity.code-quality.json';
const FPV = 'fp1';
const DAY = 864e5;

// ── băm, dấu vân ─────────────────────────────────────────────────────────────────────────────
export const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v));
const sha = (s) => createHash('sha256').update(s).digest('hex');
/** Băm chính sách: đổi ngưỡng / luật / phạm vi ⇒ băm đổi ⇒ sổ nợ cũ không còn khớp (R-STD-LCQ-7). Bỏ `$comment`. */
export const policyHash = (p) => sha(canon({ ...(p ?? {}), $comment: undefined }));
export const scopeHash = (p) => sha(canon({ paths: p?.paths, exclude: p?.exclude }));
export const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
const relTo = (repo, f) => relative(repo, resolve(repo, f)).replace(/\\/g, '/');
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Gán dấu vân: mã luật | tệp | mốc chuẩn hoá | thứ tự lần xuất hiện. KHÔNG dùng số dòng — dời dòng không đổi dấu vân. */
export function fingerprint(raw) {
  const sorted = [...raw].sort((a, b) => cmp(a.path, b.path) || cmp(a.rule, b.rule) || (a.line ?? 0) - (b.line ?? 0) || cmp(norm(a.anchor), norm(b.anchor)));
  const seen = new Map();
  return sorted.map((f) => {
    const anchor = norm(f.anchor);
    const key = `${f.rule}|${f.path}|${anchor}`;
    const occ = seen.get(key) ?? 0; seen.set(key, occ + 1);
    const out = { fp: sha(`${FPV}|${key}|${occ}`).slice(0, 16), rule: f.rule, path: f.path, anchor, measure: f.measure ?? null };
    if (f.symbol) out.symbol = f.symbol;
    if (f.line) out.line = f.line;
    return out;
  });
}

// ── chuẩn hoá kết quả analyzer ───────────────────────────────────────────────────────────────
const MEASURE = [/complexity of (\d+)/, /from (\d+) to the \d+ allowed/, /too many lines \((\d+)\)/, /nested too deeply \((\d+)\)/, /too many parameters \((\d+)\)/, /too many statements \((\d+)\)/];
export function measureOf(msg) { for (const re of MEASURE) { const m = re.exec(msg); if (m) return Number(m[1]); } return null; }
const SYMBOL = /(?:[Ff]unction|[Mm]ethod) '([^']+)'/;

/** ESLint JSON (mảng kết quả). Mốc = dòng mã nguồn chuẩn hoá tại vị trí báo. Tin nhắn không có ruleId (thông báo cấu hình) bỏ qua; lỗi phân tích cú pháp đếm `fatal`. */
export function fromEslint(results, repo, readSource) {
  const raw = []; let fatal = 0;
  for (const r of results) {
    const path = relTo(repo, r.filePath); let lines;
    for (const m of r.messages) {
      if (m.fatal) { fatal++; continue; }
      if (!m.ruleId) continue;
      lines ??= readSource(resolve(repo, r.filePath)).split(/\r?\n/);
      raw.push({ rule: `eslint:${m.ruleId}`, path, line: m.line, anchor: lines[m.line - 1] ?? '', measure: measureOf(m.message), symbol: SYMBOL.exec(m.message)?.[1] });
    }
  }
  return { raw, fatal };
}

/** jscpd JSON. Mốc = hai tệp (đã sắp) + băm đoạn trùng chuẩn hoá ⇒ đổi chỗ trong tệp không đổi dấu vân. Số đo = số dòng trùng. */
export function fromJscpd(report, repo) {
  return (report.duplicates ?? []).map((d) => {
    const files = [d.firstFile.name, d.secondFile.name].map((f) => relTo(repo, f)).sort();
    return { rule: 'jscpd:clone', path: files[0], line: d.firstFile.start, anchor: `${files.join(' ~ ')} #${sha(norm(d.fragment)).slice(0, 12)}`, measure: d.lines ?? null };
  });
}

/** dependency-cruiser JSON. Một vi phạm một cạnh; mốc = "từ -> tới". */
export function fromDepcruise(out, repo) {
  return (out.summary?.violations ?? []).map((v) => ({ rule: `depcruise:${v.rule?.name ?? 'unknown'}`, path: relTo(repo, v.from), anchor: `${relTo(repo, v.from)} -> ${relTo(repo, v.to)}`, measure: null }));
}

// [2027-01-01 10:45 AM Johnny Chu - Chu Hoàng Anh] LCQ-CROSS — phát hiện liên tệp (đoạn trùng, cạnh vòng) thuộc CẢ HAI tệp: sửa phía nào cũng tính.
/** Các tệp một phát hiện (hoặc một dòng sổ nợ) dính tới. */
export function filesOf(f) {
  if (f.rule.startsWith('jscpd:')) return f.anchor.split(' #')[0].split(' ~ ');
  if (f.rule.startsWith('depcruise:')) return f.anchor.split(' -> ');
  return [f.path];
}
const touches = (f, files) => filesOf(f).some((x) => files.has(x));

// ── cổng ─────────────────────────────────────────────────────────────────────────────────────
const AGENT = /\b(claude|copilot|codex|cursor|gpt|gemini|assistant|agent|bot)\b/i;
const worse = (f, d) => f.measure != null && d.measure != null && f.measure > d.measure;

// [2026-12-14 09:54 PM Johnny Chu - Chu Hoàng Anh] LINT-01 — tách hai hàm dưới khỏi checkGate (không đổi hành vi) để tools/lint.mjs dùng chung, không chép bánh cóc lần hai.
/** Ngoại lệ còn hiệu lực theo R-STD-LCQ-5: người duyệt độc lập, chưa hết hạn, quá 30 ngày phải có owner_decision. Trả { ex: Map dấu vân → ngoại lệ, bad: câu lỗi[] }. */
export function approvedExceptions(list, now) {
  const ex = new Map(); const bad = [];
  for (const e of list ?? []) {
    if (e.approver.trim().toLowerCase() === e.owner.trim().toLowerCase() || AGENT.test(e.approver)) bad.push(`${e.id}: người duyệt không độc lập (${e.approver})`);
    else if (Date.parse(e.expires_at) <= Date.parse(now)) bad.push(`${e.id}: hết hạn ${e.expires_at}`);
    else if (Date.parse(e.expires_at) - Date.parse(e.created_at) > 30 * DAY && !e.owner_decision) bad.push(`${e.id}: dài quá 30 ngày mà thiếu owner_decision`);
    else ex.set(e.fp, e);
  }
  return { ex, bad };
}
/**
 * Ghép phát hiện với nợ đã biết: trước theo dấu vân; phần còn lại ghép 1–1 cùng luật theo cùng mốc (dời tệp) rồi cùng tệp (sửa / đổi tên) — mang nợ theo, KHÔNG tính đã trả (LCQ-AT05).
 * Trả { fresh: phát hiện mới, gone: nợ đã mất, moved, matched: [phát hiện, nợ][] }.
 */
export function matchDebt(findings, view) {
  const known = new Map(view.map((d) => [d.fp, d]));
  const seen = new Set(); const fresh = []; const matched = []; const moved = [];
  for (const f of findings) {
    const d = known.get(f.fp);
    if (d) { seen.add(f.fp); matched.push([f, d]); } else fresh.push(f);
  }
  const gone = view.filter((d) => !seen.has(d.fp));
  for (const pass of ['anchor', 'path']) {
    for (let i = fresh.length - 1; i >= 0; i--) {
      const f = fresh[i];
      const j = gone.findIndex((d) => d.rule === f.rule && d[pass] === f[pass]);
      if (j < 0) continue;
      const [d] = gone.splice(j, 1); fresh.splice(i, 1);
      moved.push({ from: d.fp, to: f.fp, rule: f.rule, path: f.path, by: pass });
      matched.push([f, d]);
    }
  }
  return { fresh, gone, moved, matched };
}

/**
 * So báo cáo với sổ nợ ban đầu + ngoại lệ. Trả { verdict, errors: [{ rule, level, message }], delta }.
 * verdict: PASS · FAIL (nợ mới / nợ tăng / ngoại lệ sai) · BLOCKED (thiếu công cụ, quét thiếu, chính sách / phạm vi lệch sổ nợ, khuôn sai) · NOT_MEASURED (chưa có báo cáo).
 */
export function checkGate({ policy, report, debt, exceptions, now }) {
  const errors = [];
  const add = (rule, level, message) => errors.push({ rule, level, message });
  const delta = { new: [], worsened: [], moved: [], retired: [], excepted: [] };
  const finish = () => {
    const verdict = !report ? 'NOT_MEASURED' : errors.some((e) => e.level === 'blocked') ? 'BLOCKED' : errors.some((e) => e.level === 'fail') ? 'FAIL' : 'PASS';
    return { verdict, errors, delta };
  };
  if (!policy) { add('R-STD-LCQ-8', 'blocked', `thiếu ${POLICY_FILE}`); return finish(); }
  for (const m of validate(SCHEMA, SCHEMA.$defs.policy, policy)) add('schema', 'blocked', `chính sách: ${m}`);
  if (!report) { add('R-STD-LCQ-8', 'blocked', 'chưa có báo cáo quét — NOT_MEASURED, không phải ĐẠT'); return finish(); }
  for (const m of validate(SCHEMA, SCHEMA.$defs.report, report)) add('schema', 'blocked', `báo cáo: ${m}`);
  if (debt) for (const m of validate(SCHEMA, SCHEMA.$defs.debt, debt)) add('schema', 'blocked', `sổ nợ: ${m}`);
  if (exceptions) for (const m of validate(SCHEMA, SCHEMA.$defs.exceptions, exceptions)) add('schema', 'blocked', `ngoại lệ: ${m}`);
  if (errors.length) return finish();

  const ph = policyHash(policy); const sh = scopeHash(policy);
  if (report.policy_hash !== ph) add('R-STD-LCQ-8', 'blocked', 'báo cáo quét theo chính sách khác chính sách đang ghim (STALE) — quét lại');
  if (report.scope_hash !== sh) add('R-STD-LCQ-8', 'blocked', 'báo cáo quét phạm vi khác phạm vi đang ghim (STALE) — quét lại');
  const changed = report.scope?.mode === 'changed' ? new Set(report.scope.files) : null;
  for (const name of Object.keys(policy.analyzers)) {
    const a = report.analyzers.find((x) => x.name === name);
    if (!a) add('R-STD-LCQ-8', 'blocked', `thiếu kết quả ${name}`);
    else if (a.status === 'skipped' && changed) continue;
    else if (a.status !== 'ok') add('R-STD-LCQ-8', 'blocked', `${name}: ${a.status}${a.detail ? ` — ${a.detail}` : ''}`);
  }
  const ran = new Set(report.analyzers.filter((a) => a.status === 'ok').map((a) => a.name));
  const inScope = (f) => !changed || (touches(f, changed) && ran.has(f.rule.split(':')[0]));
  if (changed) for (const f of report.findings) if (!inScope(f)) { add('R-STD-LCQ-8', 'blocked', `báo cáo tệp đổi có phát hiện ngoài phạm vi (${f.rule} ${f.path}) — báo cáo hỏng`); break; }
  const fps = report.findings.map((f) => f.fp);
  if (new Set(fps).size !== fps.length) add('R-STD-LCQ-8', 'blocked', 'báo cáo có dấu vân trùng — báo cáo hỏng');
  if (!debt) add('R-STD-LCQ-8', 'blocked', 'chưa có sổ nợ ban đầu đã duyệt (debt --init rồi mở PR)');
  else {
    if (debt.policy_hash !== ph) add('R-STD-LCQ-7', 'blocked', 'chính sách đổi so với sổ nợ — đổi ngưỡng / luật cần PR đổi chính sách + sổ nợ có người duyệt');
    if (debt.scope_hash !== sh) add('R-STD-LCQ-7', 'blocked', 'phạm vi quét đổi so với sổ nợ — thu hẹp phạm vi không được che nợ');
  }
  if (errors.length) return finish();

  const { ex, bad } = approvedExceptions(exceptions?.exceptions, now);
  for (const m of bad) add('R-STD-LCQ-5', 'fail', m);

  // Chế độ tệp đổi: chỉ so phần sổ nợ của tệp đổi với luật đã chạy — nợ ở tệp khác không bị tính "đã trả".
  const view = debt.known.filter(inScope);
  const { fresh, gone, moved, matched } = matchDebt(report.findings, view);
  for (const [f, d] of matched) if (worse(f, d)) (ex.has(f.fp) ? delta.excepted : delta.worsened).push({ ...f, was: d.measure });
  delta.moved.push(...moved);
  for (const f of fresh) (ex.has(f.fp) ? delta.excepted : delta.new).push(f);
  delta.retired = gone;
  for (const f of delta.new) add('R-STD-LCQ-1', 'fail', `nợ mới ${f.rule} ${f.path}${f.line ? `:${f.line}` : ''}${f.measure != null ? ` (${f.measure})` : ''}`);
  for (const f of delta.worsened) add('R-STD-LCQ-2', 'fail', `nợ tăng ${f.rule} ${f.path}${f.line ? `:${f.line}` : ''} ${f.was} → ${f.measure}`);
  return finish();
}

// ── quét (cần analyzer ở thư mục công cụ của repo app) ─────────────────────────────────────────
/** Mở `paths` của chính sách: đoạn có `*` khớp một cấp thư mục; `**` không nhận (schema chặn). Chỉ giữ thư mục / tệp có thật. */
export function expandPaths(repo, patterns) {
  const out = [];
  for (const p of patterns) {
    let cur = [''];
    for (const seg of p.split('/').filter(Boolean)) {
      const re = new RegExp(`^${seg.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '.')}$`);
      cur = cur.flatMap((c) => {
        const abs = join(repo, c);
        if (!seg.includes('*') && !seg.includes('?')) return existsSync(join(abs, seg)) ? [c ? `${c}/${seg}` : seg] : [];
        if (!existsSync(abs) || !statSync(abs).isDirectory()) return [];
        return readdirSync(abs).filter((n) => re.test(n) && n !== 'node_modules').sort().map((n) => (c ? `${c}/${n}` : n));
      });
    }
    out.push(...cur);
  }
  return [...new Set(out)];
}

/** glob của `exclude` → RegExp trên đường tương đối (dependency-cruiser). Không lồng lượng từ — dependency-cruiser từ chối mẫu có thể chạy chậm:
 *  hai sao + gạch chéo ở đầu ⇒ `(^|/)`; gạch chéo + hai sao ở cuối ⇒ tiền tố thư mục (không neo cuối); hai sao ở giữa ⇒ `.*`; một sao ⇒ `[^/]*`. */
export function globToRe(g) {
  let body = g; let head = '^'; let tail = '$';
  if (body.startsWith('**/')) { head = '(^|/)'; body = body.slice(3); }
  if (body.endsWith('/**')) { tail = '/'; body = body.slice(0, -3); }
  let s = '';
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === '*' && body[i + 1] === '*') { s += '.*'; i++; }
    else if (c === '*') s += '[^/]*';
    else if (c === '?') s += '[^/]';
    else s += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return head + s + tail;
}

const git = (repo, args) => { const r = spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };

/** Tệp đổi so với `base` (cả bản chưa commit, tệp mới chưa theo dõi), đường tương đối; `--no-renames` để đổi tên ra cả đường cũ lẫn mới. null = git lỗi. */
export function changedFiles(repo, base) {
  const parts = [git(repo, ['diff', '--name-only', '--no-renames', `${base}...HEAD`]), git(repo, ['diff', '--name-only', '--no-renames', 'HEAD']), git(repo, ['ls-files', '--others', '--exclude-standard'])];
  if (parts.some((p) => p == null)) return null;
  return [...new Set(parts.join('\n').split('\n').map((s) => s.trim()).filter(Boolean))].sort();
}
/** Lọc tệp đổi theo phạm vi chính sách: dưới một thư mục của `paths`, không khớp `exclude`, là mã ESLint đọc được. */
export function inPolicy(policy, dirs, files) {
  const ex = policy.exclude.map((g) => new RegExp(globToRe(g)));
  return files.filter((f) => dirs.some((d) => f === d || f.startsWith(`${d}/`)) && !ex.some((r) => r.test(f)) && /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/.test(f));
}

export async function scan(repo, policy, { changed, crossFile = false } = {}) {
  const t0 = Date.now();
  const tools = resolve(repo, policy.tools_dir);
  const pkgVersion = (name) => { try { return JSON.parse(readFileSync(join(tools, 'node_modules', name, 'package.json'), 'utf8')).version; } catch { return null; } };
  const req = createRequire(join(tools, 'package.json'));
  const load = async (name) => { const m = await import(pathToFileURL(req.resolve(name)).href); return m.default ?? m; };
  const binOf = (name) => { const p = JSON.parse(readFileSync(join(tools, 'node_modules', name, 'package.json'), 'utf8')); const b = typeof p.bin === 'string' ? p.bin : Object.values(p.bin)[0]; return join(tools, 'node_modules', name, b); };
  const timeout = (policy.timeout_s ?? 900) * 1000;
  const dirs = expandPaths(repo, policy.paths);
  let scope; let targets = dirs;
  if (changed) {
    const all = changedFiles(repo, changed);
    if (!all) throw new Error(`không lấy được tệp đổi so với ${changed} (git)`);
    scope = { mode: 'changed', base: git(repo, ['rev-parse', changed]) ?? changed, files: inPolicy(policy, dirs, all) };
    targets = scope.files.filter((f) => existsSync(join(repo, f)));
  }
  const analyzers = []; const raw = [];
  const tmp = mkdtempSync(join(tmpdir(), 'lcq-'));
  try {
    if (policy.analyzers.eslint) {
      const a = { name: 'eslint', version: pkgVersion('eslint'), plugins: { 'typescript-eslint': pkgVersion('typescript-eslint'), 'eslint-plugin-sonarjs': pkgVersion('eslint-plugin-sonarjs') } };
      analyzers.push(a);
      const rules = policy.analyzers.eslint.rules;
      const needSonar = Object.keys(rules).some((k) => k.startsWith('sonarjs/'));
      if (!a.version || !a.plugins['typescript-eslint'] || (needSonar && !a.plugins['eslint-plugin-sonarjs'])) { a.status = 'missing'; a.detail = `chưa cài ở ${policy.tools_dir}`; }
      else if (!dirs.length) { a.status = 'error'; a.detail = 'paths không khớp thư mục nào'; }
      else if (changed && !targets.length) { a.status = 'ok'; a.files = 0; }
      else try {
        const { ESLint } = await load('eslint');
        const tseslint = await load('typescript-eslint');
        const plugins = needSonar ? { sonarjs: await load('eslint-plugin-sonarjs') } : {};
        const eslint = new ESLint({
          cwd: repo, overrideConfigFile: true, errorOnUnmatchedPattern: false,
          overrideConfig: [
            { ignores: policy.exclude },
            { files: ['**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'], languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } }, plugins,
              // R-STD-LCQ-7: chú thích tắt luật trong mã không che được nợ.
              linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'off' }, rules },
          ],
        });
        const results = await eslint.lintFiles(targets);
        const r = fromEslint(results, repo, (f) => readFileSync(f, 'utf8'));
        raw.push(...r.raw); a.files = results.length;
        a.status = !results.length && !changed ? 'error' : r.fatal ? 'partial' : 'ok';
        if (!results.length) a.detail = 'không tệp nào trong phạm vi';
        else if (r.fatal) a.detail = `${r.fatal} tệp không phân tích được cú pháp`;
      } catch (e) { a.status = 'error'; a.detail = String(e.message).slice(0, 300); }
    }
    const runBin = (a, pkg, args, outFile, parse) => {
      if (!a.version) { a.status = 'missing'; a.detail = `chưa cài ở ${policy.tools_dir}`; return; }
      if (!dirs.length) { a.status = 'error'; a.detail = 'paths không khớp thư mục nào'; return; }
      const r = spawnSync(process.execPath, [binOf(pkg), ...args], { cwd: repo, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024 });
      if (r.error?.code === 'ETIMEDOUT' || r.signal) { a.status = 'timeout'; a.detail = `quá ${timeout / 1000} s`; return; }
      if (!existsSync(outFile)) { a.status = 'error'; a.detail = (r.stderr || r.stdout || `mã thoát ${r.status}`).trim().slice(0, 300); return; }
      try { raw.push(...parse(JSON.parse(readFileSync(outFile, 'utf8')))); a.status = 'ok'; } catch (e) { a.status = 'error'; a.detail = `không đọc được kết quả: ${e.message}`.slice(0, 300); }
    };
    const skip = (name, version) => { analyzers.push({ name, version, status: 'skipped', detail: 'chế độ tệp đổi — cần cả kho, chạy ở quét đủ (CI)' }); };
    // [2027-01-01 10:45 AM Johnny Chu - Chu Hoàng Anh] LCQ-CROSS — `crossFile`: ở chế độ tệp đổi vẫn quét cả kho bằng jscpd / depcruise rồi chỉ giữ phát hiện dính tới tệp đổi (§5a).
    const whole = !changed || crossFile;
    // Không tệp đổi nào còn trên đĩa trong phạm vi ⇒ không thể có đoạn trùng / vòng dính tới nó: khỏi quét cả kho.
    const idle = changed && crossFile && !targets.length;
    const none = (name, version) => { analyzers.push({ name, version, status: version ? 'ok' : 'missing', files: 0 }); };
    if (idle) { if (policy.analyzers.jscpd) none('jscpd', pkgVersion('jscpd')); if (policy.analyzers.depcruise) none('depcruise', pkgVersion('dependency-cruiser')); }
    if (!whole) { if (policy.analyzers.jscpd) skip('jscpd', pkgVersion('jscpd')); if (policy.analyzers.depcruise) skip('depcruise', pkgVersion('dependency-cruiser')); }
    const own = raw.length;
    if (policy.analyzers.jscpd && whole && !idle) {
      const c = policy.analyzers.jscpd; const a = { name: 'jscpd', version: pkgVersion('jscpd') }; analyzers.push(a);
      const out = join(tmp, 'jscpd');
      runBin(a, 'jscpd', [...dirs, '--min-tokens', String(c.min_tokens), '--format', c.formats.join(','), '--ignore', [...policy.exclude, '**/node_modules/**'].join(','), '--reporters', 'json', '--output', out, '--silent'],
        join(out, 'jscpd-report.json'), (j) => fromJscpd(j, repo));
    }
    if (policy.analyzers.depcruise && whole && !idle) {
      const c = policy.analyzers.depcruise; const a = { name: 'depcruise', version: pkgVersion('dependency-cruiser') }; analyzers.push(a);
      const cfg = join(tmp, 'depcruise.cjs'); const out = join(tmp, 'depcruise.json');
      writeFileSync(cfg, `module.exports = ${JSON.stringify({
        forbidden: [{ name: 'no-circular', severity: 'error', from: {}, to: { circular: true } }],
        options: { doNotFollow: { path: 'node_modules' }, exclude: { path: policy.exclude.map(globToRe).join('|') || '^$' }, tsPreCompilationDeps: true, ...(c.ts_config ? { tsConfig: { fileName: c.ts_config } } : {}) },
      })};\n`);
      runBin(a, 'dependency-cruiser', ['-c', cfg, '-T', 'json', '--output-to', out, ...dirs], out, (j) => fromDepcruise(j, repo));
    }
    if (changed) { const set = new Set(scope.files); raw.push(...raw.splice(own).filter((f) => touches(f, set))); }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  const head = git(repo, ['rev-parse', 'HEAD']);
  const status = git(repo, ['status', '--porcelain']);
  return {
    schema: 'bizcity_code_quality_report@1', repo: policy.repo, head_sha: head && /^[0-9a-f]{40}$/.test(head) ? head : 'unknown', dirty: status == null ? true : status !== '',
    policy_version: policy.policy_version, policy_hash: policyHash(policy), scope_hash: scopeHash(policy),
    generated_at: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), duration_ms: Date.now() - t0, analyzers, findings: fingerprint(raw), ...(scope ? { scope } : {}),
  };
}

// ── sổ nợ ────────────────────────────────────────────────────────────────────────────────────
const entry = (f) => ({ fp: f.fp, rule: f.rule, path: f.path, anchor: f.anchor, measure: f.measure });
const debtDoc = (policy, sha, known) => ({
  _note: 'Sổ nợ chất lượng mã (bizcity_code_quality@1, tools/code-quality-check.mjs của bizcity-platform): phát hiện đã biết, khớp theo dấu vân. Chỉ được GIẢM (debt --shrink); thêm nợ hay đổi chính sách cần PR có người duyệt. CI không tự ghi tệp này.',
  schema: 'bizcity_code_quality_debt@1', policy_hash: policyHash(policy), scope_hash: scopeHash(policy), sha,
  known: [...known].sort((a, b) => cmp(a.path, b.path) || cmp(a.rule, b.rule) || cmp(a.fp, b.fp)),
});

/** --init: sổ ứng viên từ báo cáo đủ (mọi analyzer ok). --shrink: bỏ nợ đã trả, hạ số đo đã giảm, theo dấu vân mới của nợ đã dời; không bao giờ thêm. */
export function updateDebt(mode, { policy, report, debt, exceptions, now }) {
  if (report.scope) throw new Error('báo cáo chỉ tệp đổi — sổ nợ chỉ lập / thu từ quét đủ');
  const bad = report.analyzers.filter((a) => a.status !== 'ok');
  if (bad.length) throw new Error(`báo cáo chưa đủ: ${bad.map((a) => `${a.name} ${a.status}`).join(', ')}`);
  if (mode === 'init') {
    if (debt) throw new Error('đã có sổ nợ — sổ chỉ được giảm (--shrink); thay sổ cần PR đổi chính sách');
    return debtDoc(policy, report.head_sha, report.findings.map(entry));
  }
  const g = checkGate({ policy, report, debt, exceptions, now });
  if (g.verdict !== 'PASS') throw new Error(`cổng ${g.verdict}: chỉ thu nhỏ sổ khi không có nợ mới / tăng / chặn`);
  const byFp = new Map(report.findings.map((f) => [f.fp, f]));
  const movedTo = new Map(g.delta.moved.map((m) => [m.from, m.to]));
  const retired = new Set(g.delta.retired.map((d) => d.fp));
  const known = debt.known.filter((d) => !retired.has(d.fp)).map((d) => {
    const f = byFp.get(movedTo.get(d.fp) ?? d.fp);
    const measure = d.measure != null && f.measure != null ? Math.min(d.measure, f.measure) : d.measure;
    return { ...entry(f), measure };
  });
  return debtDoc(policy, report.head_sha, known);
}

// ── ghim lại chính sách (§4b) ───────────────────────────────────────────────────────────────
// [2027-01-01 02:07 AM Johnny Chu - Chu Hoàng Anh] LCQ-REPIN
/** Phần của chính sách được phép đổi khi ghim lại — chỉ theo chiều đo THÊM. */
const WIDENABLE = [
  { name: 'paths', get: (p) => p.paths, grows: true },
  { name: 'exclude', get: (p) => p.exclude, grows: false },
  { name: 'analyzers.jscpd.formats', get: (p) => p.analyzers.jscpd?.formats, grows: true },
];
const fixedPart = (p) => {
  const { $comment, policy_version, paths, exclude, analyzers, ...rest } = p;
  const { jscpd, ...others } = analyzers;
  const { formats, ...jscpdRest } = jscpd ?? {};
  return canon({ ...rest, ...others, jscpd: jscpd ? jscpdRest : null });
};
/** Lý do chính sách mới không chỉ là nới phạm vi đo so với chính sách cũ (rỗng ⇒ được ghim lại). */
export function narrowing(base, policy) {
  const bad = fixedPart(base) === fixedPart(policy) ? [] : ['đổi ngưỡng / luật / công cụ / đường sổ — không ghim lại được'];
  for (const w of WIDENABLE) {
    const before = w.get(base) ?? []; const after = w.get(policy) ?? [];
    const [small, big] = w.grows ? [before, after] : [after, before];
    if (small.some((x) => !big.includes(x))) bad.push(`${w.name} thu hẹp phạm vi đo`);
  }
  return bad;
}
function fullScanOf(report, policy, label) {
  if (report.scope) return `${label}: báo cáo chỉ tệp đổi`;
  if (report.policy_hash !== policyHash(policy)) return `${label}: báo cáo không quét bằng chính sách này`;
  const bad = report.analyzers.filter((a) => a.status !== 'ok');
  return bad.length ? `${label}: quét chưa đủ (${bad.map((a) => `${a.name} ${a.status}`).join(', ')})` : null;
}
function findingDiff(before, after) {
  const index = (list) => new Map(list.map((f) => [f.fp, f]));
  const a = index(before); const b = index(after);
  const added = after.filter((f) => !a.has(f.fp)).map((f) => `thêm ${f.rule} ${f.path}`);
  const changed = before.filter((f) => b.get(f.fp)?.measure !== f.measure).map((f) => `${b.has(f.fp) ? 'đổi số đo' : 'mất'} ${f.rule} ${f.path}`);
  return [...added, ...changed];
}
/**
 * Ghim sổ nợ sang chính sách mới mà KHÔNG đổi một mục nợ nào: sổ khớp chính sách cũ, chính sách mới chỉ nới phạm vi đo,
 * và hai lượt quét đủ trên cùng commit cho đúng cùng một tập phát hiện (dấu vân + số đo). Sai bất kỳ điều nào ⇒ ném lỗi.
 */
export function repinDebt({ policy, basePolicy, report, baseReport, debt }) {
  if (!debt) throw new Error('chưa có sổ nợ — dùng --init');
  if (debt.policy_hash !== policyHash(basePolicy) || debt.scope_hash !== scopeHash(basePolicy)) throw new Error('chính sách cũ đưa vào không phải chính sách sổ nợ đang ghim');
  const bad = [...narrowing(basePolicy, policy), fullScanOf(baseReport, basePolicy, 'lượt cũ'), fullScanOf(report, policy, 'lượt mới')].filter(Boolean);
  if (report.head_sha !== baseReport.head_sha) bad.push('hai lượt quét khác commit');
  if (bad.length) throw new Error(bad.join(' · '));
  const diff = findingDiff(baseReport.findings, report.findings);
  if (diff.length) throw new Error(`phát hiện đổi theo chính sách mới (${diff.length}): ${diff.slice(0, 5).join(' · ')}`);
  return debtDoc(policy, debt.sha, debt.known);
}

/** Vector của repinDebt: một ca đúng và mỗi đường che nợ một ca phải bị từ chối. */
function selfTestRepin() {
  const basePolicy = { schema: 'bizcity_code_quality_policy@1', repo: 'demo', policy_version: '1', paths: ['src'], exclude: ['**/test/**'], tools_dir: 't', debt: 't/no.json',
    analyzers: { eslint: { rules: { complexity: ['warn', 10] } }, jscpd: { min_tokens: 70, formats: ['typescript'] } } };
  const policy = { ...basePolicy, policy_version: '2', paths: ['src', 'tools'], analyzers: { ...basePolicy.analyzers, jscpd: { min_tokens: 70, formats: ['typescript', 'javascript'] } } };
  const finding = { fp: 'a1', rule: 'eslint:complexity', path: 'src/a.ts', anchor: 'function a() {', measure: 12 };
  const rep = (p, findings = [finding]) => ({ policy_hash: policyHash(p), head_sha: 'h', analyzers: [{ name: 'eslint', status: 'ok' }], findings });
  const debt = debtDoc(basePolicy, 'old', [finding, { ...finding, fp: 'paid' }]);
  const run = (o) => repinDebt({ policy, basePolicy, baseReport: rep(basePolicy), report: rep(o.policy ?? policy), debt, ...o });
  const bad = [];
  const ok = run({});
  if (ok.policy_hash !== policyHash(policy) || ok.scope_hash !== scopeHash(policy) || ok.sha !== 'old' || canon(ok.known) !== canon(debt.known)) bad.push('ghim đúng: phải chỉ đổi băm, giữ nguyên danh sách nợ và sha');
  const looser = { ...policy, analyzers: { ...policy.analyzers, eslint: { rules: { complexity: ['warn', 20] } } } };
  const refused = {
    'nâng ngưỡng': { policy: looser }, 'bớt paths': { policy: { ...policy, paths: ['tools'] } }, 'thêm exclude': { policy: { ...policy, exclude: ['**/test/**', 'src/**'] } },
    'bớt format': { policy: { ...policy, analyzers: { ...policy.analyzers, jscpd: { min_tokens: 70, formats: ['javascript'] } } } },
    'sổ không khớp chính sách cũ': { basePolicy: policy, baseReport: rep(policy) },
    'thêm phát hiện': { report: rep(policy, [finding, { ...finding, fp: 'b2' }]) }, 'mất phát hiện': { report: rep(policy, []) },
    'số đo tăng': { report: rep(policy, [{ ...finding, measure: 13 }]) }, 'quét chưa đủ': { report: { ...rep(policy), analyzers: [{ name: 'eslint', status: 'partial' }] } },
    'báo cáo chính sách khác': { report: rep(basePolicy) }, 'khác commit': { report: { ...rep(policy), head_sha: 'x' } },
    'chỉ tệp đổi': { report: { ...rep(policy), scope: { mode: 'changed', files: [] } } }, 'chưa có sổ': { debt: undefined },
  };
  for (const [name, o] of Object.entries(refused)) {
    try { run(o); bad.push(`ghim lại phải từ chối: ${name}`); } catch { /* đúng */ }
  }
  return { bad, n: 1 + Object.keys(refused).length };
}

/** [2027-01-01 10:45 AM Johnny Chu - Chu Hoàng Anh] LCQ-CROSS — vector của phát hiện liên tệp ở chế độ tệp đổi. */
function selfTestCross() {
  const policy = { schema: 'bizcity_code_quality_policy@1', repo: 'demo', policy_version: '1', paths: ['src'], exclude: [], tools_dir: 't', debt: 't/no.json',
    analyzers: { jscpd: { min_tokens: 70, formats: ['typescript'] }, depcruise: {} } };
  const [clone, cycle] = fingerprint([
    { rule: 'jscpd:clone', path: 'src/a.ts', line: 1, anchor: 'src/a.ts ~ src/b.ts #0123456789ab', measure: 20 },
    { rule: 'depcruise:no-circular', path: 'src/a.ts', anchor: 'src/a.ts -> src/b.ts', measure: null },
  ]);
  const gate = (finding, files, known = []) => checkGate({ policy, now: '2027-01-01T00:00:00Z', debt: debtDoc(policy, 'unknown', known.map(entry)),
    report: { schema: 'bizcity_code_quality_report@1', repo: 'demo', head_sha: 'unknown', dirty: false, policy_version: '1', policy_hash: policyHash(policy), scope_hash: scopeHash(policy),
      generated_at: '2027-01-01T00:00:00Z', duration_ms: 1, analyzers: [{ name: 'jscpd', version: '1', status: 'ok' }, { name: 'depcruise', version: '1', status: 'ok' }],
      findings: [finding], scope: { mode: 'changed', base: 'b', files } } });
  const cases = [
    ['trùng mới, sửa tệp thứ hai', gate(clone, ['src/b.ts']), 'FAIL'],
    ['trùng cũ trong sổ, sửa tệp thứ hai', gate(clone, ['src/b.ts'], [clone]), 'PASS'],
    ['vòng mới, sửa tệp đích', gate(cycle, ['src/b.ts']), 'FAIL'],
    ['vòng cũ trong sổ, sửa tệp đích', gate(cycle, ['src/b.ts'], [cycle]), 'PASS'],
    ['phát hiện không dính tệp đổi', gate(clone, ['src/c.ts']), 'BLOCKED'],
  ];
  return { bad: cases.filter(([, g, want]) => g.verdict !== want).map(([name, g, want]) => `${name}: cần ${want}, được ${g.verdict} ${g.errors.map((e) => e.message).join(' · ')}`), n: cases.length };
}

// ── sổ tập trung (LCQ-05) ───────────────────────────────────────────────────────────────────
export const LEDGER = join(ROOT, 'ledger/code-quality');
export const RUNNER = 'bizcity-platform/code-quality-check';
const TOOL_VERSION = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
const metricKey = (rule) => `lcq.rule.${rule.replace(/[^a-zA-Z0-9_.:-]/g, '.')}`;
const stampOf = (iso) => `${iso.slice(0, 4)}${iso.slice(5, 7)}${iso.slice(8, 10)}T${iso.slice(11, 13)}${iso.slice(14, 16)}${iso.slice(17, 19)}${(/\.(\d{1,3})Z$/.exec(iso)?.[1] ?? '').padEnd(3, '0')}Z`;

/** Một lượt quét ĐỦ + kết quả cổng → bản ghi bizcity_verification_run@1. Không đoán: trường chưa biết để null (R-VR-2). */
export function toRun({ policy, report, gate, debt, lockDigest = null, env = 'local', ciRef = null }) {
  if (report.scope) throw new Error('báo cáo chỉ tệp đổi (partial) không vào sổ tập trung — cần quét đủ');
  const finished = report.generated_at;
  const started = report.duration_ms != null ? new Date(Date.parse(finished) - report.duration_ms).toISOString() : finished;
  const status = { PASS: 'PASS', FAIL: 'FAIL', BLOCKED: 'BLOCKED', NOT_MEASURED: 'UNKNOWN' }[gate.verdict];
  const byRule = {};
  for (const f of report.findings) byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
  const m = (key, value, unit = 'count', direction = 'lower') => ({ key, value, unit, direction });
  const first = gate.errors[0];
  return {
    schema: 'bizcity_verification_run@1',
    run_id: `${stampOf(started)}-${sha(`${report.repo}|${report.head_sha}|${finished}|${report.policy_hash}`).slice(0, 16)}`,
    repo: policy.repo, app_id: null,
    scope: { mode: 'full', name: 'lean-code', checks: report.analyzers.map((a) => a.name), filter: null },
    kind: 'checker', runner: RUNNER, runner_version: TOOL_VERSION,
    source: { commit: /^[0-9a-f]{40}$/.test(report.head_sha) ? report.head_sha : null, dirty: report.dirty ?? null, source_digest: null, lock_digest: lockDigest, artifact_digest: null, core_version: null, app_version: null },
    recipe: { command: ['node', 'bizcity-platform/tools/code-quality-check.mjs', 'check', '--repo', '.'], config_digest: `sha256:${report.policy_hash}`, test_digest: null, fixture_digest: null, missing: ['source_digest'] },
    environment: { type: env, os: process.platform, arch: process.arch, runtime: `node ${process.versions.node}`, db_engine: null, db_version: null, profile: policy.policy_version, machine_class: null, workload: null },
    started_at: started, finished_at: finished, duration_ms: report.duration_ms ?? null,
    status, exit_code: gate.verdict === 'PASS' ? 0 : 1,
    reason: status === 'PASS' ? null : { code: { FAIL: 'LCQ_NEW_DEBT', BLOCKED: 'LCQ_BLOCKED', UNKNOWN: 'LCQ_NOT_MEASURED' }[status], ...(first ? { message: `${first.rule}: ${first.message}`.slice(0, 400) } : {}) },
    counts: null,
    metrics: [
      m('lcq.findings', report.findings.length), m('lcq.debt.known', debt?.known.length ?? null),
      m('lcq.new', gate.delta.new.length), m('lcq.worsened', gate.delta.worsened.length), m('lcq.moved', gate.delta.moved.length, 'count', 'bounded'),
      m('lcq.retired', gate.delta.retired.length, 'count', 'higher'), m('lcq.excepted', gate.delta.excepted.length),
      ...Object.keys(byRule).sort().map((r) => m(metricKey(r), byRule[r])),
    ],
    artifacts: [],
    relations: { parent_run_id: null, retry_of: null, comparison_run_id: null, supersedes: null, failure_refs: [], capability_refs: [] },
    provenance: { type: 'machine', tool: RUNNER, tool_version: TOOL_VERSION, ci_run_ref: ciRef },
  };
}

/** Đọc mọi bản ghi của sổ tập trung; mỗi bản ghi phải hợp lệ theo verification-run-check, đúng runner / kind / full, nằm đúng thư mục repo, tên tệp = run_id. */
export function readLedger(dir = LEDGER) {
  const runs = []; const errors = [];
  if (!existsSync(dir)) return { runs, errors };
  for (const repo of readdirSync(dir).filter((n) => statSync(join(dir, n)).isDirectory()).sort()) {
    for (const f of readdirSync(join(dir, repo)).filter((n) => n.endsWith('.json')).sort()) {
      const where = `${repo}/${f}`;
      let run; try { run = JSON.parse(readFileSync(join(dir, repo, f), 'utf8')); } catch (e) { errors.push(`${where}: không đọc được JSON (${e.message})`); continue; }
      for (const e of checkRun(run)) errors.push(`${where}: ${e.rule} ${e.message}`);
      if (run.runner !== RUNNER || run.kind !== 'checker' || run.scope?.mode !== 'full') errors.push(`${where}: không phải lượt quét đủ của ${RUNNER}`);
      if (run.repo !== repo) errors.push(`${where}: repo "${run.repo}" khác thư mục`);
      if (`${run.run_id}.json` !== f) errors.push(`${where}: tên tệp phải là <run_id>.json`);
      runs.push(run);
    }
  }
  return { runs, errors };
}

const metricOf = (run, key) => run.metrics.find((x) => x.key === key)?.value ?? null;
const fmt = (v) => (v == null ? '—' : Number(v).toLocaleString('vi-VN'));
/** Bảng điểm (tất định): lượt mới nhất của từng repo + so với lượt trước cùng repo; số đếm theo luật của lượt mới nhất. */
export function renderBoard(runs) {
  const by = {};
  for (const r of [...runs].sort((a, b) => cmp(a.run_id, b.run_id) || cmp(canon(a), canon(b)))) (by[r.repo] ??= []).push(r);
  const repos = Object.keys(by).sort();
  const out = [
    '# Bảng điểm chất lượng mã — sổ tập trung',
    '',
    `<!-- Tệp SINH bởi \`node tools/code-quality-check.mjs board\` từ ledger/code-quality/<repo>/*.json (bizcity_verification_run@1). Không sửa tay; npm test chạy board --check. -->`,
    '',
    'Mỗi dòng là **lượt quét đủ mới nhất** của một repo (chuẩn [`bizcity_code_quality@1`](../../docs/standard/BIZCITY-CODE-QUALITY-v1.md) §5b). "So lượt trước" chỉ hợp lệ khi cùng chính sách (`profile`); khác thì ghi "khác chính sách". Chi tiết từng phát hiện ở sổ nợ của repo, không chép về đây.',
    '',
  ];
  if (!repos.length) return [...out, '_Chưa có lượt nào._', ''].join('\n');
  out.push('| Repo | Lượt | Commit | Chính sách | Kết quả | Phát hiện | Sổ nợ | Mới | Tăng | Trả | So lượt trước |', '|---|---|---|---|---|---:|---:|---:|---:|---:|---|');
  for (const repo of repos) {
    const list = by[repo]; const r = list[list.length - 1]; const prev = list[list.length - 2];
    const d = metricOf(r, 'lcq.findings');
    let cmpTxt = 'lượt đầu';
    if (prev) cmpTxt = prev.environment.profile !== r.environment.profile ? 'khác chính sách' : (() => { const x = d - metricOf(prev, 'lcq.findings'); return x === 0 ? 'không đổi' : `${x > 0 ? '+' : '−'}${fmt(Math.abs(x))} phát hiện`; })();
    out.push(`| ${repo} | ${r.finished_at.slice(0, 10)} (${list.length} lượt) | ${r.source.commit ? r.source.commit.slice(0, 8) : '—'} | ${r.environment.profile ?? '—'} | ${r.status} | ${fmt(d)} | ${fmt(metricOf(r, 'lcq.debt.known'))} | ${fmt(metricOf(r, 'lcq.new'))} | ${fmt(metricOf(r, 'lcq.worsened'))} | ${fmt(metricOf(r, 'lcq.retired'))} | ${cmpTxt} |`);
  }
  const rules = [...new Set(repos.flatMap((repo) => by[repo][by[repo].length - 1].metrics.filter((x) => x.key.startsWith('lcq.rule.')).map((x) => x.key)))].sort();
  out.push('', '## Theo luật (lượt mới nhất)', '', `| Luật | ${repos.join(' | ')} |`, `|---|${repos.map(() => '---:').join('|')}|`);
  for (const k of rules) out.push(`| ${k.slice('lcq.rule.'.length)} | ${repos.map((repo) => fmt(metricOf(by[repo][by[repo].length - 1], k))).join(' | ')} |`);
  return [...out, ''].join('\n');
}

// ── tự kiểm ──────────────────────────────────────────────────────────────────────────────────
/** JSON Merge Patch (RFC 7386); chuỗi "@policy_hash" / "@scope_hash" thay bằng băm tính từ chính sách của ca. */
function mergePatch(target, patch) {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) return structuredClone(patch);
  const out = target && typeof target === 'object' && !Array.isArray(target) ? structuredClone(target) : {};
  for (const [k, v] of Object.entries(patch)) { if (v === null) delete out[k]; else out[k] = mergePatch(out[k], v); }
  return out;
}
function materialize(c) {
  const input = mergePatch(VECTORS.bases[c.base], c.patch ?? {});
  const base = VECTORS.bases[c.base].policy;
  const tokens = { '@policy_hash': () => policyHash(input.policy), '@scope_hash': () => scopeHash(input.policy), '@base_policy_hash': () => policyHash(base), '@base_scope_hash': () => scopeHash(base) };
  const subst = (v) => (typeof v === 'string' && tokens[v] ? tokens[v]() : Array.isArray(v) ? v.map(subst) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, subst(x)])) : v);
  return subst(input);
}
export function runVectors(gate) {
  const bad = [];
  for (const c of VECTORS.cases) {
    const r = gate(materialize(c));
    if (r.verdict !== c.verdict) bad.push(`${c.name}: cần ${c.verdict}, ra ${r.verdict} (${r.errors.map((e) => `${e.rule} ${e.message}`).join('; ')})`);
    else if (c.rule && !r.errors.some((e) => e.rule === c.rule)) bad.push(`${c.name}: đúng ${c.verdict} nhưng sai luật — cần ${c.rule}, có ${[...new Set(r.errors.map((e) => e.rule))].join(', ') || 'không'}`);
    else if (c.delta) for (const [k, n] of Object.entries(c.delta)) if (r.delta[k].length !== n) bad.push(`${c.name}: delta.${k} cần ${n}, ra ${r.delta[k].length}`);
  }
  return bad;
}
const drop = (rule) => (i) => { const r = checkGate(i); r.errors = r.errors.filter((e) => e.rule !== rule); r.verdict = r.errors.some((e) => e.level === 'blocked') ? 'BLOCKED' : r.errors.some((e) => e.level === 'fail') ? 'FAIL' : (r.verdict === 'NOT_MEASURED' ? r.verdict : 'PASS'); return r; };
const MUTANTS = {
  'bỏ R-STD-LCQ-1 (nợ mới)': drop('R-STD-LCQ-1'),
  'bỏ R-STD-LCQ-2 (nợ tăng)': drop('R-STD-LCQ-2'),
  'bỏ R-STD-LCQ-5 (ngoại lệ)': drop('R-STD-LCQ-5'),
  'bỏ R-STD-LCQ-7 (chính sách lệch sổ)': drop('R-STD-LCQ-7'),
  'bỏ R-STD-LCQ-8 (fail-closed)': drop('R-STD-LCQ-8'),
  'bỏ kiểm khuôn': drop('schema'),
  'không ghép nợ đã dời': (i) => checkGate({ ...i, report: i.report && { ...i.report, findings: i.report.findings.map((f) => ({ ...f, anchor: `${f.anchor}\u0000${f.fp}`, path: `${f.path}\u0000${f.fp}` })) } }),
  'tệp đổi so cả sổ nợ': (i) => checkGate({ ...i, report: i.report && { ...i.report, scope: undefined, analyzers: i.report.analyzers.map((a) => (a.status === 'skipped' ? { ...a, status: 'ok' } : a)) } }),
  'nhận "skipped" ngoài chế độ tệp đổi': (i) => checkGate({ ...i, report: i.report && { ...i.report, analyzers: i.report.analyzers.map((a) => (a.status === 'skipped' ? { ...a, status: 'ok' } : a)) } }),
  'CHƯA ĐO thành ĐẠT': (i) => { const r = checkGate(i); if (r.verdict === 'NOT_MEASURED') r.verdict = 'PASS'; return r; },
};

function selfTestNormalize() {
  const bad = [];
  const repo = join(FIX, 'repo');
  const eslint = JSON.parse(readFileSync(join(FIX, 'eslint.json'), 'utf8'));
  const { raw, fatal } = fromEslint(eslint, repo, (f) => readFileSync(f, 'utf8'));
  const a = fingerprint(raw);
  if (fatal !== 1) bad.push(`ESLint: cần 1 lỗi cú pháp, ra ${fatal}`);
  if (raw.length !== 4) bad.push(`ESLint: cần 4 phát hiện (bỏ tin không ruleId), ra ${raw.length}`);
  const m = Object.fromEntries(a.map((f) => [`${f.rule}@${f.line}`, f.measure]));
  if (m['eslint:complexity@1'] !== 12 || m['eslint:sonarjs/cognitive-complexity@1'] !== 819 || m['eslint:max-params@1'] !== 5) bad.push(`ESLint: số đo sai ${JSON.stringify(m)}`);
  if (a.find((f) => f.rule === 'eslint:complexity')?.symbol !== 'tinhGia') bad.push('ESLint: không lấy được tên hàm');
  if (new Set(a.map((f) => f.fp)).size !== a.length) bad.push('ESLint: hai mốc giống nhau phải khác dấu vân (thứ tự lần xuất hiện)');
  const shifted = fingerprint(raw.map((f) => ({ ...f, line: f.line + 7 })));
  if (canon(shifted.map((f) => f.fp).sort()) !== canon(a.map((f) => f.fp).sort())) bad.push('dời dòng làm đổi dấu vân (LCQ-AT02)');
  const j = JSON.parse(readFileSync(join(FIX, 'jscpd.json'), 'utf8'));
  const c1 = fingerprint(fromJscpd(j, repo));
  const swapped = { duplicates: j.duplicates.map((d) => ({ ...d, firstFile: d.secondFile, secondFile: d.firstFile })) };
  const c2 = fingerprint(fromJscpd(swapped, repo));
  if (c1.length !== 1 || c1[0].measure !== 9 || c1[0].fp !== c2[0].fp) bad.push('jscpd: đổi thứ tự hai tệp phải giữ dấu vân, số đo = số dòng');
  const d = fingerprint(fromDepcruise(JSON.parse(readFileSync(join(FIX, 'depcruise.json'), 'utf8')), repo));
  if (d.length !== 2 || d[0].rule !== 'depcruise:no-circular' || !d[0].anchor.includes(' -> ')) bad.push('depcruise: cần 2 cạnh vòng');
  for (const f of [...a, ...c1, ...d]) for (const e of validate(SCHEMA, SCHEMA.$defs.finding, f)) bad.push(`khuôn phát hiện: ${e}`);
  if (!new RegExp(globToRe('**/test/**')).test('apps/api/test/x.ts') || new RegExp(globToRe('**/*.d.ts')).test('src/a.ts') || !new RegExp(globToRe('**/*.d.ts')).test('src/a.d.ts')) bad.push('globToRe sai');
  if (canon(expandPaths(repo, ['src', 'nope', 'p*'])) !== canon(['src', 'pkg'])) bad.push(`expandPaths sai: ${canon(expandPaths(repo, ['src', 'nope', 'p*']))}`);
  const pol = { exclude: ['**/test/**', '**/*.d.ts'] };
  const kept = inPolicy(pol, ['src', 'apps/api/src'], ['src/a.ts', 'src/test/b.ts', 'src/x.d.ts', 'srcx/c.ts', 'apps/api/src/d.tsx', 'docs/a.md', 'src/e.json']);
  if (canon(kept) !== canon(['src/a.ts', 'apps/api/src/d.tsx'])) bad.push(`inPolicy sai: ${canon(kept)}`);
  // LCQ-05: bản ghi sổ tập trung hợp lệ theo bizcity_verification_run@1; FAIL có reason; partial bị từ chối; bảng điểm tất định
  const base = materialize({ base: 'clean' });
  const rep = { ...base.report, head_sha: 'a'.repeat(40), dirty: false, duration_ms: 1234 };
  const pass = toRun({ policy: base.policy, report: rep, gate: checkGate({ ...base, report: rep }), debt: base.debt });
  for (const e of checkRun(pass)) bad.push(`record PASS không hợp lệ: ${e.rule} ${e.message}`);
  if (pass.status !== 'PASS' || pass.metrics.find((x) => x.key === 'lcq.rule.eslint:sonarjs.cognitive-complexity')?.value !== 1) bad.push('record: trạng thái / số đếm theo luật sai');
  const failRep = { ...rep, generated_at: '2026-12-10T11:30:00Z', findings: [...rep.findings, { fp: '00000000000000c1', rule: 'eslint:complexity', path: 'src/x.ts', anchor: 'function x() {', measure: 12 }] };
  const fail = toRun({ policy: base.policy, report: failRep, gate: checkGate({ ...base, report: failRep }), debt: base.debt });
  if (fail.status !== 'FAIL' || fail.reason?.code !== 'LCQ_NEW_DEBT' || checkRun(fail).length) bad.push(`record FAIL sai: ${fail.status} ${JSON.stringify(fail.reason)} ${checkRun(fail).map((e) => e.rule)}`);
  try { toRun({ policy: base.policy, report: { ...rep, scope: { mode: 'changed', base: 'x', files: [] } }, gate: checkGate({ ...base, report: rep }), debt: base.debt }); bad.push('record: phải từ chối báo cáo tệp đổi'); } catch { /* đúng */ }
  const b1 = renderBoard([fail, pass]); const b2 = renderBoard([pass, fail]);
  if (b1 !== b2 || !b1.includes('| demo |') || !b1.includes('(2 lượt)')) bad.push('board: không tất định hoặc thiếu dòng repo');
  return bad;
}

// ── dòng lệnh ────────────────────────────────────────────────────────────────────────────────
const arg = (argv, k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const readJson = (p) => (p && existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : undefined);

function printGate(g, report, debt, json) {
  if (json) { console.log(JSON.stringify({ verdict: g.verdict, errors: g.errors, delta: Object.fromEntries(Object.entries(g.delta).map(([k, v]) => [k, v.length])) }, null, 2)); return; }
  const shown = g.errors.slice(0, 40);
  for (const e of shown) console.log(`  ${e.level === 'blocked' ? '⛔' : '✗'} ${e.rule}: ${e.message}`);
  if (g.errors.length > shown.length) console.log(`  … và ${g.errors.length - shown.length} dòng nữa (--json để xem đủ số đếm)`);
  if (g.delta.retired.length) console.log(`  ↓ đã trả ${g.delta.retired.length} mục — chạy "debt --shrink" để thu nhỏ sổ nợ`);
  const label = { PASS: 'ĐẠT', FAIL: 'KHÔNG ĐẠT', BLOCKED: 'BỊ CHẶN', NOT_MEASURED: 'CHƯA ĐO' }[g.verdict];
  if (report?.scope) console.log(`  ℹ chỉ ${report.scope.files.length} tệp đổi so với ${report.scope.base.slice(0, 8)}; ${report.analyzers.filter((a) => a.status === 'skipped').map((a) => a.name).join(', ') || 'không công cụ nào'} bỏ qua — ĐẠT ở đây không thay quét đủ ở CI`);
  console.log(`code-quality-check: ${report?.findings.length ?? 0} phát hiện · sổ nợ ${debt?.known.length ?? 0} · mới ${g.delta.new.length} · tăng ${g.delta.worsened.length} · dời ${g.delta.moved.length} · trả ${g.delta.retired.length} · miễn tạm ${g.delta.excepted.length} — ${label}`);
}

/** `debt --repin`: công cụ tự quét cả hai chính sách trên cùng cây mã — không nhận báo cáo đưa từ ngoài vào. */
async function repinCommand({ repo, policy, debt, debtPath, basePolicy }) {
  if (!basePolicy) { console.error('debt --repin cần --base-policy <chính sách đang ghim trong sổ>'); return 2; }
  try {
    const invalid = [policy, basePolicy].flatMap((p) => validate(SCHEMA, SCHEMA.$defs.policy, p));
    if (invalid.length) throw new Error(`chính sách sai khuôn: ${invalid.slice(0, 3).join(' · ')}`);
    const doc = repinDebt({ policy, basePolicy, debt, baseReport: await scan(repo, basePolicy), report: await scan(repo, policy) });
    writeFileSync(debtPath, `${JSON.stringify(doc, null, 2)}\n`);
    console.log(`đã ghim lại ${policy.debt}: ${doc.known.length} mục giữ nguyên, chỉ đổi policy_hash / scope_hash — cần PR có người duyệt`);
    return 0;
  } catch (e) { console.error(`không ghim lại: ${e.message}`); return 1; }
}

async function main(argv) {
  if (argv.includes('--self-test')) {
    const bad = runVectors(checkGate);
    for (const b of bad) console.log(`  ✗ ${b}`);
    const survived = Object.entries(MUTANTS).filter(([, m]) => runVectors(m).length === 0).map(([k]) => k);
    for (const s of survived) console.log(`  ✗ đột biến sống sót: ${s}`);
    const n = VECTORS.cases.length;
    console.log(`SC-LCQ-1 code-quality-check --self-test: ${n} vector, ${Object.keys(MUTANTS).length} đột biến — ${!bad.length && !survived.length ? 'ĐẠT' : 'KHÔNG ĐẠT'}`);
    const nb = selfTestNormalize();
    for (const b of nb) console.log(`  ✗ ${b}`);
    console.log(`SC-LCQ-2 chuẩn hoá ESLint / jscpd / dependency-cruiser + dấu vân — ${nb.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    const rp = selfTestRepin();
    for (const b of rp.bad) console.log(`  ✗ ${b}`);
    console.log(`SC-LCQ-4 ghim lại sổ nợ khi chỉ nới phạm vi đo: ${rp.n} ca — ${rp.bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    const cf = selfTestCross();
    for (const b of cf.bad) console.log(`  ✗ ${b}`);
    console.log(`SC-LCQ-5 đoạn trùng / vòng import ở chế độ tệp đổi: ${cf.n} ca — ${cf.bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    return bad.length || survived.length || nb.length || rp.bad.length || cf.bad.length ? 1 : 0;
  }
  const [cmd] = argv; const repoArg = arg(argv, '--repo');
  if (cmd === 'board') {
    const dir = arg(argv, '--ledger') ? resolve(arg(argv, '--ledger')) : LEDGER;
    const { runs, errors } = readLedger(dir);
    for (const e of errors) console.log(`  ✗ ${e}`);
    const file = join(dir, 'BANG-DIEM.md'); const text = renderBoard(runs);
    const cur = existsSync(file) ? readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
    if (argv.includes('--check')) {
      const stale = cur !== text;
      if (stale) console.log('  ✗ BANG-DIEM.md lệch bản sinh — chạy: node tools/code-quality-check.mjs board');
      console.log(`SC-LCQ-3 sổ tập trung: ${runs.length} lượt, ${new Set(runs.map((r) => r.repo)).size} repo — ${errors.length || stale ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
      return errors.length || stale ? 1 : 0;
    }
    if (errors.length) return 1;
    mkdirSync(dir, { recursive: true }); writeFileSync(file, text);
    console.log(`đã ghi ${relative(process.cwd(), file)}: ${runs.length} lượt`); return 0;
  }
  if (!['scan', 'check', 'debt', 'record'].includes(cmd) || !repoArg) { console.error('Dùng: node tools/code-quality-check.mjs --self-test | board [--check] | scan|check|debt|record --repo <dir> [--changed <base> [--cross-file]] [--report r.json] [--out r.json] [--now ISO] [--json] [--init|--shrink] [--env local|ci]'); return 2; }
  const repo = resolve(repoArg);
  const policy = readJson(join(repo, POLICY_FILE));
  if (!policy) { console.error(`thiếu ${POLICY_FILE} ở ${repoArg}`); return cmd === 'check' ? 1 : 2; }
  const pErr = validate(SCHEMA, SCHEMA.$defs.policy, policy);
  if (pErr.length) { for (const e of pErr) console.error(`  ✗ chính sách: ${e}`); return cmd === 'check' ? 1 : 2; }
  if (cmd === 'scan') {
    const report = await scan(repo, policy, { changed: arg(argv, '--changed'), crossFile: argv.includes('--cross-file') });
    const out = arg(argv, '--out') ?? join(repo, 'lcq-report.json');
    writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`đã ghi ${out}: ${report.findings.length} phát hiện${report.scope ? ` · ${report.scope.files.length} tệp đổi so với ${report.scope.base.slice(0, 8)}` : ''} · ${report.analyzers.map((a) => `${a.name} ${a.version ?? '-'} ${a.status}`).join(' · ')} · ${report.duration_ms} ms`);
    return report.analyzers.every((a) => a.status === 'ok' || (report.scope && a.status === 'skipped')) ? 0 : 1;
  }
  const report = arg(argv, '--report') ? readJson(resolve(arg(argv, '--report'))) : cmd === 'check' ? await scan(repo, policy, { changed: arg(argv, '--changed'), crossFile: argv.includes('--cross-file') }) : undefined;
  const debtPath = join(repo, policy.debt);
  const debt = readJson(debtPath);
  const exceptions = policy.exceptions ? readJson(join(repo, policy.exceptions)) : undefined;
  const now = arg(argv, '--now') ?? new Date().toISOString();
  if (cmd === 'check') { const g = checkGate({ policy, report, debt, exceptions, now }); printGate(g, report, debt, argv.includes('--json')); return g.verdict === 'PASS' ? 0 : 1; }
  if (cmd === 'record') {
    if (!report) { console.error('record cần --report <r.json> của một lượt quét đủ'); return 2; }
    const g = checkGate({ policy, report, debt, exceptions, now });
    const lock = join(repo, policy.tools_dir, 'package-lock.json');
    let run;
    try { run = toRun({ policy, report, gate: g, debt, lockDigest: existsSync(lock) ? `sha256:${sha(readFileSync(lock))}` : null, env: arg(argv, '--env') ?? 'local', ciRef: arg(argv, '--ci-ref') ?? null }); } catch (e) { console.error(`không ghi: ${e.message}`); return 1; }
    const errs = checkRun(run);
    if (errs.length) { for (const e of errs) console.error(`  ✗ ${e.rule}: ${e.message}`); return 1; }
    const dir = join(arg(argv, '--ledger') ? resolve(arg(argv, '--ledger')) : LEDGER, run.repo);
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `${run.run_id}.json`);
    if (existsSync(file)) { console.error(`đã có ${run.run_id} — một lượt đã chốt là bất biến (R-VR-5)`); return 1; }
    writeFileSync(file, `${JSON.stringify(run, null, 2)}\n`);
    console.log(`đã ghi ${relative(process.cwd(), file)}: ${run.status} · ${report.findings.length} phát hiện — chạy "board" rồi mở PR vào bizcity-platform`);
    return 0;
  }
  if (argv.includes('--repin')) return repinCommand({ repo, policy, debt, debtPath, basePolicy: readJson(arg(argv, '--base-policy') && resolve(arg(argv, '--base-policy'))) });
  const mode = argv.includes('--init') ? 'init' : argv.includes('--shrink') ? 'shrink' : null;
  if (!mode || !report) { console.error('debt cần --repin --base-policy <tệp>, hoặc --report <r.json> và --init / --shrink'); return 2; }
  try {
    const doc = updateDebt(mode, { policy, report, debt, exceptions, now });
    writeFileSync(debtPath, `${JSON.stringify(doc, null, 2)}\n`);
    console.log(`đã ghi ${policy.debt}: ${doc.known.length} mục${mode === 'init' ? ' — sổ ỨNG VIÊN, cần PR có người duyệt' : ` (trước ${debt.known.length})`}`);
    return 0;
  } catch (e) { console.error(`không ghi sổ nợ: ${e.message}`); return 1; }
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/code-quality-check.mjs')) process.exitCode = await main(process.argv.slice(2));
