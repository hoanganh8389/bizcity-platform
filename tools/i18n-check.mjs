#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-14 08:24 PM Johnny Chu - Chu Hoàng Anh] I18N-02 — SelfCheck + bánh cóc i18n cho mọi repo (BIZCITY-I18N-v1.md §9, §10). Một công cụ; repo chỉ giữ chính sách `bizcity.i18n.json` và sổ nợ.
//   node tools/i18n-check.mjs --self-test                          # SC-I18N-1 cổng + đột biến · SC-I18N-2 bộ quét trên fixture (cần TypeScript; thiếu ⇒ in SKIP)
//   node tools/i18n-check.mjs measure --repo <dir> [--out r.json]  # đo, không phán ĐẠT / KHÔNG ĐẠT
//   node tools/i18n-check.mjs check   --repo <dir> [--list] [--all] # so sổ nợ: nợ MỚI ⇒ thoát 1 (terminal 40 dòng đầu; --all / máy đọc: đủ)
//   node tools/i18n-check.mjs debt    --repo <dir> --init|--shrink # sổ nợ ban đầu (cần PR duyệt) / chỉ giảm
//   node tools/i18n-check.mjs record  --repo <dir> [--env local|ci] # một lượt đo → bizcity_verification_run@1 ở ledger/i18n/<repo>/
//   node tools/i18n-check.mjs board   [--check]                    # sinh / kiểm ledger/i18n/BANG-DIEM.md
// Chung: --ts <thư mục có node_modules/typescript> · --policy <tệp> (repo chưa nhận chuẩn: đo bằng chính sách để ở ledger/i18n/policies/).
// Thoát: 0 ĐẠT · 1 KHÔNG ĐẠT / BỊ CHẶN / CHƯA ĐO (fail-closed) · 2 dùng sai.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative, resolve } from 'node:path';
import { ROOT, validate } from './lib/json-schema.mjs';
import { canon, expandPaths, globToRe } from './code-quality-check.mjs';
import { checkRun } from './verification-run-check.mjs';
import { checkCatalogs, RULES, scanSource } from './lib/i18n-scan.mjs';

const SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema/i18n/i18n.schema.json'), 'utf8'));
const FIX = join(ROOT, 'tools/fixtures/i18n');
const LEDGER = join(ROOT, 'ledger/i18n');
const RUNNER = 'bizcity-platform/i18n-check';
const VERSION = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
const argv = process.argv.slice(2);
const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const sha = (s) => createHash('sha256').update(s).digest('hex');
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const posix = (p) => p.replace(/\\/g, '/');
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const under = (f, dirs) => dirs.some((d) => f === d || f.startsWith(`${d}/`));
const sortKeys = (o) => Object.entries(o).sort(([a], [b]) => cmp(a, b));

/** Băm phần quyết định SỐ NỢ, gồm cả bộ luật của công cụ. Đổi phạm vi / ngoại lệ / thêm luật ⇒ sổ nợ cũ hết hiệu lực (R-STD-I18N-11). */
export const policyHash = (p) => sha(canon({ paths: p.paths, exclude: p.exclude, catalogs: p.catalogs ?? [], catalog_consts: p.catalog_consts ?? [], formatters: p.formatters ?? [], rules: Object.keys(RULES), engine_owner: p.engine_owner ?? false, advisory: p.advisory ?? [], locales: p.locales, source_locale: p.source_locale }));
/** Dấu vân = luật + chữ đã chuẩn hoá (không có số dòng, không có tên tệp ⇒ dời dòng / dời tệp không sinh nợ mới). */
export const fp = (f) => sha(`${f.rule}|${f.anchor}`).slice(0, 10);

// ── đo ───────────────────────────────────────────────────────────────────────────────────────
export function loadTs(repo, dir) { // [2026-12-15 01:45 PM Johnny Chu - Chu Hoàng Anh] I18N-08 — xuất cho i18n-convert dùng lại
  for (const d of [dir, repo, join(repo, '..', 'open-silk'), process.cwd()].filter(Boolean)) {
    try { return createRequire(join(resolve(d), 'package.json'))('typescript'); } catch { /* thử nơi kế */ }
  }
  return null;
}

