#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-14 10:02 PM Johnny Chu - Chu Hoàng Anh] LINT-01 — OpenSilk Lint (BIZCITY-LINT-v1.md). Danh bạ luật ở schema/lint/registry.json; repo chỉ giữ chính sách `bizcity.lint.json` và sổ nợ.
//   Dùng chung bánh cóc của tools/code-quality-check.mjs và khuôn bizcity_verification_run@1 — không engine, sổ hay thang điểm thứ hai.
//   node tools/lint.mjs --self-test [--ts <dir>] [--require-ts]        # SC-LINT-1 danh bạ + cổng · SC-LINT-2 vector · SC-LINT-3 đệm, phạm vi, lớp semantic
//   node tools/lint.mjs rules [LINT-004]                               # xem luật
//   node tools/lint.mjs check  --repo <dir> [--changed <base>] [--list] [--json] [--strict] [--no-cache]
//   node tools/lint.mjs debt   --repo <dir> --init | --shrink | --rebase LINT-00x   # sổ nợ: lập (cần PR duyệt) / chỉ giảm / lập lại MỘT luật vừa đổi phiên bản
//   node tools/lint.mjs record --repo <dir> [--env local|ci]           # một lượt đủ → ledger/lint/<repo>/ (Evidence Ledger)
//   node tools/lint.mjs board  [--check]                               # sinh / kiểm ledger/lint/BANG-DIEM.md (Lint Scoreboard)
//   node tools/lint.mjs semantic --repo <dir> --changed <base> [--rule LINT-00x] [--alint <tệp chạy>] [--model <tên>] [--send]   # mặc định chỉ lập kế hoạch, KHÔNG gửi mã
// Chung: --ts <thư mục có node_modules/typescript> · --policy <tệp> (repo chưa nhận chuẩn: ledger/lint/policies/).
// Thoát: 0 không có vi phạm bị chặn (luật shadow chỉ cảnh báo) · 1 KHÔNG ĐẠT / BỊ CHẶN / CHƯA ĐO · 2 dùng sai.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { ROOT, validate } from './lib/json-schema.mjs';
import { approvedExceptions, canon, changedFiles, expandPaths, fingerprint, globToRe, matchDebt } from './code-quality-check.mjs';
import { checkRun } from './verification-run-check.mjs';
import { CHECKS, CODE_FILE, copyDigest, HELPERS_VERSION, isTestFile, parseFile, PARTS, tenancyCatalog } from './lib/lint-rules.mjs';
import { parseAlint, planSemantic, runAlint } from './lib/lint-semantic.mjs';

const DIR = join(ROOT, 'schema/lint');
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const SCHEMA = json(join(DIR, 'lint.schema.json'));
export const REGISTRY = json(join(DIR, 'registry.json'));
const RULE = new Map(REGISTRY.rules.map((r) => [r.id, r]));
const LEDGER = join(ROOT, 'ledger/lint');
const RUNNER = 'bizcity-platform/lint';
const VERSION = json(join(ROOT, 'package.json')).version;
const argv = process.argv.slice(2);
const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const sha = (s) => createHash('sha256').update(s).digest('hex');
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const schemaErrors = (def, v) => validate(SCHEMA, SCHEMA.$defs[def], v);

/** Băm phần quyết định PHẠM VI. Phiên bản luật để riêng trong sổ nợ, nên thêm hay sửa một luật không làm mất sổ của luật khác. */
export const policyHash = (p) => sha(canon({ paths: p.paths, exclude: p.exclude, tenancy: p.tenancy ?? null, not_applicable: (p.not_applicable ?? []).map((x) => x.rule).sort() }));
/** Luật đang áp cho repo: trừ luật đã khai không áp dụng (có lý do) và luật đã bỏ. LINT-004 cần `tenancy`. */
export function activeRules(policy) {
  const off = new Set((policy.not_applicable ?? []).map((x) => x.rule));
  return REGISTRY.rules.filter((r) => !off.has(r.id) && r.lifecycle !== 'deprecated');
}

// ── quét ─────────────────────────────────────────────────────────────────────────────────────
function loadTs(repo) {
  for (const d of [arg('--ts'), repo, repo && join(repo, '..', 'open-silk'), process.cwd()].filter(Boolean)) {
    try { return createRequire(join(resolve(d), 'package.json'))('typescript'); } catch { /* thử nơi kế */ }
  }
  return null;
}
function walk(repo, dirs, keep) {
  const out = [];
  const go = (rel) => {
    if (statSync(join(repo, rel)).isDirectory()) { for (const n of readdirSync(join(repo, rel)).sort()) if (!/^(node_modules|dist|dist-release|\.git|coverage|build)$/.test(n)) go(rel === '.' ? n : `${rel}/${n}`); } else if (keep.test(rel)) out.push(rel);
  };
  for (const d of dirs) go(d);
  return [...new Set(out)];
}
/** Khoá đệm của một luật: phiên bản + cách dò của riêng luật đó + phần dùng chung + bản TypeScript (+ danh mục bảng với LINT-004). */
export function ruleKey(rule, tsVersion, tenancy, copies = null) {
  const input = rule.id === 'LINT-004' ? canon(tenancy ?? null) : rule.id === 'LINT-006' ? canon(copies ?? null) : '';
  return sha([rule.id, rule.version, HELPERS_VERSION, parseFile.toString(), PARTS[rule.id].map(String).join('\n'), tsVersion, input].join('\u0000')).slice(0, 24);
}
const cacheFile = (repo) => (existsSync(join(repo, 'node_modules')) ? join(repo, 'node_modules/.cache/opensilk-lint.json') : join(tmpdir(), 'opensilk-lint', `${sha(resolve(repo)).slice(0, 16)}.json`));
const readCache = (file) => { try { return json(file); } catch { return {}; } };

/** Chạy các luật trên danh sách tệp. `cache` (nếu có) được đọc và cập nhật tại chỗ theo tệp × luật. Tệp lỗi cú pháp không vào đệm. */
export function runRules({ ts, files, read, rules, tenancy = null, copies = null, cache = null }) {
  const raw = []; const stats = {}; const hits = { hit: 0, miss: 0 }; let fatal = 0;
  const keys = new Map(rules.map((r) => [r.id, ruleKey(r, ts.version, tenancy, copies)]));
  for (const path of files) {
    const text = read(path); const digest = sha(text).slice(0, 24); const test = isTestFile(path); let c; let bad = false;
    for (const r of rules.filter((x) => (x.scope.files === 'test') === test)) {
      const key = `${digest}:${keys.get(r.id)}`; let res = cache?.[path]?.[r.id];
      if (res?.key === key) hits.hit++;
      else {
        if (!c) { c = parseFile(ts, path, text); if (c.fatal) fatal++; }
        if (c.fatal) { bad = true; break; }
        const own = {}; const lines = text.split(/\r?\n/);
        res = { key, findings: CHECKS[r.id](c, { tenancy, copies, stats: own }).map((f) => ({ ...f, anchor: lines[f.line - 1] ?? '' })), stats: own };
        hits.miss++;
        if (cache) (cache[path] ??= {})[r.id] = res;
      }
      raw.push(...res.findings.map((f) => ({ rule: r.id, path, line: f.line, anchor: f.anchor, message: f.message })));
      for (const [k, v] of Object.entries(res.stats)) stats[k] = (stats[k] ?? 0) + v;
    }
    if (bad && cache) delete cache[path];
  }
  // Dấu vân mượn của LCQ (luật | tệp | dòng nguồn chuẩn hoá | lần xuất hiện) — dời dòng không đổi dấu vân.
  const say = new Map(raw.map((f) => [`${f.rule}|${f.path}|${f.line}`, f.message]));
  const findings = fingerprint(raw).map((f) => ({ fp: f.fp, rule: f.rule, path: f.path, anchor: f.anchor, line: f.line, message: say.get(`${f.rule}|${f.path}|${f.line}`) }));
  return { findings, stats, hits, fatal };
}

