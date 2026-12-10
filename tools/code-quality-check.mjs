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
// Thoát: 0 ĐẠT · 1 KHÔNG ĐẠT / BỊ CHẶN / CHƯA ĐO (fail-closed, R-STD-LCQ-8) · 2 dùng sai.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, validate } from './lib/json-schema.mjs';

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

// ── cổng ─────────────────────────────────────────────────────────────────────────────────────
const AGENT = /\b(claude|copilot|codex|cursor|gpt|gemini|assistant|agent|bot)\b/i;
const worse = (f, d) => f.measure != null && d.measure != null && f.measure > d.measure;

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
  const inScope = (f) => !changed || (changed.has(f.path) && ran.has(f.rule.split(':')[0]));
  if (changed) for (const f of report.findings) if (!inScope(f)) { add('R-STD-LCQ-8', 'blocked', `báo cáo tệp đổi có phát hiện ngoài phạm vi (${f.rule} ${f.path}) — báo cáo hỏng`); break; }
  const fps = report.findings.map((f) => f.fp);
  if (new Set(fps).size !== fps.length) add('R-STD-LCQ-8', 'blocked', 'báo cáo có dấu vân trùng — báo cáo hỏng');
  if (!debt) add('R-STD-LCQ-8', 'blocked', 'chưa có sổ nợ ban đầu đã duyệt (debt --init rồi mở PR)');
  else {
    if (debt.policy_hash !== ph) add('R-STD-LCQ-7', 'blocked', 'chính sách đổi so với sổ nợ — đổi ngưỡng / luật cần PR đổi chính sách + sổ nợ có người duyệt');
    if (debt.scope_hash !== sh) add('R-STD-LCQ-7', 'blocked', 'phạm vi quét đổi so với sổ nợ — thu hẹp phạm vi không được che nợ');
  }
  if (errors.length) return finish();

  const ex = new Map();
  for (const e of exceptions?.exceptions ?? []) {
    if (e.approver.trim().toLowerCase() === e.owner.trim().toLowerCase() || AGENT.test(e.approver)) { add('R-STD-LCQ-5', 'fail', `${e.id}: người duyệt không độc lập (${e.approver})`); continue; }
    if (Date.parse(e.expires_at) <= Date.parse(now)) { add('R-STD-LCQ-5', 'fail', `${e.id}: hết hạn ${e.expires_at}`); continue; }
    if (Date.parse(e.expires_at) - Date.parse(e.created_at) > 30 * DAY && !e.owner_decision) { add('R-STD-LCQ-5', 'fail', `${e.id}: dài quá 30 ngày mà thiếu owner_decision`); continue; }
    ex.set(e.fp, e);
  }

  // Chế độ tệp đổi: chỉ so phần sổ nợ của tệp đổi với luật đã chạy — nợ ở tệp khác không bị tính "đã trả".
  const view = debt.known.filter(inScope);
  const known = new Map(view.map((d) => [d.fp, d]));
  const seen = new Set(); const fresh = [];
  for (const f of report.findings) {
    const d = known.get(f.fp);
    if (!d) { fresh.push(f); continue; }
    seen.add(f.fp);
    if (worse(f, d)) (ex.has(f.fp) ? delta.excepted : delta.worsened).push({ ...f, was: d.measure });
  }
  const gone = view.filter((d) => !seen.has(d.fp));
  // Dời tệp (cùng mốc) hoặc sửa / đổi tên trong cùng tệp (cùng tệp): ghép 1–1 với nợ cũ đã mất — mang nợ theo, KHÔNG tính đã trả (LCQ-AT05).
  for (const pass of ['anchor', 'path']) {
    for (let i = fresh.length - 1; i >= 0; i--) {
      const f = fresh[i];
      const j = gone.findIndex((d) => d.rule === f.rule && d[pass] === f[pass]);
      if (j < 0) continue;
      const [d] = gone.splice(j, 1); fresh.splice(i, 1);
      delta.moved.push({ from: d.fp, to: f.fp, rule: f.rule, path: f.path, by: pass });
      if (worse(f, d)) (ex.has(f.fp) ? delta.excepted : delta.worsened).push({ ...f, was: d.measure });
    }
  }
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