export function walk(repo, dirs) {
  const out = [];
  const go = (rel) => {
    const abs = join(repo, rel);
    if (statSync(abs).isDirectory()) {
      for (const n of readdirSync(abs).sort()) if (!/^(node_modules|dist|dist-release|\.git|coverage|build)$/.test(n)) go(`${rel}/${n}`);
    } else if (/\.(ts|tsx|mts|cts|js|jsx|mjs)$/.test(rel)) out.push(rel);
  };
  for (const d of dirs) go(d);
  return [...new Set(out)];
}

/** Mức đo được bằng mã (0–3). Mức 4 cần lượt test VI / EN có bằng chứng — công cụ KHÔNG tự cấp. */
export function levelOf(a, providers, engine) {
  if (!a.uses) return 0;
  if (!providers && !engine) return 1;
  return a.coverage >= 95 && !a.logic && !a.format && !a.engine && !a.catalog ? 3 : 2;
}

export function measure(repo, policy, ts) {
  const t0 = Date.now();
  const re = (gs) => (gs ?? []).map((g) => new RegExp(globToRe(g)));
  const hit = (rs, f) => rs.some((r) => r.test(f));
  const [ex, cat, fmt] = [re(policy.exclude), re(policy.catalogs), re(policy.formatters)];
  const files = walk(repo, expandPaths(repo, policy.paths)).filter((f) => !hit(ex, f));
  const raw = []; const per = {}; const catalogs = {}; const keys = []; const exempt = [];
  let providers = 0; let fatal = 0;
  for (const f of files) {
    const r = scanSource(ts, f, readFileSync(join(repo, f), 'utf8'), {
      engine: policy.engine_owner, catalog: hit(cat, f), formatter: hit(fmt, f), catalogConst: (policy.catalog_consts ?? []).find((c) => c.path === f),
    });
    raw.push(...r.raw); keys.push(...r.keys); exempt.push(...r.exempt); per[f] = r.uses; providers += r.providers;
    if (r.fatal) fatal++;
    for (const [ns, l] of Object.entries(r.catalogs)) for (const [loc, t] of Object.entries(l)) Object.assign(((catalogs[ns] ??= {})[loc] ??= {}), t);
  }
  const c = checkCatalogs(catalogs, keys, policy.locales, policy.source_locale);
  const findings = [...raw, ...c.raw].sort((a, b) => cmp(a.path, b.path) || cmp(a.rule, b.rule) || a.line - b.line).map((x) => ({ ...x, fp: fp(x), ...((policy.advisory ?? []).includes(x.rule) ? { advisory: true } : {}) }));
  const summary = (id, name, role, dirs) => {
    const inA = (f) => !dirs || under(f, dirs);
    const fs = findings.filter((x) => inA(x.path));
    const n = (...rs) => fs.filter((x) => rs.includes(x.rule)).length;
    const uses = Object.entries(per).filter(([f]) => inA(f)).reduce((s, [, u]) => s + u, 0);
    const ui = n('I18N-TEXT-JSX', 'I18N-TEXT-META');
    const a = { id, name, role, files: files.filter(inA).length, uses, jsx: n('I18N-TEXT-JSX'), meta: n('I18N-TEXT-META'), code: n('I18N-TEXT-CODE'), logic: n('I18N-LOGIC'), format: n('I18N-FORMAT'), engine: n('I18N-ENGINE'), catalog: n('I18N-MISSING', 'I18N-PARAM', 'I18N-UNKNOWN') };
    a.coverage = uses + ui ? Math.round((1000 * uses) / (uses + ui)) / 10 : null;
    a.level = levelOf(a, providers, policy.engine_owner);
    return a;
  };
  const git = (args) => { const r = spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
  const roots = [...new Set(policy.paths.map((p) => p.split('*')[0]).filter(Boolean))];
  return {
    repo: policy.repo, commit: git(['rev-parse', 'HEAD']), dirty: Boolean(git(['status', '--porcelain', '--', ...roots])), finished_at: new Date().toISOString(), duration_ms: Date.now() - t0,
    policy_hash: policyHash(policy), files: files.length, fatal, providers, catalogs: c.stats, exempt,
    areas: policy.areas.map((a) => summary(a.id, a.name, a.role, expandPaths(repo, a.paths))), total: summary('repo', 'Toàn repo', 'other'), findings,
  };
}

// ── cổng ─────────────────────────────────────────────────────────────────────────────────────
export function toDebt(report) {
  const g = {};
  const gated = report.findings.filter((x) => !x.advisory);
  for (const f of gated) ((g[f.path] ??= {})[f.rule] ??= []).push(f.fp);
  const files = Object.fromEntries(sortKeys(g).map(([f, r]) => [f, Object.fromEntries(sortKeys(r).map(([k, v]) => [k, v.sort().join(' ')]))]));
  return { schema: 'bizcity_i18n_debt@1', repo: report.repo, policy_hash: report.policy_hash, commit: report.commit, total: gated.length, files };
}

/** So báo cáo với sổ nợ. Verdict: PASS · FAIL (nợ mới) · BLOCKED (thiếu sổ, chính sách lệch, tệp không đọc được) · NOT_MEASURED. */
export function checkGate({ report, debt }) {
  const errors = []; const delta = { new: [], retired: 0, moved: 0 };
  const block = (rule, message) => errors.push({ rule, level: 'blocked', message });
  if (!report) { block('R-STD-I18N-11', 'chưa có số đo'); return { verdict: 'NOT_MEASURED', errors, delta }; }
  if (!debt) block('R-STD-I18N-11', 'chưa có sổ nợ ban đầu (debt --init rồi mở PR)');
  else {
    for (const m of validate(SCHEMA, SCHEMA.$defs.debt, debt)) block('schema', `sổ nợ: ${m}`);
    if (debt.policy_hash !== report.policy_hash) block('R-STD-I18N-11', 'phạm vi / ngoại lệ trong chính sách đổi so với sổ nợ — cần PR đổi chính sách kèm sổ nợ có người duyệt');
  }
  if (report.fatal) block('R-STD-I18N-11', `${report.fatal} tệp lỗi cú pháp — số đo không đủ`);
  if (errors.length) return { verdict: 'BLOCKED', errors, delta };
  const left = {};
  for (const [f, rs] of Object.entries(debt.files)) left[f] = Object.values(rs).flatMap((s) => s.split(' '));
  const take = (f, x) => { const i = (left[f] ?? []).indexOf(x); if (i < 0) return false; left[f].splice(i, 1); return true; };
  // `advisory` = luật khung chưa có đường sửa (vd nhãn metadata trước VFER-014): vẫn đo, chưa chặn — chặn điều không sửa được chỉ sinh đường vòng
  for (const f of report.findings.filter((x) => !x.advisory && !take(x.path, x.fp))) {
    if (Object.keys(left).some((p) => take(p, f.fp))) delta.moved++;
    else delta.new.push(f);
  }
  delta.retired = Object.values(left).reduce((s, v) => s + v.length, 0);
  for (const f of delta.new) errors.push({ rule: 'R-STD-I18N-10', level: 'fail', message: `${f.rule} ${f.path}:${f.line} "${f.anchor.slice(0, 80)}" — ${RULES[f.rule]}` });
  return { verdict: errors.length ? 'FAIL' : 'PASS', errors, delta };
}

// ── sổ bằng chứng (bizcity_verification_run@1) ───────────────────────────────────────────────
const STATUS = { PASS: 'PASS', FAIL: 'FAIL', BLOCKED: 'BLOCKED', NOT_MEASURED: 'UNKNOWN' };
const AREA_KEYS = { uses: 'higher', jsx: 'lower', meta: 'lower', code: 'lower', logic: 'lower', format: 'lower', engine: 'lower', catalog: 'lower', coverage: 'higher', level: 'higher', files: 'bounded' };
export function toRun(report, gate, env = 'local') {
  const started = new Date(Date.parse(report.finished_at) - report.duration_ms).toISOString();
  const m = (key, value, direction = 'lower', unit = 'count') => ({ key, value, unit, direction });
  const area = (a) => Object.entries(AREA_KEYS).map(([k, dir]) => m(`i18n.${a.id}.${k}`, a[k], dir, k === 'coverage' ? 'percent' : 'count'));
  const status = STATUS[gate.verdict];
  const first = gate.errors[0];
  return {
    schema: 'bizcity_verification_run@1',
    run_id: `${started.replace(/[-:.]/g, '')}-${sha(`${report.repo}|${report.commit}|${report.finished_at}`).slice(0, 16)}`,
    repo: report.repo, app_id: null,
    scope: { mode: 'full', name: 'i18n', checks: Object.keys(RULES), filter: null },
    kind: 'checker', runner: RUNNER, runner_version: VERSION,
    source: { commit: report.commit, dirty: report.dirty, source_digest: null, lock_digest: null, artifact_digest: null, core_version: null, app_version: null },
    recipe: { command: ['node', 'bizcity-platform/tools/i18n-check.mjs', 'record', '--repo', '.'], config_digest: `sha256:${report.policy_hash}`, test_digest: null, fixture_digest: null, missing: ['source_digest', 'lock_digest'] },
    environment: { type: env, os: process.platform, arch: process.arch, runtime: `node ${process.versions.node}`, db_engine: null, db_version: null, profile: null, machine_class: null, workload: null },
    started_at: started, finished_at: report.finished_at, duration_ms: report.duration_ms,
    status, exit_code: status === 'PASS' ? 0 : 1,
    reason: status === 'PASS' ? null : { code: status === 'FAIL' ? 'I18N_NEW_DEBT' : 'I18N_NO_BASELINE', message: `${first.rule}: ${first.message}`.slice(0, 300) },
    counts: null,
    metrics: [
      m('i18n.findings', report.findings.length), m('i18n.new', gate.delta.new.length), m('i18n.retired', gate.delta.retired, 'higher'), m('i18n.providers', report.providers, 'higher'),
      m('i18n.exempt', report.exempt.length), m('i18n.catalog.keys', Object.values(report.catalogs).reduce((s, c) => s + c.keys, 0), 'higher'), ...area(report.total), ...report.areas.flatMap(area),
    ],
    artifacts: [],
    relations: { parent_run_id: null, retry_of: null, comparison_run_id: null, supersedes: null, failure_refs: [], capability_refs: [] },
    provenance: { type: 'machine', tool: RUNNER, tool_version: VERSION, ci_run_ref: null },
  };
}

function readRuns(dir) {
  const runs = []; const errors = [];
  const repos = existsSync(dir) ? readdirSync(dir).filter((n) => n !== 'policies' && statSync(join(dir, n)).isDirectory()).sort() : [];
  for (const repo of repos) for (const f of readdirSync(join(dir, repo)).filter((n) => n.endsWith('.json')).sort()) {
    const r = json(join(dir, repo, f));
    for (const e of checkRun(r)) errors.push(`${repo}/${f}: ${e.rule} ${e.message}`);
    if (r.runner !== RUNNER || r.repo !== repo || `${r.run_id}.json` !== f) errors.push(`${repo}/${f}: sai runner, repo hoặc tên tệp`);
    runs.push(r);
  }
  return { runs, errors };
}

/** Bảng điểm tất định: lượt mới nhất mỗi repo, kèm chênh so với lượt trước cùng repo. */
export function renderBoard(runs) {
  const by = {};
  for (const r of [...runs].sort((a, b) => cmp(a.run_id, b.run_id))) (by[r.repo] ??= []).push(r);
  const v = (r, k) => r?.metrics.find((x) => x.key === k)?.value ?? null;
  const out = ['# Bảng điểm i18n — sổ tập trung', '',
    '<!-- Tệp SINH bởi `node tools/i18n-check.mjs board` từ ledger/i18n/<repo>/*.json (bizcity_verification_run@1). Không sửa tay; npm test chạy board --check. -->', '',
    'Lượt đo mới nhất của từng repo theo chuẩn [`bizcity_i18n@1`](../../docs/standard/BIZCITY-I18N-v1.md) §10. "Phủ" = lời gọi `t()` ÷ (lời gọi `t()` + chữ viết thẳng trên giao diện): số đếm theo mã nguồn, không phải tỉ lệ màn hình đã dịch. Mức 4 cần lượt test VI / EN có bằng chứng, công cụ không tự cấp.', '',
    '| Repo | Vùng | Lượt | Commit | Cổng | Mức | Phủ % | Gọi `t()` | Chữ JSX | Nhãn khai báo | Chuỗi trong mã | Logic theo chữ | Định dạng riêng | Bộ dịch riêng | Lỗi danh mục |', '|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|'];
  for (const repo of Object.keys(by).sort()) {
    const r = by[repo].at(-1); const prev = by[repo].at(-2);
    const ids = ['repo', ...r.metrics.map((m) => /^i18n\.(.+)\.level$/.exec(m.key)?.[1]).filter((x) => x && x !== 'repo')];
    const gate = r.reason?.code === 'I18N_NO_BASELINE' ? 'chưa có sổ nợ' : r.status;
    for (const id of ids) {
      const c = (k) => {
        const x = v(r, `i18n.${id}.${k}`); const p = v(prev, `i18n.${id}.${k}`);
        if (x == null) return '—';
        return p != null && p !== x ? `${x} (${x > p ? '+' : ''}${Math.round((x - p) * 10) / 10})` : String(x);
      };
      out.push(`| ${repo} | ${id === 'repo' ? '**toàn repo**' : id} | ${r.started_at.slice(0, 10)} (${by[repo].length}) | ${r.source.commit?.slice(0, 8) ?? '—'}${r.source.dirty ? ' + sửa' : ''} | ${gate} | ${c('level')} | ${['coverage', 'uses', 'jsx', 'meta', 'code', 'logic', 'format', 'engine', 'catalog'].map(c).join(' | ')} |`);
    }
  }
  return `${out.join('\n')}\n`;
}

// ── tự kiểm ──────────────────────────────────────────────────────────────────────────────────
function selfTestGate() {
  const bad = [];
  const F = (path, rule, anchor, line = 1) => ({ path, rule, anchor, line, fp: fp({ rule, anchor }) });
  const base = { repo: 'demo', policy_hash: 'a'.repeat(64), commit: null, fatal: 0, findings: [F('a.tsx', 'I18N-TEXT-JSX', 'Lưu'), F('a.tsx', 'I18N-TEXT-JSX', 'Lưu', 9), F('b.ts', 'I18N-FORMAT', "x.toLocaleString('vi-VN')")] };
  const debt = toDebt(base); const w = (fs, o = {}) => ({ ...base, ...o, findings: fs }); const [l1, l2, f1] = base.findings;
  const cases = [
    ['không đổi', { report: base, debt }, 'PASS'],
    ['dời dòng', { report: w([{ ...l1, line: 50 }, l2, f1]), debt }, 'PASS'],
    ['dời tệp', { report: w([l1, { ...l2, path: 'c.tsx' }, f1]), debt }, 'PASS'],
    ['trả nợ', { report: w([l1]), debt }, 'PASS'],
    ['chữ mới', { report: w([...base.findings, F('a.tsx', 'I18N-TEXT-JSX', 'Huỷ')]), debt }, 'FAIL'],
    ['chép thêm chữ cũ', { report: w([...base.findings, { ...l1, path: 'c.tsx' }]), debt }, 'FAIL'],
    ['đổi nợ này lấy nợ khác', { report: w([l1, l2, F('b.ts', 'I18N-FORMAT', 'new Intl.NumberFormat()')]), debt }, 'FAIL'],
    ['luật chỉ đo không chặn', { report: w([...base.findings, { ...F('a.ts', 'I18N-TEXT-CODE', 'Lỗi'), advisory: true }]), debt }, 'PASS'],
    ['thiếu sổ nợ', { report: base }, 'BLOCKED'],
    ['chính sách đổi', { report: w(base.findings, { policy_hash: 'b'.repeat(64) }), debt }, 'BLOCKED'],
    ['tệp lỗi cú pháp', { report: w(base.findings, { fatal: 1 }), debt }, 'BLOCKED'],
    ['chưa đo', { debt }, 'NOT_MEASURED'],
  ];
  const run = (gate) => cases.filter(([, i, want]) => gate(i).verdict !== want).map(([n, i, want]) => `${n}: cần ${want}, ra ${gate(i).verdict}`);
  bad.push(...run(checkGate));
  const mutants = {
    'đếm số lượng thay vì dấu vân': (i) => { const r = checkGate(i); return r.verdict === 'FAIL' && i.report.findings.length <= i.debt.total ? { ...r, verdict: 'PASS' } : r; },
    'bỏ qua chính sách lệch': (i) => checkGate({ ...i, debt: i.debt && i.report ? { ...i.debt, policy_hash: i.report.policy_hash } : i.debt }),
    'bỏ qua tệp lỗi': (i) => checkGate({ ...i, report: i.report && { ...i.report, fatal: 0 } }),
    'thiếu sổ coi là đạt': (i) => (i.debt ? checkGate(i) : { verdict: 'PASS' }),
    'chặn cả luật chỉ đo': (i) => checkGate({ ...i, report: i.report && { ...i.report, findings: i.report.findings.map(({ advisory, ...f }) => f) } }),
    'nợ mới coi là đạt': (i) => { const r = checkGate(i); return r.verdict === 'FAIL' ? { verdict: 'PASS' } : r; },
  };
  for (const [n, m] of Object.entries(mutants)) if (!run(m).length) bad.push(`đột biến sống sót: ${n}`);
  const zero = { id: 'repo', files: 1, uses: 0, jsx: 1, meta: 0, code: 0, logic: 0, format: 0, engine: 0, catalog: 0, coverage: 0, level: 0 };
  const rep = { ...base, commit: 'a'.repeat(40), dirty: false, finished_at: '2026-12-14T10:00:00.000Z', duration_ms: 5, providers: 0, exempt: [], catalogs: {}, total: zero, areas: [] };
  for (const [gate, want] of [[checkGate({ report: base, debt }), 'PASS'], [checkGate({ report: base }), 'BLOCKED'], [checkGate(cases[4][1]), 'FAIL']]) {
    const r = toRun(rep, gate);
    if (r.status !== want) bad.push(`record: cần ${want}, ra ${r.status}`);
    for (const e of checkRun(r)) bad.push(`record ${want}: ${e.rule} ${e.message}`);
  }
  // [2026-12-20 10:16 AM Võ Hoàng] I18N — giới hạn dòng của check: terminal 40, máy đọc / --all in đủ (đóng góp)
  for (const [args, tty, want] of [[[], true, 40], [[], undefined, Infinity], [['--all'], true, Infinity]]) if (gioiHanDong(args, tty) !== want) bad.push(`giới hạn dòng ${JSON.stringify(args)} tty=${tty}: cần ${want}, ra ${gioiHanDong(args, tty)}`);
  for (const b of bad) console.log(`  ✗ ${b}`);
  console.log(`SC-I18N-1 cổng nợ i18n: ${cases.length} ca, ${Object.keys(mutants).length} đột biến, 3 bản ghi — ${bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
  return bad.length;
}

function selfTestScan() {
  const ts = loadTs(ROOT, arg('--ts'));
  if (!ts) { console.log('SC-I18N-2 bộ quét trên fixture — SKIP (không có TypeScript: thêm --ts <repo có node_modules/typescript>); SKIP không phải ĐẠT'); return 0; }
  const miss = [];
  const policy = json(join(FIX, 'bizcity.i18n.json'));
  for (const e of validate(SCHEMA, SCHEMA.$defs.policy, policy)) miss.push(`chính sách fixture: ${e}`);
  const r = measure(FIX, policy, ts); const want = json(join(FIX, 'expect.json'));
  const got = r.findings.map((f) => `${f.rule} ${f.path}:${f.line} ${f.anchor}`);
  for (const x of want.findings.filter((y) => !got.includes(y))) miss.push(`thiếu: ${x}`);
  for (const x of got.filter((y) => !want.findings.includes(y))) miss.push(`thừa: ${x}`);
  const have = { uses: r.total.uses, providers: r.providers, exempt: r.exempt.length, level: r.total.level };
  for (const [k, n] of Object.entries(want.counts)) if (have[k] !== n) miss.push(`${k}: cần ${n}, ra ${have[k]}`);
  for (const m of miss) console.log(`  ✗ ${m}`);
  console.log(`SC-I18N-2 bộ quét trên fixture: ${got.length} phát hiện (TypeScript ${ts.version}) — ${miss.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
  return miss.length;
}

// ── dòng lệnh ────────────────────────────────────────────────────────────────────────────────
function printAreas(r) {
  const cats = Object.entries(r.catalogs).map(([ns, c]) => `${ns} ${c.keys}`).join(', ') || '—';
  console.log(`${r.repo} @ ${r.commit?.slice(0, 8)}${r.dirty ? ' (có sửa chưa commit)' : ''}: ${r.files} tệp · provider ${r.providers} · miễn ${r.exempt.length} · danh mục ${cats}`);
  for (const a of [r.total, ...r.areas]) console.log(`  ${a.id.padEnd(22)} mức ${a.level} · phủ ${a.coverage ?? '—'}% · t() ${a.uses} · JSX ${a.jsx} · nhãn ${a.meta} · mã ${a.code} · logic ${a.logic} · định dạng ${a.format} · bộ dịch ${a.engine} · danh mục ${a.catalog}`);
}

function cmdBoard() {
  const { runs, errors } = readRuns(LEDGER); const file = join(LEDGER, 'BANG-DIEM.md'); const text = renderBoard(runs);
  for (const e of errors) console.log(`  ✗ ${e}`);
  if (!argv.includes('--check')) {
    if (errors.length) return 1;
    writeFileSync(file, text); console.log(`đã ghi ledger/i18n/BANG-DIEM.md: ${runs.length} lượt`); return 0;
  }
  const stale = !existsSync(file) || readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== text;
  if (stale) console.log('  ✗ BANG-DIEM.md lệch bản sinh — chạy: node tools/i18n-check.mjs board');
  console.log(`SC-I18N-3 sổ i18n: ${runs.length} lượt — ${errors.length || stale ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
  return errors.length || stale ? 1 : 0;
}

// [2026-12-20 10:16 AM Võ Hoàng] I18N — check chỉ cắt danh sách nợ mới ở 40 dòng khi người đọc trên terminal; máy đọc (đầu ra là ống, vd SC-UI-5 của open-ketoan) hoặc --all thì in đủ. Cắt khi máy đọc làm bộ so dấu vân của hook trước khi đẩy thấy nợ cũ "mới" chỉ vì nợ khác đã trả (đóng góp)
const gioiHanDong = (args, tty) => (args.includes('--all') || !tty ? Infinity : 40);

function cmdCheck(report, debt, gate) {
  if (argv.includes('--list')) for (const f of report.findings) console.log(`${f.rule} ${f.path}:${f.line} ${f.anchor.slice(0, 120)}`);
  const max = gioiHanDong(argv, process.stdout.isTTY);
  for (const e of gate.errors.slice(0, max)) console.log(`  ${e.level === 'blocked' ? '⛔' : '✗'} ${e.rule}: ${e.message}`);
  if (gate.errors.length > max) console.log(`  … và ${gate.errors.length - max} dòng nữa`);
  if (gate.errors.some((e) => e.level === 'fail')) console.log('  Cách sửa: khai chữ bằng defineMessages rồi gọi t(); định dạng qua formatter chung; chữ không dành cho người dùng thì ghi `// i18n: miễn — <lý do>` ở dòng đó hoặc dòng trên.');
  if (gate.delta.retired) console.log(`  ↓ đã trả ${gate.delta.retired} — chạy "debt --shrink" để thu sổ nợ`);
  const label = { PASS: 'ĐẠT', FAIL: 'KHÔNG ĐẠT', BLOCKED: 'BỊ CHẶN', NOT_MEASURED: 'CHƯA ĐO' }[gate.verdict];
  const soft = report.findings.filter((f) => f.advisory).length;
  console.log(`i18n-check: ${report.findings.length - soft} phát hiện tính nợ · ${soft} chỉ đo · sổ nợ ${debt?.total ?? 0} · mới ${gate.delta.new.length} · dời ${gate.delta.moved} · trả ${gate.delta.retired} — ${label}`);
  return gate.verdict === 'PASS' ? 0 : 1;
}

function cmdDebt(report, debt, gate, policy, file) {
  const init = argv.includes('--init');
  if (init === argv.includes('--shrink')) { console.error('debt cần đúng một trong --init, --shrink'); return 2; }
  if (init && debt?.policy_hash === report.policy_hash) { console.error('đã có sổ nợ cùng chính sách — dùng --shrink; không lập lại để che nợ mới'); return 1; }
  if (!init && gate.verdict !== 'PASS') { console.error(`không thu sổ nợ: ${gate.verdict} — sửa nợ mới trước`); return 1; }
  const d = toDebt(report);
  mkdirSync(join(file, '..'), { recursive: true }); writeFileSync(file, `${JSON.stringify(d, null, 1)}\n`);
  console.log(`đã ghi ${policy.debt}: ${d.total} mục${debt ? ` (trước ${debt.total})` : ' — sổ ban đầu, cần PR có người duyệt'}`);
  return 0;
}

function cmdRecord(report, gate) {
  const run = toRun(report, gate, arg('--env') ?? 'local'); const errs = checkRun(run);
  if (errs.length) { for (const e of errs) console.error(`  ✗ ${e.rule}: ${e.message}`); return 1; }
  const dir = join(LEDGER, run.repo);
  mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, `${run.run_id}.json`), `${JSON.stringify(run, null, 2)}\n`);
  printAreas(report); console.log(`đã ghi ledger/i18n/${run.repo}/${run.run_id}.json: ${run.status} — chạy "board"`);
  return 0;
}

function main() {
  if (argv.includes('--self-test')) { const a = selfTestGate(); const b = selfTestScan(); return a || b ? 1 : 0; }
  const cmd = argv[0];
  if (cmd === 'board') return cmdBoard();
  if (!['measure', 'check', 'debt', 'record'].includes(cmd) || !arg('--repo')) {
    console.error('Dùng: node tools/i18n-check.mjs --self-test | board [--check] | measure|check|debt|record --repo <dir> [--ts <dir>] [--policy <tệp>] [--out <tệp>] [--list] [--all]'); return 2;
  }
  const repo = resolve(arg('--repo')); const pf = arg('--policy') ? resolve(arg('--policy')) : join(repo, 'bizcity.i18n.json');
  if (!existsSync(pf)) { console.error(`thiếu chính sách ${posix(relative(process.cwd(), pf))}`); return cmd === 'check' ? 1 : 2; }
  const policy = json(pf); const pe = validate(SCHEMA, SCHEMA.$defs.policy, policy);
  if (pe.length) { for (const e of pe) console.error(`  ✗ chính sách: ${e}`); return 2; }
  const ts = loadTs(repo, arg('--ts'));
  if (!ts) { console.error('CHƯA ĐO: không tìm thấy TypeScript — cài phụ thuộc của repo hoặc thêm --ts <thư mục>'); return 1; }
  const report = measure(repo, policy, ts);
  if (cmd === 'measure') { printAreas(report); if (arg('--out')) writeFileSync(arg('--out'), `${JSON.stringify(report, null, 1)}\n`); return 0; }
  const file = join(repo, policy.debt); const debt = existsSync(file) ? json(file) : undefined;
  const gate = checkGate({ report, debt });
  if (cmd === 'check') return cmdCheck(report, debt, gate);
  if (cmd === 'debt') return cmdDebt(report, debt, gate, policy, file);
  // Sổ nợ chưa commit là sổ ứng viên: bản ghi bằng chứng không được dựa vào nó để ghi PASS
  const committed = spawnSync('git', ['-C', repo, 'ls-files', '--error-unmatch', policy.debt], { stdio: 'ignore' }).status === 0;
  return cmdRecord(report, committed ? gate : checkGate({ report }));
}

if (process.argv[1] && posix(process.argv[1]).endsWith('tools/i18n-check.mjs')) process.exitCode = main();