/** Đo một repo. `changed` = chỉ tệp đổi; đổi migration ⇒ LINT-004 chạy trên toàn phạm vi vì ranh giới đơn vị của mọi bảng có thể đã đổi. */
export function scan(repo, policy, ts, { changed, useCache = true } = {}) {
  const t0 = Date.now(); const rules = activeRules(policy);
  const ex = policy.exclude.map((g) => new RegExp(globToRe(g)));
  const all = walk(repo, expandPaths(repo, policy.paths), CODE_FILE).filter((f) => !ex.some((r) => r.test(f)));
  // [2026-12-15 03:39 PM Võ Hoàng] LINT-19 — bản chép khai trong copies mà không nằm trong phạm vi quét thì số đo LINT-006 không đủ: chặn, không coi là không lệch (đóng góp)
  const live = new Set(all); const lost = (policy.copies ?? []).map((x) => x.path).filter((p) => !live.has(p));
  let tenancy = null; let sqlDirs = [];
  if (policy.tenancy) {
    sqlDirs = expandPaths(repo, policy.tenancy.migrations);
    tenancy = tenancyCatalog(walk(repo, sqlDirs, /\.sql$/).map((path) => ({ path, text: readFileSync(join(repo, path), 'utf8') })), policy.tenancy.column);
  }
  let pairs = [[rules, all]]; let scope = null;
  if (changed) {
    const diff = changedFiles(repo, changed);
    if (!diff) throw new Error(`không lấy được tệp đổi so với ${changed}`);
    const set = new Set(diff); const files = all.filter((f) => set.has(f));
    const sql = diff.some((f) => /\.sql$/.test(f) && sqlDirs.some((d) => f.startsWith(`${d}/`)));
    const wide = sql ? ['LINT-004'] : [];
    pairs = [[rules.filter((r) => !wide.includes(r.id)), files], [rules.filter((r) => wide.includes(r.id)), all]];
    scope = { base: changed, files: diff, wide };
  }
  const file = cacheFile(repo); const cache = useCache ? readCache(file) : null;
  const parts = pairs.filter(([r]) => r.length).map(([r, files]) => runRules({ ts, files, read: (f) => readFileSync(join(repo, f), 'utf8'), rules: r, tenancy, copies: policy.copies ?? null, cache }));
  if (cache) {
    if (!changed) { const live = new Set(all); for (const k of Object.keys(cache)) if (!live.has(k)) delete cache[k]; }
    mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(cache));
  }
  const sum = (k) => parts.reduce((s, p) => s + p.hits[k], 0);
  const git = (a) => { const r = spawnSync('git', ['-C', repo, ...a], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
  return {
    repo: policy.repo, commit: git(['rev-parse', 'HEAD']), dirty: git(['status', '--porcelain']) !== '', policy_hash: policyHash(policy), rules: Object.fromEntries(rules.map((r) => [r.id, r.version])),
    finished_at: new Date().toISOString(), duration_ms: Date.now() - t0, files: pairs.length === 1 ? all.length : new Set(pairs.flatMap(([r, f]) => (r.length ? f : []))).size,
    tests: all.filter(isTestFile).length, fatal: parts.reduce((s, p) => s + p.fatal, 0), cache: { hit: sum('hit'), miss: sum('miss') }, mutations: Object.assign({}, ...parts.map((p) => p.stats)),
    missing: [...(rules.some((r) => r.id === 'LINT-004') && !tenancy ? ['LINT-004'] : []), ...(rules.some((r) => r.id === 'LINT-006') && lost.length ? ['LINT-006'] : [])], copies_lost: lost, scope, findings: parts.flatMap((p) => p.findings),
  };
}

// ── cổng ─────────────────────────────────────────────────────────────────────────────────────
/**
 * So báo cáo với sổ nợ. PASS = không có vi phạm mới của luật ĐANG CHẶN; vi phạm mới của luật shadow nằm ở `warnings`.
 * FAIL: vi phạm mới của luật chặn, hoặc ngoại lệ sai. BLOCKED: không kết luận được (thiếu sổ, phạm vi lệch, luật đổi phiên bản, tệp lỗi, bật chặn luật chưa được duyệt).
 */
export function checkGate({ policy, report, debt, exceptions, now, strict = false, registry = REGISTRY }) {
  const errors = []; const warnings = []; const delta = { new: [], retired: [], moved: [], excepted: [] };
  const add = (rule, level, message) => errors.push({ rule, level, message });
  const done = () => ({ verdict: !report ? 'NOT_MEASURED' : errors.some((e) => e.level === 'blocked') ? 'BLOCKED' : errors.length ? 'FAIL' : 'PASS', errors, warnings, delta });
  if (!report) { add('R-LINT-6', 'blocked', 'chưa có số đo'); return done(); }
  const life = new Map(registry.rules.map((r) => [r.id, r.lifecycle]));
  for (const id of policy.enforce ?? []) if (!['verified', 'enforced'].includes(life.get(id))) add('R-LINT-5', 'blocked', `${id} đang ở nấc ${life.get(id) ?? 'không có'} — chỉ luật verified / enforced trong danh bạ mới được bật chặn`);
  for (const id of report.missing) add('R-LINT-6', 'blocked', id === 'LINT-006' ? `copies khai tệp không có trong phạm vi quét: ${(report.copies_lost ?? []).join(', ')} — sửa đường dẫn, hoặc bỏ mục chép đã gỡ` : `${id} cần "tenancy" trong chính sách, hoặc khai not_applicable kèm lý do`);
  if (report.fatal) add('R-LINT-6', 'blocked', `${report.fatal} tệp lỗi cú pháp — số đo không đủ`);
  if (!debt) add('R-LINT-6', 'blocked', 'chưa có sổ nợ ban đầu (debt --init rồi mở PR)');
  else {
    for (const m of schemaErrors('debt', debt)) add('schema', 'blocked', `sổ nợ: ${m}`);
    if (debt.policy_hash !== report.policy_hash) add('R-LINT-4', 'blocked', 'phạm vi trong chính sách đổi so với sổ nợ — cần PR đổi chính sách kèm sổ nợ có người duyệt');
    // Luật không có nợ nào trong sổ thì đổi phiên bản không giấu được gì: phát hiện nào cũng là mới. Nhờ vậy app mới dựng từ khuôn không bị chặn khi luật lên bản.
    const owed = new Set((debt.known ?? []).map((d) => d.rule));
    for (const [id, v] of Object.entries(report.rules)) if (owed.has(id) && debt.rules?.[id] !== v) add('R-LINT-4', 'blocked', `${id} đổi phiên bản ${debt.rules?.[id] ?? '—'} → ${v} — chạy debt --rebase ${id}, PR có người duyệt`);
  }
  for (const m of exceptions ? schemaErrors('exceptions', exceptions) : []) add('schema', 'blocked', `ngoại lệ: ${m}`);
  if (errors.length) return done();
  const { ex, bad } = approvedExceptions(exceptions?.exceptions, now);
  for (const m of bad) add('R-LINT-7', 'fail', m);
  const changed = report.scope && new Set(report.scope.files);
  const view = debt.known.filter((d) => d.rule in report.rules && (!changed || changed.has(d.path) || report.scope.wide.includes(d.rule)));
  const { fresh, gone, moved } = matchDebt(report.findings, view);
  delta.retired = gone; delta.moved = moved;
  for (const f of fresh) {
    if (ex.has(f.fp)) { delta.excepted.push(f); continue; }
    delta.new.push(f);
    const text = `${f.rule} ${f.path}:${f.line} ${f.message}`;
    if (strict || (policy.enforce ?? []).includes(f.rule) || life.get(f.rule) === 'enforced') add('R-LINT-3', 'fail', text); else warnings.push({ rule: f.rule, message: text });
  }
  return done();
}

export function toDebt(report, known) {
  const rows = known ?? report.findings.map((f) => ({ fp: f.fp, rule: f.rule, path: f.path, anchor: f.anchor }));
  return {
    _note: 'Sổ nợ OpenSilk Lint (bizcity_lint@1): phát hiện đã biết, CHƯA chắc là lỗi. Chỉ được giảm (debt --shrink); lập lại cần PR có người duyệt.',
    schema: 'bizcity_lint_debt@1', repo: report.repo, policy_hash: report.policy_hash, commit: report.commit, rules: report.rules, known: rows.sort((a, b) => cmp(a.path, b.path) || cmp(a.rule, b.rule) || cmp(a.fp, b.fp)),
  };
}

// ── sổ bằng chứng + bảng điểm ────────────────────────────────────────────────────────────────
/** Nhãn đã rà (ledger/lint/labels/*.json) → số TP / FP theo repo × luật × phiên bản luật. UNSURE không vào mẫu số. */
export function readLabels(dir = join(LEDGER, 'labels')) {
  const out = []; const errors = [];
  for (const f of existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json')).sort() : []) {
    const d = json(join(dir, f)); const bad = schemaErrors('labels', d);
    for (const e of bad) errors.push(`labels/${f}: ${e}`);
    if (!bad.length) { if (new Set(d.labels.map((l) => l.fp)).size !== d.labels.length) errors.push(`labels/${f}: một dấu vân có hai nhãn`); out.push(d); }
  }
  return { labels: out, errors };
}
export function tally(labels, pick) {
  const n = { TP: 0, FP: 0, UNSURE: 0 };
  for (const d of labels) for (const l of d.labels) if (pick(d, l)) n[l.verdict]++;
  return { ...n, precision: n.TP + n.FP ? n.TP / (n.TP + n.FP) : null };
}

export function toRun(report, gate, env = 'local') {
  if (report.scope) throw new Error('lượt chỉ tệp đổi không vào sổ tập trung — cần quét đủ');
  const started = new Date(Date.parse(report.finished_at) - report.duration_ms).toISOString();
  const m = (key, value, direction = 'lower', unit = 'count') => ({ key, value, unit, direction });
  const status = { PASS: 'PASS', FAIL: 'FAIL', BLOCKED: 'BLOCKED', NOT_MEASURED: 'UNKNOWN' }[gate.verdict]; const first = gate.errors[0];
  const by = (id) => report.findings.filter((f) => f.rule === id).length; const fresh = (id) => gate.delta.new.filter((f) => f.rule === id).length;
  return {
    schema: 'bizcity_verification_run@1', run_id: `${started.replace(/[-:.]/g, '')}-${sha(`${report.repo}|${report.commit}|${report.finished_at}`).slice(0, 16)}`, repo: report.repo, app_id: null,
    scope: { mode: 'full', name: 'lint', checks: Object.entries(report.rules).map(([id, v]) => `${id}@${v}`), filter: null }, kind: 'checker', runner: RUNNER, runner_version: VERSION,
    source: { commit: report.commit, dirty: report.dirty, source_digest: null, lock_digest: null, artifact_digest: null, core_version: null, app_version: null },
    recipe: { command: ['node', 'bizcity-platform/tools/lint.mjs', 'record', '--repo', '.'], config_digest: `sha256:${report.policy_hash}`, test_digest: null, fixture_digest: null, missing: ['source_digest', 'lock_digest'] },
    environment: { type: env, os: process.platform, arch: process.arch, runtime: `node ${process.versions.node}`, db_engine: null, db_version: null, profile: null, machine_class: null, workload: null },
    started_at: started, finished_at: report.finished_at, duration_ms: report.duration_ms, status, exit_code: status === 'PASS' ? 0 : 1,
    reason: status === 'PASS' ? null : { code: debtMissing(gate) ? 'LINT_NO_BASELINE' : status === 'FAIL' ? 'LINT_NEW_VIOLATION' : 'LINT_BLOCKED', message: `${first.rule}: ${first.message}`.slice(0, 300) }, counts: null,
    metrics: [
      m('lint.files', report.files, 'higher'), m('lint.findings', report.findings.length), m('lint.new', gate.delta.new.length), m('lint.retired', gate.delta.retired.length, 'higher'), m('lint.excepted', gate.delta.excepted.length),
      m('lint.cache.hit', report.cache.hit, 'higher'), m('lint.cache.miss', report.cache.miss), m('lint.semantic.calls', 0), m('lint.semantic.tokens', 0),
      ...Object.keys(report.rules).flatMap((id) => [m(`lint.${id}.findings`, by(id)), m(`lint.${id}.new`, fresh(id))]),
      ...Object.keys(report.mutations).sort().map((k) => m(`lint.LINT-004.${k}`, report.mutations[k], 'bounded')),
    ],
    artifacts: [], relations: { parent_run_id: null, retry_of: null, comparison_run_id: null, supersedes: null, failure_refs: [], capability_refs: [] },
    provenance: { type: 'machine', tool: RUNNER, tool_version: VERSION, ci_run_ref: null },
  };
}
const debtMissing = (gate) => gate.errors.some((e) => e.message.startsWith('chưa có sổ nợ'));

function readRuns(dir) {
  const runs = []; const errors = [];
  const repos = existsSync(dir) ? readdirSync(dir).filter((n) => !['policies', 'labels'].includes(n) && statSync(join(dir, n)).isDirectory()).sort() : [];
  for (const repo of repos) for (const f of readdirSync(join(dir, repo)).filter((n) => n.endsWith('.json')).sort()) {
    const r = json(join(dir, repo, f));
    for (const e of checkRun(r)) errors.push(`${repo}/${f}: ${e.rule} ${e.message}`);
    if (r.runner !== RUNNER || r.repo !== repo || `${r.run_id}.json` !== f) errors.push(`${repo}/${f}: sai runner, repo hoặc tên tệp`);
    runs.push(r);
  }
  return { runs, errors };
}

/** Lint Scoreboard, tất định: lượt mới nhất mỗi repo, rồi số theo luật. Chưa đủ dữ liệu thì ghi "chưa đo", không suy ra 0 hay 100 %. */
export function renderBoard(runs, labels) {
  const by = {}; for (const r of [...runs].sort((a, b) => cmp(a.run_id, b.run_id))) (by[r.repo] ??= []).push(r);
  const repos = Object.keys(by).sort(); const v = (r, k) => r?.metrics.find((x) => x.key === k)?.value ?? null;
  const pct = (x) => (x == null ? 'chưa đo' : `${Math.round(x * 100)} %`);
  const out = ['# Lint Scoreboard — sổ tập trung', '',
    '<!-- Tệp SINH bởi `node tools/lint.mjs board` từ ledger/lint/. Không sửa tay; npm test chạy board --check. -->', '',
    'Một nhóm chỉ số của bảng điểm chất lượng, theo chuẩn [`bizcity_lint@1`](../../docs/standard/BIZCITY-LINT-v1.md) §8. "Phát hiện" là nghi vấn máy tìm thấy, chưa chắc là lỗi. Độ chính xác chỉ tính trên nhãn đã rà.', '',
    '## Theo repo (lượt mới nhất)', '', '| Repo | Ngày (số lượt) | Commit | Cổng | Tệp | Phát hiện | Mới | Đã trả | Đệm trúng | Thời gian | Gọi model | Token |', '|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|'];
  for (const repo of repos) {
    const r = by[repo].at(-1); const hit = v(r, 'lint.cache.hit'); const miss = v(r, 'lint.cache.miss');
    const gate = r.reason?.code === 'LINT_NO_BASELINE' ? 'chưa có sổ nợ' : r.status === 'PASS' ? 'không có vi phạm bị chặn' : r.status;
    out.push(`| ${repo} | ${r.started_at.slice(0, 10)} (${by[repo].length}) | ${r.source.commit?.slice(0, 8) ?? '—'}${r.source.dirty ? ' + sửa' : ''} | ${gate} | ${v(r, 'lint.files')} | ${v(r, 'lint.findings')} | ${r.reason?.code === 'LINT_NO_BASELINE' ? '—' : v(r, 'lint.new')} | ${v(r, 'lint.retired')} | ${pct(hit + miss ? hit / (hit + miss) : null)} | ${(r.duration_ms / 1000).toFixed(1)} s | ${v(r, 'lint.semantic.calls')} | ${v(r, 'lint.semantic.tokens')} |`);
  }
  out.push('', '## Theo luật', '', `| Luật | Phiên bản | Nấc | ${repos.join(' | ')} | Đúng | Nhầm | Chưa rõ | Độ chính xác (hiệu chỉnh) | Độ chính xác (giữ riêng) |`, `|---|---|---|${repos.map(() => '---:|').join('')}---:|---:|---:|---:|---:|`);
  for (const r of REGISTRY.rules) {
    const own = (d, l) => l.rule === r.id && l.rule_version === r.version; const t = tally(labels, own); const set = (s) => tally(labels, (d, l) => d.set === s && own(d, l)).precision;
    out.push(`| ${r.id} ${r.title} | ${r.version} | ${r.lifecycle} | ${repos.map((x) => v(by[x].at(-1), `lint.${r.id}.findings`) ?? 'không áp dụng').join(' | ')} | ${t.TP} | ${t.FP} | ${t.UNSURE} | ${pct(set('calibration'))} | ${pct(set('holdout'))} |`);
  }
  const mut = ['predicate', 'rls_only', 'guarded', 'global_table', 'unknown_table', 'finding'];
  out.push('', '## LINT-004: lệnh sửa / xoá được bảo vệ bằng gì', '', '| Repo | Điều kiện đơn vị | Chỉ RLS | Rào trước đó | Bảng chung | Bảng chưa biết | Phát hiện |', '|---|---:|---:|---:|---:|---:|---:|');
  for (const repo of repos) out.push(`| ${repo} | ${mut.map((k) => v(by[repo].at(-1), `lint.LINT-004.${k}`) ?? 0).join(' | ')} |`);
  const ind = labels.filter((d) => d.reviewer.independent).length;
  out.push('', '## Chưa đo', '',
    '- **Recall, F1 trên mã thật:** cần tập có nhãn đủ cả chỗ bị bỏ sót, do người độc lập gán.',
    `- **Người rà độc lập:** ${ind} / ${labels.length} tệp nhãn. Nhãn do người viết luật gán thì chưa đủ để nâng nấc.`,
    '- **Lớp semantic:** chưa gọi model lần nào; 0 token là vì chưa chạy, không phải vì tiết kiệm.',
    '- **Tái diễn, tái sử dụng đã kiểm chứng, lợi ích ròng, chi phí mỗi phát hiện đúng:** cần PR sửa thật và thời gian rà; chưa có mẫu.');
  return `${out.join('\n')}\n`;
}

// ── tự kiểm ──────────────────────────────────────────────────────────────────────────────────
const report1 = (bad, title) => { for (const b of bad) console.log(`  ✗ ${b}`); console.log(`${title} — ${bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); return bad.length; };
const vectorsOf = (r) => json(join(DIR, r.vectors));

function selfTestRegistry() {
  const bad = schemaErrors('registry', REGISTRY); const ids = REGISTRY.rules.map((r) => r.id);
  if (new Set([...ids, ...REGISTRY.rules.flatMap((r) => r.aliases)]).size !== ids.length + REGISTRY.rules.flatMap((r) => r.aliases).length) bad.push('mã luật hoặc bí danh trùng');
  for (const r of REGISTRY.rules) {
    if (!CHECKS[r.id] || !PARTS[r.id]) bad.push(`${r.id}: danh bạ có, bộ dò không có`);
    const v = vectorsOf(r); bad.push(...schemaErrors('vectors', v).map((e) => `${r.id} vector: ${e}`));
    const n = (k, s) => v.cases.filter((x) => x.kind === k && (!s || x.set === s)).length;
    if (v.rule !== r.id || n('bad') < 2 || n('good') < 3 || !n('bad', 'holdout') || !n('good', 'holdout')) bad.push(`${r.id}: cần ≥ 2 ca xấu, ≥ 3 ca tốt, và mỗi loại ≥ 1 ca giữ riêng`);
    for (const x of v.cases) if ((x.kind === 'bad') !== (x.expect.length > 0)) bad.push(`${r.id} ${x.id}: ca xấu phải có dòng báo, ca khác thì không`);
  }
  for (const id of Object.keys(CHECKS)) if (!RULE.has(id)) bad.push(`${id}: bộ dò có, danh bạ không có`);
  // Cổng
  const F = (path, rule, anchor, line = 1) => ({ ...fingerprint([{ path, rule, anchor, line }])[0], message: 'x' });
  const policy = { schema: 'bizcity_lint_policy@1', repo: 'demo', policy_version: '1', paths: ['src'], exclude: [], debt: 'no.json' };
  const a = F('src/a.ts', 'LINT-002', 'body: x'); const b = F('src/b.ts', 'LINT-004', 'del'); const n1 = F('src/c.ts', 'LINT-004', 'moi');
  const base = { repo: 'demo', commit: null, policy_hash: policyHash(policy), rules: Object.fromEntries(REGISTRY.rules.map((r) => [r.id, r.version])), fatal: 0, missing: [], scope: null, findings: [a, b] };
  const debt = toDebt(base); const now = '2026-12-14T00:00:00Z'; const w = (o) => ({ ...base, ...o });
  const reg = (lifecycle) => ({ rules: REGISTRY.rules.map((r) => (r.id === 'LINT-004' ? { ...r, lifecycle } : r)) });
  const exc = (o) => ({ schema: 'bizcity_lint_exceptions@1', exceptions: [{ id: 'LINT-EX-0001', fp: n1.fp, rule: 'LINT-004', reason: 'việc hệ thống xuyên đơn vị', owner: 'Dev A', approver: 'Dev B', created_at: '2026-12-10T00:00:00Z', expires_at: '2026-12-30T00:00:00Z', ...o }] });
  const on = { ...policy, enforce: ['LINT-004'] }; const more = w({ findings: [a, b, n1] });
  const cases = [
    ['không đổi', { policy, report: base, debt }, 'PASS', 0],
    ['dời dòng', { policy, report: w({ findings: [{ ...a, line: 90 }, b] }), debt }, 'PASS', 0],
    ['dời tệp', { policy, report: w({ findings: [a, F('src/z.ts', 'LINT-004', 'del')] }), debt }, 'PASS', 0],
    ['mới, luật shadow ⇒ cảnh báo', { policy, report: more, debt }, 'PASS', 1],
    ['sửa một, thêm một ⇒ vẫn thấy cái mới', { policy, report: w({ findings: [b, F('src/a.ts', 'LINT-005', 'mo ta')] }), debt }, 'PASS', 1],
    ['mới, --strict', { policy, report: more, debt, strict: true }, 'FAIL', 0],
    ['bật chặn luật còn shadow', { policy: on, report: more, debt }, 'BLOCKED', 0],
    ['bật chặn luật đã verified', { policy: on, report: more, debt, registry: reg('verified') }, 'FAIL', 0],
    ['luật verified, không có vi phạm mới', { policy: on, report: base, debt, registry: reg('verified') }, 'PASS', 0],
    ['ngoại lệ còn hạn', { policy: on, report: more, debt, registry: reg('verified'), exceptions: exc({}) }, 'PASS', 0],
    ['ngoại lệ hết hạn', { policy, report: more, debt, exceptions: exc({ expires_at: '2026-12-13T00:00:00Z' }) }, 'FAIL', 1],
    ['ngoại lệ tự duyệt', { policy, report: more, debt, exceptions: exc({ approver: 'Dev A' }) }, 'FAIL', 1],
    ['thiếu sổ nợ', { policy, report: base }, 'BLOCKED', 0],
    ['phạm vi đổi', { policy, report: w({ policy_hash: 'b'.repeat(64) }), debt }, 'BLOCKED', 0],
    ['luật đổi phiên bản', { policy, report: w({ rules: { ...base.rules, 'LINT-002': '9.0.0' } }), debt }, 'BLOCKED', 0],
    ['luật đổi phiên bản nhưng không có nợ ⇒ không chặn, phát hiện vẫn là mới', { policy, report: w({ rules: { ...base.rules, 'LINT-005': '9.0.0' }, findings: [a, b, F('src/d.ts', 'LINT-005', 'mo ta')] }), debt }, 'PASS', 1],
    ['tệp lỗi cú pháp', { policy, report: w({ fatal: 1 }), debt }, 'BLOCKED', 0],
    ['LINT-004 thiếu tenancy', { policy, report: w({ missing: ['LINT-004'] }), debt }, 'BLOCKED', 0],
    ['chỉ tệp đổi: nợ tệp khác không tính đã trả', { policy, report: w({ scope: { base: 'x', files: ['src/a.ts'], wide: [] }, findings: [a] }), debt }, 'PASS', 0, (r) => r.delta.retired.length === 0],
    ['chưa đo', { policy, debt }, 'NOT_MEASURED', 0],
  ];
  const miss = (gate) => cases.filter(([, i, want, warn, also]) => { const r = gate({ now, ...i }); return r.verdict !== want || r.warnings.length !== warn || (also && !also(r)); }).map(([n, i, want]) => `${n}: cần ${want}, ra ${gate({ now, ...i }).verdict}`);
  bad.push(...miss(checkGate));
  const patch = (f) => (i) => checkGate(f(i)); const okIf = (v) => (i) => { const r = checkGate(i); return r.verdict === v ? { ...r, verdict: 'PASS' } : r; };
  const mutants = {
    'bỏ chặn khi luật chưa được duyệt': patch((i) => ({ ...i, registry: { rules: (i.registry ?? REGISTRY).rules.map((r) => ({ ...r, lifecycle: r.lifecycle === 'shadow' ? 'verified' : r.lifecycle })) } })),
    'BỊ CHẶN coi là đạt': okIf('BLOCKED'), 'KHÔNG ĐẠT coi là đạt': okIf('FAIL'), 'CHƯA ĐO coi là đạt': okIf('NOT_MEASURED'),
    'nuốt cảnh báo': (i) => ({ ...checkGate(i), warnings: [] }),
    'bỏ qua phiên bản luật': patch((i) => ({ ...i, debt: i.debt && i.report && { ...i.debt, rules: i.report.rules } })),
    'tệp đổi so cả sổ nợ': patch((i) => ({ ...i, report: i.report && { ...i.report, scope: null } })),
    'bỏ ngoại lệ': patch((i) => ({ ...i, exceptions: undefined })),
  };
  for (const [n, m] of Object.entries(mutants)) if (!miss(m).length) bad.push(`đột biến sống sót: ${n}`);
  const rep = { ...base, commit: 'a'.repeat(40), dirty: false, finished_at: '2026-12-14T10:00:00.000Z', duration_ms: 5, files: 2, cache: { hit: 0, miss: 2 }, mutations: { finding: 1 } };
  for (const [g, want] of [[checkGate({ policy, report: base, debt, now }), 'PASS'], [checkGate({ policy, report: base, now }), 'BLOCKED'], [checkGate({ policy, report: more, debt, now, strict: true }), 'FAIL']]) {
    const r = toRun(rep, g); if (r.status !== want) bad.push(`record: cần ${want}, ra ${r.status}`); for (const e of checkRun(r)) bad.push(`record ${want}: ${e.rule} ${e.message}`);
  }
  return report1(bad, `SC-LINT-1 danh bạ ${ids.length} luật, cổng ${cases.length} ca, ${Object.keys(mutants).length} đột biến, 3 bản ghi`);
}

/** Ranh giới đơn vị dùng cho vector LINT-004. */
const DEMO_SQL = "CREATE TABLE notes (id bigint PRIMARY KEY, tenant_id bigint NOT NULL, status text);\nCREATE TABLE folders (id bigint, tenant_id bigint NOT NULL);\nCREATE TABLE assets (id bigint, tenant_id bigint NOT NULL);\nALTER TABLE ONLY public.assets FORCE ROW LEVEL SECURITY;\nCREATE TABLE currencies (code text);";
const SHIFTS = 'CREATE TABLE shifts (id bigint, tenant_id bigint);';
const demoTenancy = () => tenancyCatalog([{ path: 'a.sql', text: DEMO_SQL }, { path: 'modules/pos/migrations/1.sql', text: SHIFTS }, { path: 'modules/crm/migrations/1.sql', text: `${SHIFTS} ALTER TABLE shifts FORCE ROW LEVEL SECURITY;` }], 'tenant_id');

/** Bản chép đã duyệt dùng cho vector LINT-006: dấu băm đúng nội dung các ca tốt. */
const DEMO_COPIES = [
  { path: 'src/components/DataGrid.tsx', core: '@bizcity/web-shell/data-grid', digest: 'sha256:566d131afbf8b954a86f77c15f80c4fc7bf24c4bdca74bacef658e8bf4883784' },
  { path: 'src/lib/format.ts', core: '@bizcity/web-shell/format', digest: 'sha256:3b376abf43d8cb3f696d70fd6077ff75824627b67025782711cbb1b00bb53e5c' },
  { path: 'src/layout/Shell.tsx', core: '@bizcity/web-shell/shell', digest: 'sha256:37ceecc670fc1cfb9d5cf129e5f858af0dd7658770b306865090595c3b0f624f' },
];

function selfTestVectors(ts) {
  const bad = []; let n = 0; let deferred = 0; const tenancy = demoTenancy(); const copies = DEMO_COPIES;
  const run = (r, x, checks = CHECKS) => checks[r.id](parseFile(ts, x.path, x.lines.join('\n')), { tenancy, copies }).map((f) => f.line);
  const diff = (checks) => REGISTRY.rules.flatMap((r) => vectorsOf(r).cases.filter((x) => canon(run(r, x, checks)) !== canon(x.expect)).map((x) => `${r.id} ${x.id}: cần dòng ${x.expect}, ra ${run(r, x, checks)}`));
  for (const r of REGISTRY.rules) for (const x of vectorsOf(r).cases) {
    n++; if (x.kind === 'semantic-bad') deferred++;
    if (isTestFile(x.path) !== (r.scope.files === 'test')) bad.push(`${r.id} ${x.id}: đường dẫn ngoài phạm vi của luật`);
  }
  bad.push(...diff(CHECKS));
  for (const r of REGISTRY.rules) {
    if (!diff({ ...CHECKS, [r.id]: () => [] }).length) bad.push(`đột biến sống sót: ${r.id} không báo gì`);
    if (!diff({ ...CHECKS, [r.id]: (c) => [{ line: 1, message: c.path }] }).length) bad.push(`đột biến sống sót: ${r.id} báo mọi tệp`);
  }
  const cat = tenancyCatalog([{ path: '1', text: `${DEMO_SQL}\nALTER TABLE folders RENAME TO bins;` }, { path: '2', text: "DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['bins'] LOOP EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t); END LOOP; END $$;\nALTER TABLE assets NO FORCE ROW LEVEL SECURITY; ALTER TABLE currencies ADD COLUMN IF NOT EXISTS tenant_id bigint; DROP TABLE IF EXISTS notes;" }], 'tenant_id');
  if (canon([cat.owned, cat.rls, cat.tables]) !== canon([['assets', 'bins', 'currencies'], ['bins'], ['assets', 'bins', 'currencies']])) bad.push(`danh mục bảng sai: ${canon(cat)}`);
  // Vì sao cần LINT-001: cố ý làm sai mã thật — phép so tự chứng minh vẫn xanh, phép so độc lập đỏ.
  const good = (i) => i.net * i.rate; const broken = (i) => i.net + i.rate; const i = { net: 1_000_000, rate: 0.1 };
  const selfProving = (f) => f(i) === f(i); const independent = (f) => f(i) === 100_000;
  if (!(selfProving(good) && independent(good) && selfProving(broken) && !independent(broken))) bad.push('minh hoạ LINT-001: phép so độc lập phải bắt được mã sai, phép so tự chứng minh thì không');
  return report1(bad, `SC-LINT-2 bộ dò: ${n} vector (${deferred} ca chỉ lớp semantic thấy được, CHƯA chạy), ${REGISTRY.rules.length * 2} đột biến (TypeScript ${ts.version})`);
}

function selfTestCache(ts) {
  const bad = []; const tenancy = demoTenancy(); const rules = REGISTRY.rules; const cache = {};
  const src = { 'src/a.ts': "await db.deleteFrom('notes').where('id', '=', id).execute();", 'src/b.ts': "const s = z.string().describe('documentId');", 'test/c.test.ts': "test('x', () => { expect(f(1)).toEqual(f(1)); });" };
  const go = (o = {}) => runRules({ ts, files: Object.keys(src), read: (f) => src[f], rules, tenancy, cache, ...o });
  const eq = (name, r, hit, miss) => { if (r.hits.hit !== hit || r.hits.miss !== miss) bad.push(`đệm ${name}: cần ${hit}/${miss}, ra ${r.hits.hit}/${r.hits.miss}`); };
  const cold = go(); eq('nguội', cold, 0, 11);
  const warm = go(); eq('ấm', warm, 11, 0); if (canon(cold.findings) !== canon(warm.findings) || canon(cold.stats) !== canon(warm.stats) || cold.findings.length !== 3) bad.push('đệm ấm ra kết quả khác đệm nguội');
  eq('sửa một luật', go({ rules: rules.map((r) => (r.id === 'LINT-005' ? { ...r, version: '0.1.1' } : r)) }), 9, 2); go();
  src['src/b.ts'] += '\n'; eq('sửa một tệp', go(), 6, 5);
  const rls = go({ tenancy: { ...tenancy, rls: ['assets', 'notes'] } }); eq('đổi RLS', rls, 9, 2); if (rls.findings.some((f) => f.rule === 'LINT-004')) bad.push('bảng vừa ép RLS mà vẫn báo'); go();
  // LINT-006: khai bản chép ⇒ chỉ đệm của LINT-006 mất; sửa tệp đã chép ⇒ báo; ghi digest mới (lệch đã duyệt) ⇒ hết báo.
  const pin = [{ path: 'src/b.ts', core: '@bizcity/demo', digest: copyDigest(src['src/b.ts']) }];
  const same = go({ copies: pin }); eq('khai bản chép', same, 9, 2); if (same.findings.some((f) => f.rule === 'LINT-006')) bad.push('bản chép đúng dấu băm mà vẫn báo');
  src['src/b.ts'] += '// sửa riêng\n'; const drift = go({ copies: pin }).findings.filter((f) => f.rule === 'LINT-006');
  if (drift.length !== 1 || drift[0].path !== 'src/b.ts') bad.push(`sửa tệp đã chép phải báo đúng một lần, ra ${drift.length}`);
  if (go({ copies: [{ ...pin[0], digest: copyDigest(src['src/b.ts']) }] }).findings.some((f) => f.rule === 'LINT-006')) bad.push('ghi digest mới (lệch đã duyệt) mà vẫn báo');
  if (go({ copies: [{ ...pin[0], digest: copyDigest(src['src/b.ts'].replace(/\n/g, '\r\n')) }] }).findings.some((f) => f.rule === 'LINT-006')) bad.push('chỉ đổi xuống dòng mà báo lệch');
  go();
  src['src/b.ts'] = 'const = ;'; const broken = go(); if (broken.fatal !== 1 || cache['src/b.ts']) bad.push('tệp lỗi cú pháp phải đếm fatal và không vào đệm');
  if (go().fatal !== 1) bad.push('lượt sau của tệp lỗi không được coi là đạt');
  // Lớp semantic: không cho gửi ⇒ không gọi; vượt hạn mức, có bí mật ⇒ chặn trước khi gọi.
  const p = { allow_send: true, max_calls: 10, max_input_tokens: 10_000 }; const files = [{ path: 'src/a.ts', text: 'x' }];
  const want = [['không khai', planSemantic({ files, rules, isTestFile }), 'NOT_RUN'], ['chưa cho gửi', planSemantic({ policy: { ...p, allow_send: false }, files, rules, isTestFile }), 'NOT_RUN'], ['đủ điều kiện', planSemantic({ policy: p, files, rules, isTestFile }), 'READY'],
    ['vượt số lượt', planSemantic({ policy: { ...p, max_calls: 3 }, files, rules, isTestFile }), 'BLOCKED'], ['vượt token', planSemantic({ policy: { ...p, max_input_tokens: 1000 }, files: [{ path: 'src/a.ts', text: 'y'.repeat(9000) }], rules, isTestFile }), 'BLOCKED'],
    ['có bí mật', planSemantic({ policy: p, files: [{ path: 'src/a.ts', text: `const key = "sk-${'a1B2'.repeat(8)}";` }], rules, isTestFile }), 'BLOCKED']];
  for (const [n, r, s] of want) if (r.status !== s) bad.push(`semantic ${n}: cần ${s}, ra ${r.status}`);
  const out = parseAlint({ diagnostics: [{ ruleId: 'opensilk/no-unscoped-resource-mutation', filePath: 'src/a.ts', loc: { start: { line: 4 } }, message: 'm', confidence: 'low' }], execution: { planned: 4, completed: 3, cached: 1, failed: 0 }, usage: { inputTokens: 10, outputTokens: 2 } }, rules);
  if (out.status !== 'COMPLETED' || out.findings[0]?.rule !== 'LINT-004' || out.findings[0].status !== 'needs_review' || out.calls !== 3) bad.push(`đọc kết quả ALint sai: ${JSON.stringify(out)}`);
  if (parseAlint({ diagnostics: [], execution: { planned: 4, completed: 3, cached: 0, failed: 1 } }, rules).status !== 'PARTIAL') bad.push('lượt ALint có việc hỏng phải là PARTIAL');
  return report1(bad, 'SC-LINT-3 đệm theo tệp × luật, lớp semantic đóng mặc định');
}

// ── dòng lệnh ────────────────────────────────────────────────────────────────────────────────
function cmdBoard() {
  const { runs, errors } = readRuns(LEDGER); const l = readLabels(); errors.push(...l.errors);
  const file = join(LEDGER, 'BANG-DIEM.md'); const text = renderBoard(runs, l.labels);
  for (const e of errors) console.log(`  ✗ ${e}`);
  if (!argv.includes('--check')) { if (errors.length) return 1; writeFileSync(file, text); console.log(`đã ghi ledger/lint/BANG-DIEM.md: ${runs.length} lượt`); return 0; }
  const stale = !existsSync(file) || readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== text;
  if (stale) console.log('  ✗ BANG-DIEM.md lệch bản sinh — chạy: node tools/lint.mjs board');
  console.log(`SC-LINT-4 Lint Scoreboard: ${runs.length} lượt, ${l.labels.length} tệp nhãn — ${errors.length || stale ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
  return errors.length || stale ? 1 : 0;
}

function cmdCheck(report, debt, gate) {
  if (argv.includes('--json')) {
    console.log(JSON.stringify({ verdict: gate.verdict, commit: report.commit, duration_ms: report.duration_ms, cache: report.cache, mutations: report.mutations, errors: gate.errors, new: gate.delta.new.length, semantic: 'NOT_RUN',
      diagnostics: (argv.includes('--list') ? report.findings : gate.delta.new).map((f) => ({ ruleId: f.rule, ruleVersion: report.rules[f.rule], severity: RULE.get(f.rule).severity, status: 'needs_review', file: f.path, line: f.line, message: f.message, evidenceRef: `fp:${f.fp}`, suggestion: RULE.get(f.rule).remediation })) }, null, 2));
    return gate.verdict === 'PASS' ? 0 : 1;
  }
  if (argv.includes('--list')) for (const f of report.findings) console.log(`${f.rule} ${f.fp} ${f.path}:${f.line} ${f.message}`);
  for (const e of gate.errors.slice(0, 30)) console.log(`  ${e.level === 'blocked' ? '⛔' : '✗'} ${e.rule}: ${e.message}`);
  for (const w of gate.warnings.slice(0, 30)) console.log(`  ⚠ ${w.message}`);
  const more = Math.max(0, gate.errors.length - 30) + Math.max(0, gate.warnings.length - 30); if (more) console.log(`  … và ${more} dòng nữa (--list)`);
  for (const id of [...new Set(gate.delta.new.map((f) => f.rule))].sort()) console.log(`  Cách sửa ${id}: ${RULE.get(id).remediation}`);
  if (gate.delta.retired.length) console.log(`  ↓ đã trả ${gate.delta.retired.length} — chạy "debt --shrink"`);
  const label = { PASS: gate.warnings.length ? 'CÓ CẢNH BÁO, KHÔNG CHẶN' : 'KHÔNG CÓ VI PHẠM MỚI', FAIL: 'KHÔNG ĐẠT', BLOCKED: 'BỊ CHẶN', NOT_MEASURED: 'CHƯA ĐO' }[gate.verdict];
  console.log(`lint: ${report.files} tệp · ${report.findings.length} phát hiện · sổ nợ ${debt?.known.length ?? 0} · mới ${gate.delta.new.length} · dời ${gate.delta.moved.length} · trả ${gate.delta.retired.length} ${report.mutations.unknown_table ? ` · ${report.mutations.unknown_table} lệnh ghi trên bảng chưa biết (không kết luận được)` : ''} · đệm ${report.cache.hit}/${report.cache.hit + report.cache.miss} · ${report.duration_ms} ms · semantic CHƯA CHẠY — ${label}`);
  return gate.verdict === 'PASS' ? 0 : 1;
}

function cmdDebt(report, debt, gate, file) {
  const write = (d, note) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, `${JSON.stringify(d, null, 1)}\n`); console.log(`đã ghi sổ nợ: ${d.known.length} mục — ${note}`); return 0; };
  if (report.scope || report.fatal || report.missing.length) { console.error('sổ nợ chỉ lập từ lượt quét đủ, không tệp lỗi, đủ chính sách'); return 1; }
  const id = arg('--rebase');
  if (argv.includes('--init')) {
    if (debt?.policy_hash === report.policy_hash) { console.error('đã có sổ nợ cùng phạm vi — dùng --shrink, hoặc --rebase <luật> khi luật đổi phiên bản'); return 1; }
    return write(toDebt(report), 'sổ ban đầu, cần PR có người duyệt');
  }
  if (id) {
    if (!debt || debt.rules[id] === report.rules[id] || !report.rules[id]) { console.error(`${id}: chỉ lập lại khi luật đổi phiên bản — không dùng để xoá nợ`); return 1; }
    const mine = toDebt(report).known.filter((d) => d.rule === id); const before = debt.known.filter((d) => d.rule === id).length;
    return write({ ...toDebt(report, [...debt.known.filter((d) => d.rule !== id), ...mine]), rules: { ...debt.rules, [id]: report.rules[id] } }, `${id}: ${before} → ${mine.length}, cần PR có người duyệt`);
  }
  if (!argv.includes('--shrink')) { console.error('debt cần --init, --shrink hoặc --rebase <luật>'); return 2; }
  if (gate.verdict === 'BLOCKED' || gate.delta.new.length) { console.error('không thu sổ nợ: đang bị chặn hoặc còn vi phạm mới'); return 1; }
  const to = new Map(gate.delta.moved.map((m) => [m.from, m.to])); const gone = new Set(gate.delta.retired.map((d) => d.fp)); const now = new Map(report.findings.map((f) => [f.fp, f]));
  const known = debt.known.filter((d) => !gone.has(d.fp)).map((d) => { const f = now.get(to.get(d.fp) ?? d.fp); return f ? { fp: f.fp, rule: f.rule, path: f.path, anchor: f.anchor } : d; });
  return write(toDebt(report, known), `trước ${debt.known.length}`);
}

async function cmdSemantic(repo, policy) {
  const base = arg('--changed'); const only = arg('--rule');
  if (!base) { console.error('semantic luôn cần --changed <base>; không quét cả kho bằng model'); return 2; }
  const diff = changedFiles(repo, base); if (!diff) { console.error(`không lấy được tệp đổi so với ${base}`); return 1; }
  const ex = policy.exclude.map((g) => new RegExp(globToRe(g))); const inScope = new Set(walk(repo, expandPaths(repo, policy.paths), CODE_FILE));
  const files = diff.filter((f) => inScope.has(f) && !ex.some((r) => r.test(f))).map((path) => ({ path, text: readFileSync(join(repo, path), 'utf8') }));
  const rules = activeRules(policy).filter((r) => !only || r.id === only);
  const plan = planSemantic({ policy: policy.semantic, files, rules, isTestFile });
  console.log(`semantic: ${files.length} tệp · ${plan.calls} lượt · ước ${plan.tokens} token đầu vào — ${plan.status}${plan.reason ? ` (${plan.reason})` : ''}`);
  if (plan.status === 'BLOCKED') return 1;
  if (plan.status !== 'READY' || !argv.includes('--send')) { console.log('NOT_RUN: chưa gửi gì ra ngoài. Đây không phải kết quả đạt.'); return 0; }
  const out = await runAlint({ bin: arg('--alint'), model: arg('--model'), stage: join(tmpdir(), 'opensilk-lint', `${sha(resolve(repo)).slice(0, 16)}-alint`), files, policy: policy.semantic, plan, rules });
  for (const f of out.findings) console.log(`  ⚠ ${f.rule} ${f.path}:${f.line} [${f.confidence}] ${f.message}`);
  console.log(`semantic: ${out.status} · ${out.findings.length} nghi vấn cần người rà · ${out.calls ?? 0} lượt gọi · đệm ${out.cached ?? 0} · token ${out.input_tokens ?? '?'} vào / ${out.output_tokens ?? '?'} ra${out.reason ? ` · ${out.reason}` : ''}`);
  return out.status === 'COMPLETED' ? 0 : 1;
}

async function main() {
  if (argv.includes('--self-test')) {
    const a = selfTestRegistry(); const ts = loadTs(ROOT);
    if (!ts) { console.log(`SC-LINT-2, SC-LINT-3 — SKIP (không có TypeScript: thêm --ts <repo có node_modules/typescript>); SKIP không phải ĐẠT`); return a || argv.includes('--require-ts') ? 1 : 0; }
    const b = selfTestVectors(ts); return a + b + selfTestCache(ts) ? 1 : 0;
  }
  const cmd = argv[0];
  if (cmd === 'board') return cmdBoard();
  if (cmd === 'rules') { for (const r of REGISTRY.rules.filter((x) => !argv[1] || x.id === argv[1])) console.log(`${r.id}@${r.version} [${r.lifecycle}] ${r.title}\n  Bất biến: ${r.invariant}${argv[1] ? `\n  Báo khi: ${r.detects.join('; ')}\n  Không báo: ${r.exclusions.join('; ')}\n  Chưa thấy được: ${r.not_detected.join('; ')}` : ''}\n  Cách sửa: ${r.remediation}`); return 0; }
  if (!['check', 'debt', 'record', 'semantic'].includes(cmd) || !arg('--repo')) { console.error('Dùng: node tools/lint.mjs --self-test | rules [mã] | board [--check] | check|debt|record|semantic --repo <dir> [--changed <base>] [--policy <tệp>] [--ts <dir>]'); return 2; }
  const repo = resolve(arg('--repo')); const pf = arg('--policy') ? resolve(arg('--policy')) : join(repo, 'bizcity.lint.json');
  if (!existsSync(pf)) { console.error(`thiếu chính sách ${relative(process.cwd(), pf)} — CHƯA ĐO, không phải đạt`); return 1; }
  const policy = json(pf); const bad = schemaErrors('policy', policy);
  if (bad.length) { for (const e of bad) console.error(`  ✗ chính sách: ${e}`); return 1; }
  if (cmd === 'semantic') return cmdSemantic(repo, policy);
  const ts = loadTs(repo); if (!ts) { console.error('thiếu TypeScript (cài phụ thuộc của repo, hoặc --ts <dir>) — CHƯA ĐO'); return 1; }
  const report = scan(repo, policy, ts, { changed: arg('--changed'), useCache: !argv.includes('--no-cache') });
  const debtFile = join(repo, policy.debt); const debt = existsSync(debtFile) ? json(debtFile) : undefined; const exf = policy.exceptions && join(repo, policy.exceptions);
  const gate = checkGate({ policy, report, debt, exceptions: exf && existsSync(exf) ? json(exf) : undefined, now: new Date().toISOString(), strict: argv.includes('--strict') });
  if (cmd === 'check') return cmdCheck(report, debt, gate);
  if (cmd === 'debt') return cmdDebt(report, debt, gate, debtFile);
  let run; try { run = toRun(report, gate, arg('--env') ?? 'local'); } catch (e) { console.error(`không ghi: ${e.message}`); return 1; }
  const errs = checkRun(run); if (errs.length) { for (const e of errs) console.error(`  ✗ ${e.rule}: ${e.message}`); return 1; }
  const dir = join(LEDGER, run.repo); mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, `${run.run_id}.json`), `${JSON.stringify(run, null, 2)}\n`);
  cmdCheck(report, debt, gate); console.log(`đã ghi ledger/lint/${run.repo}/${run.run_id}.json: ${run.status} — chạy "board"`); return 0;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/lint.mjs')) process.exitCode = await main();