export async function scan(repo, policy, { changed } = {}) {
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
    if (changed) { if (policy.analyzers.jscpd) skip('jscpd', pkgVersion('jscpd')); if (policy.analyzers.depcruise) skip('depcruise', pkgVersion('dependency-cruiser')); }
    if (policy.analyzers.jscpd && !changed) {
      const c = policy.analyzers.jscpd; const a = { name: 'jscpd', version: pkgVersion('jscpd') }; analyzers.push(a);
      const out = join(tmp, 'jscpd');
      runBin(a, 'jscpd', [...dirs, '--min-tokens', String(c.min_tokens), '--format', c.formats.join(','), '--ignore', [...policy.exclude, '**/node_modules/**'].join(','), '--reporters', 'json', '--output', out, '--silent'],
        join(out, 'jscpd-report.json'), (j) => fromJscpd(j, repo));
    }
    if (policy.analyzers.depcruise && !changed) {
      const c = policy.analyzers.depcruise; const a = { name: 'depcruise', version: pkgVersion('dependency-cruiser') }; analyzers.push(a);
      const cfg = join(tmp, 'depcruise.cjs'); const out = join(tmp, 'depcruise.json');
      writeFileSync(cfg, `module.exports = ${JSON.stringify({
        forbidden: [{ name: 'no-circular', severity: 'error', from: {}, to: { circular: true } }],
        options: { doNotFollow: { path: 'node_modules' }, exclude: { path: policy.exclude.map(globToRe).join('|') || '^$' }, tsPreCompilationDeps: true, ...(c.ts_config ? { tsConfig: { fileName: c.ts_config } } : {}) },
      })};\n`);
      runBin(a, 'dependency-cruiser', ['-c', cfg, '-T', 'json', '--output-to', out, ...dirs], out, (j) => fromDepcruise(j, repo));
    }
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
    return bad.length || survived.length || nb.length ? 1 : 0;
  }
  const [cmd] = argv; const repoArg = arg(argv, '--repo');
  if (!['scan', 'check', 'debt'].includes(cmd) || !repoArg) { console.error('Dùng: node tools/code-quality-check.mjs --self-test | scan|check|debt --repo <dir> [--changed <base>] [--report r.json] [--out r.json] [--now ISO] [--json] [--init|--shrink]'); return 2; }
  const repo = resolve(repoArg);
  const policy = readJson(join(repo, POLICY_FILE));
  if (!policy) { console.error(`thiếu ${POLICY_FILE} ở ${repoArg}`); return cmd === 'check' ? 1 : 2; }
  const pErr = validate(SCHEMA, SCHEMA.$defs.policy, policy);
  if (pErr.length) { for (const e of pErr) console.error(`  ✗ chính sách: ${e}`); return cmd === 'check' ? 1 : 2; }
  if (cmd === 'scan') {
    const report = await scan(repo, policy, { changed: arg(argv, '--changed') });
    const out = arg(argv, '--out') ?? join(repo, 'lcq-report.json');
    writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`đã ghi ${out}: ${report.findings.length} phát hiện${report.scope ? ` · ${report.scope.files.length} tệp đổi so với ${report.scope.base.slice(0, 8)}` : ''} · ${report.analyzers.map((a) => `${a.name} ${a.version ?? '-'} ${a.status}`).join(' · ')} · ${report.duration_ms} ms`);
    return report.analyzers.every((a) => a.status === 'ok' || (report.scope && a.status === 'skipped')) ? 0 : 1;
  }
  const report = arg(argv, '--report') ? readJson(resolve(arg(argv, '--report'))) : cmd === 'check' ? await scan(repo, policy, { changed: arg(argv, '--changed') }) : undefined;
  const debtPath = join(repo, policy.debt);
  const debt = readJson(debtPath);
  const exceptions = policy.exceptions ? readJson(join(repo, policy.exceptions)) : undefined;
  const now = arg(argv, '--now') ?? new Date().toISOString();
  if (cmd === 'check') { const g = checkGate({ policy, report, debt, exceptions, now }); printGate(g, report, debt, argv.includes('--json')); return g.verdict === 'PASS' ? 0 : 1; }
  const mode = argv.includes('--init') ? 'init' : argv.includes('--shrink') ? 'shrink' : null;
  if (!mode || !report) { console.error('debt cần --report <r.json> và --init hoặc --shrink'); return 2; }
  try {
    const doc = updateDebt(mode, { policy, report, debt, exceptions, now });
    writeFileSync(debtPath, `${JSON.stringify(doc, null, 2)}\n`);
    console.log(`đã ghi ${policy.debt}: ${doc.known.length} mục${mode === 'init' ? ' — sổ ỨNG VIÊN, cần PR có người duyệt' : ` (trước ${debt.known.length})`}`);
    return 0;
  } catch (e) { console.error(`không ghi sổ nợ: ${e.message}`); return 1; }
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/code-quality-check.mjs')) process.exitCode = await main(process.argv.slice(2));
