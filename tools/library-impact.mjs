#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-12 02:23 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET — ma trận năng lực yêu cầu / thực tế và bảng tác động của Open Library (PHASE-005 · 35, luật R-LIM-1…8).
// [2026-12-12 02:37 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET — R-LIM-9: tên thư viện không trùng đường dẫn của trang (Q-LCL-27)
//   KHÔNG sổ, engine, registry hay điểm số mới: hồ sơ yêu cầu (profiles.json, người viết) + lượt bizcity_verification_run@1 nhập từ bộ ghi của repo chủ
//   ⇒ ma trận yêu cầu / thực tế bizcity_capability_matrix@1, và bảng KPI trỏ về 59 chỉ số của BIZCITY-ADOPTION-SCOREBOARD-v1.
//   node tools/library-impact.mjs import --run <thư mục lượt> --repo open-silk --release <bản> [--write]   # library/_impact/evidence/<repo>/<bản>.json (chỉ thêm)
//   node tools/library-impact.mjs build [--write]      # library/_impact/<repo>/<bản>.json + summary.json + IMPACT.md
//   node tools/library-impact.mjs check                # SC-LIM-1: hồ sơ, bằng chứng, bảng KPI đúng hợp đồng; SC-LIM-2: tệp sinh khớp nguồn (npm test)
//   node tools/library-impact.mjs --self-test          # SC-LIM-0: vector âm / dương + đột biến
// Thoát: 0 ĐẠT · 1 KHÔNG ĐẠT · 2 dùng sai. Chỉ thư viện chuẩn Node, không gọi mạng.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT } from './lib/json-schema.mjs';
import { verCmp } from './symbol-inventory.mjs';
import { checkRun, mergePatch } from './verification-run-check.mjs';

export const PROFILE = 'bizcity_capability_profile@1';
export const EVIDENCE = 'bizcity_capability_evidence@1';
export const MATRIX = 'bizcity_capability_matrix@1';
export const SUMMARY = 'bizcity_library_impact@1';
export const KPI_MAP = 'bizcity_library_impact_kpis@1';
const LIB = join(ROOT, 'library');
const DIR = join(LIB, '_impact');
const CATALOG = join(ROOT, 'docs/standard/metrics/opensilk-agent-adoption.json');
const VECTORS = join(ROOT, 'schema/library-impact/vectors/library-impact.vectors.json');
export const DIMS = ['unit', 'db', 'security', 'idempotency', 'oracle', 'recovery'];
export const NEEDS = ['required', 'conditional', 'not_applicable'];
export const STATES = ['PASS', 'FAIL', 'PARTIAL', 'BLOCKED', 'UNKNOWN', 'STALE', 'NA'];
const GAPS = ['no_test', 'no_imported_run', 'no_benchmark_run'];
const MEASURABLE = ['inventory', 'search_eval', 'search_holdout', 'matrix'];
const ID_RE = /^[a-z][a-z0-9-]{0,39}$/;

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sha256 = (b) => `sha256:${createHash('sha256').update(b).digest('hex')}`;
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const text = (o) => `${JSON.stringify(o, null, 1)}\n`;
const casesHash = (cases) => sha256(JSON.stringify(cases));
const ratio = (n, d) => ({ numerator: n, denominator: d, percent: d ? Math.round((n / d) * 1000) / 10 : null });
const bilingual = (o) => ['en', 'vi'].every((k) => typeof o?.[k] === 'string' && o[k].length > 0);

// ───────────────────────── nhập một lượt

const ENT = { quot: '"', apos: "'", lt: '<', gt: '>', amp: '&' };
const unxml = (s) => s.replace(/&(?:#(\d+)|(\w+));/g, (m, n, w) => (n ? String.fromCodePoint(Number(n)) : ENT[w] ?? m));
// node:test thoát thuộc tính hai lần (&amp;quot;) ⇒ giải hai lượt
const attr = (tag, name) => { const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag); return m ? unxml(unxml(m[1])) : ''; };
const outcome = (body) => (/<(failure|error)\b/.test(body) ? 'failed' : /<skipped\b/.test(body) ? 'skipped' : 'passed');

// tên ca được chứa dấu > thô trong thuộc tính ⇒ thuộc tính đọc theo cặp ngoặc kép
/** JUnit của node:test ⇒ [[tệp tương đối, tên ca, passed | failed | skipped]], sắp ổn định. */
export function parseJunit(xml) {
  return [...xml.matchAll(/<testcase\b((?:"[^"]*"|[^>"])*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)]
    .map((m) => [attr(m[1], 'file').replace(/\\/g, '/').replace(/^\.\//, ''), attr(m[1], 'name'), outcome(m[2] ?? '')])
    .sort((a, b) => cmp(a[0], b[0]) || cmp(a[1], b[1]));
}

/** Một lượt trong sổ của repo chủ ⇒ mục bằng chứng. Ném khi lượt sai hợp đồng, báo cáo đổi sau khi ghi, sai repo / commit. */
export function importRun(dir, { repo, headSha }) {
  const raw = readFileSync(join(dir, 'manifest.json'));
  const run = JSON.parse(raw);
  const errs = checkRun(run);
  if (errs.length) throw new Error(`lượt không hợp lệ: ${errs.map((e) => `${e.rule} ${e.message}`).join('; ')}`);
  if (run.repo !== repo) throw new Error(`lượt của repo ${run.repo}, cần ${repo}`);
  if (run.source?.commit !== headSha) throw new Error(`lượt đo commit ${run.source?.commit}, bản phát hành là ${headSha}`);
  const art = (run.artifacts ?? []).find((a) => a.path.endsWith('junit.xml'));
  if (!art) throw new Error('lượt không có báo cáo junit.xml — không biết đã chạy ca nào');
  const xml = readFileSync(join(dir, art.path));
  if (sha256(xml) !== art.sha256) throw new Error(`junit.xml đã đổi sau khi ghi (${sha256(xml)} ≠ ${art.sha256})`);
  const cases = parseJunit(xml.toString('utf8'));
  if (run.counts?.total !== cases.length) throw new Error(`đọc được ${cases.length} ca, lượt ghi ${run.counts?.total}`);
  return {
    run_id: run.run_id, status: run.status, ...(run.reason ? { reason: run.reason } : {}), commit: run.source.commit, dirty: run.source.dirty !== false,
    scope: run.scope, kind: run.kind, runner: `${run.runner} ${run.runner_version ?? ''}`.trim(), environment: run.environment,
    started_at: run.started_at, duration_ms: run.duration_ms ?? null, ...(run.relations?.retry_of ? { retry_of: run.relations.retry_of } : {}),
    counts: run.counts, manifest_sha256: sha256(raw), report: { path: art.path, sha256: art.sha256, visibility: art.visibility }, cases_sha256: casesHash(cases), cases,
  };
}

// ───────────────────────── kiểm hợp đồng

function checkCells(c, e) {
  for (const d of DIMS) {
    const cell = c.cells?.[d];
    if (!NEEDS.includes(cell?.need)) { e.push(`${c.id}.${d}: need phải là ${NEEDS.join(' | ')}`); continue; }
    const mine = (c.claims ?? []).filter((x) => x.cell === d).length;
    const na = cell.need === 'not_applicable';
    if (cell.need !== 'required' && !bilingual(cell.reason)) e.push(`${c.id}.${d}: ${cell.need} phải có reason en + vi`);
    if (na && (mine || cell.critical)) e.push(`${c.id}.${d}: không áp dụng thì không có tuyên bố và không là cổng`);
    if (!na && !mine) e.push(`${c.id}.${d}: ${cell.need} mà không có tuyên bố nào`);
  }
}
function checkClaims(c, ids, e) {
  for (const x of c.claims ?? []) {
    if (!x.id?.startsWith(`${c.id}.${x.cell}.`) || ids.has(x.id)) e.push(`tuyên bố "${x.id}": phải là <năng lực>.<chiều>.<tên> và không trùng`);
    ids.add(x.id);
    if (!bilingual(x)) e.push(`${x.id}: thiếu en / vi`);
    const tested = (x.tests ?? []).length > 0;
    if (tested ? x.gap !== undefined : !GAPS.includes(x.gap)) e.push(`${x.id}: hoặc có test, hoặc nêu gap (${GAPS.join(' | ')}) — không cả hai, không bỏ trống`);
  }
}
/** Hồ sơ yêu cầu. ctx.assets: Set id tài sản của bản mới nhất trong thư viện (vắng = không kiểm). */
export function checkProfiles(p, ctx = {}) {
  const e = [];
  if (p.schema_version !== PROFILE) e.push(`schema_version phải là ${PROFILE}`);
  if (!['proposed', 'approved'].includes(p.status)) e.push('status phải là proposed | approved');
  if (DIMS.some((d) => !bilingual(p.dimensions?.[d])) || Object.keys(p.dimensions).length !== DIMS.length) e.push(`dimensions phải có đúng ${DIMS.join(', ')}, đủ en + vi`);
  const ids = new Set(); const caps = new Set();
  for (const c of p.capabilities ?? []) {
    if (!ID_RE.test(c.id ?? '') || caps.has(c.id)) e.push(`năng lực "${c.id}": mã sai khuôn hoặc trùng`);
    caps.add(c.id);
    if (!bilingual(c.name)) e.push(`${c.id}: name thiếu en / vi`);
    for (const a of c.assets ?? []) if (ctx.assets && !ctx.assets.has(a)) e.push(`${c.id}: tài sản ${a} không có trong bản ${ctx.release}`);
    checkCells(c, e); checkClaims(c, ids, e);
  }
  return e;
}

/** R-LIM-9: từ là đường dẫn của trang /open-library/<từ>/ hoặc mã ngôn ngữ không được làm tên thư viện. */
const RESERVED = /^(impact|capability|intent|industry|repos|agents|benchmark|[a-z]{2}(-[a-z]{2})?)$/; // [2026-12-12 06:50 PM Johnny Chu - Chu Hoàng Anh] MAT-10e — giữ chỗ cho /open-library/repos/ và /agents/
export const checkLibraryNames = (names) => names.filter((n) => RESERVED.test(n)).map((n) => `tên thư viện "${n}" trùng đường dẫn của trang (R-LIM-9)`);

/** Tệp bằng chứng của một bản. releaseHead: head_sha của bản trong library/index.json (undefined = bản chưa có). */
export function checkEvidence(ev, releaseHead) {
  const at = `${ev.repo}@${ev.release}`; const e = []; const seen = new Set();
  if (ev.schema_version !== EVIDENCE) e.push(`${at}: schema_version phải là ${EVIDENCE}`);
  if (ev.head_sha !== releaseHead) e.push(`${at}: head_sha ${ev.head_sha} ≠ ${releaseHead ?? '(bản chưa có trong library/index.json)'}`);
  if (!ev.runs?.length) e.push(`${at}: không có lượt nào`);
  for (const r of ev.runs ?? []) {
    if (seen.has(r.run_id)) e.push(`${at}: lượt ${r.run_id} trùng`);
    seen.add(r.run_id);
    if (r.commit !== ev.head_sha) e.push(`${at}: lượt ${r.run_id} đo commit ${r.commit}, không phải bản phát hành`);
    if (casesHash(r.cases) !== r.cases_sha256) e.push(`${at}: lượt ${r.run_id}: danh sách ca không khớp cases_sha256`);
    if (r.counts.total !== r.cases.length || r.counts.passed !== r.cases.filter((c) => c[2] === 'passed').length) e.push(`${at}: lượt ${r.run_id}: counts không khớp danh sách ca`);
  }
  return e;
}

// ───────────────────────── dựng ma trận (hàm thuần)

/** Trạng thái một test: lượt sạch mới nhất CÓ ca đó quyết định; lượt hỏng trước vẫn được nêu. Lượt từ cây mã không sạch không là bằng chứng. */
function testState(runs, [file, prefix]) {
  const hits = runs.map((r) => ({ r, found: r.cases.filter((c) => c[0] === file && c[1].startsWith(prefix)) })).filter((h) => h.found.length);
  if (!hits.length) return { state: 'UNKNOWN', reason: 'test_not_run' };
  if (hits.some((h) => h.found.length > 1)) return { state: 'UNKNOWN', reason: 'ambiguous_test' };
  const usable = hits.filter((h) => !h.r.dirty && ['PASS', 'FAIL'].includes(h.r.status)).sort((a, b) => cmp(a.r.started_at, b.r.started_at));
  if (!usable.length) return { state: 'UNKNOWN', reason: hits.every((h) => h.r.dirty) ? 'dirty_source' : 'run_incomplete', run_id: hits.at(-1).r.run_id };
  const last = usable.at(-1); const status = last.found[0][2];
  const failedBefore = usable.slice(0, -1).filter((h) => h.found[0][2] === 'failed').length;
  const base = { run_id: last.r.run_id, ...(failedBefore ? { failed_runs_before: failedBefore } : {}) };
  if (status === 'passed') return { state: 'PASS', ...base };
  return { ...(status === 'failed' ? { state: 'FAIL', reason: 'test_failed' } : { state: 'BLOCKED', reason: 'test_skipped' }), ...base };
}

/** Gộp: có FAIL ⇒ FAIL; tất cả PASS ⇒ PASS; một phần PASS ⇒ PARTIAL; còn lại lấy cái chặn rõ nhất. */
export function combine(states) {
  if (states.includes('FAIL')) return 'FAIL';
  if (states.length && states.every((s) => s === 'PASS')) return 'PASS';
  if (states.some((s) => s === 'PASS' || s === 'PARTIAL')) return 'PARTIAL';
  return ['BLOCKED', 'STALE'].find((s) => states.includes(s)) ?? 'UNKNOWN';
}

function claimState(x, runs) {
  if (!x.tests.length) return { state: 'UNKNOWN', reason: x.gap, tests: [] };
  const tests = x.tests.map((t) => ({ file: t[0], name: t[1], ...testState(runs, t) }));
  const state = combine(tests.map((t) => t.state));
  const why = tests.find((t) => t.state === state && t.reason) ?? tests.find((t) => t.reason);
  return { state, ...(why ? { reason: why.reason } : {}), tests };
}
/** Bản chưa có lượt nào: tuyên bố từng PASS ở bản cũ hơn ⇒ STALE, không bao giờ PASS. */
function claimWithoutRun(x, older) {
  if (!x.tests.length) return claimState(x, []);
  const prev = older.find((o) => claimState(x, o.runs).state === 'PASS');
  return { ...(prev ? { state: 'STALE', reason: 'evidence_other_release', evidence_release: prev.release } : { state: 'UNKNOWN', reason: 'no_run_for_release' }), tests: x.tests.map(([file, name]) => ({ file, name })) };
}

function buildCapability(c, own, older) {
  const claims = c.claims.map((x) => ({ id: x.id, cell: x.cell, en: x.en, vi: x.vi, ...(own ? claimState(x, own.runs) : claimWithoutRun(x, older)) }));
  const cells = Object.fromEntries(DIMS.map((d) => {
    const want = c.cells[d]; const mine = claims.filter((x) => x.cell === d);
    return [d, { ...want, state: want.need === 'not_applicable' ? 'NA' : combine(mine.map((x) => x.state)), claims: mine.length, verified: mine.filter((x) => x.state === 'PASS').length }];
  }));
  const gates = DIMS.filter((d) => cells[d].critical);
  return { id: c.id, name: c.name, assets: c.assets, ...(c.note ? { note: c.note } : {}), gate: { total: gates.length, closed: gates.filter((d) => cells[d].state !== 'PASS') }, cells, claims };
}

/** Ma trận của một bản. evidences: mọi tệp bằng chứng của repo. */
export function buildMatrix(profiles, { repo, release, headSha, evidences }) {
  const own = evidences.find((e) => e.release === release);
  const older = evidences.filter((e) => verCmp(e.release, release) < 0).sort((a, b) => verCmp(b.release, a.release));
  const capabilities = profiles.capabilities.filter((c) => c.library === repo).map((c) => buildCapability(c, own, older));
  const claims = capabilities.flatMap((c) => c.claims.filter((x) => c.cells[x.cell].need === 'required'));
  const cells = capabilities.flatMap((c) => DIMS.map((d) => c.cells[d]));
  const required = cells.filter((x) => x.need === 'required'); const gates = cells.filter((x) => x.critical);
  const passed = (list) => list.filter((x) => x.state === 'PASS').length;
  return {
    schema_version: MATRIX, repo, release, head_sha: headSha, profile_status: profiles.status, profile_decision: profiles.decision,
    runs: (own?.runs ?? []).map((r) => ({ ...r, cases: undefined })),
    totals: {
      required_claims_verified: ratio(passed(claims), claims.length),
      required_cells_verified: ratio(passed(required), required.length),
      critical_gates_met: ratio(passed(gates), gates.length),
      required_cells_by_state: Object.fromEntries(STATES.filter((s) => s !== 'NA').map((s) => [s, required.filter((x) => x.state === s).length])),
    },
    capabilities,
  };
}

// ───────────────────────── KPI ⇒ chỉ số đã có

/** Bảng KPI: mỗi KPI trỏ chỉ số của danh mục 59 chỉ số, hoặc nói rõ là khoảng trống; chưa có nguồn đo thì không được mang value. */
export function checkKpiMap(map, metricIds) {
  const e = []; const ids = new Set();
  if (map.schema_version !== KPI_MAP) e.push(`kpi-map: schema_version phải là ${KPI_MAP}`);
  for (const k of map.kpis ?? []) {
    if (!/^[a-z]+\.[a-z0-9-]+$/.test(k.id ?? '') || ids.has(k.id)) e.push(`kpi "${k.id}": mã sai khuôn hoặc trùng`);
    ids.add(k.id);
    if (!bilingual(k)) e.push(`${k.id}: thiếu en / vi`);
    for (const m of k.metrics) if (!metricIds.has(m)) e.push(`${k.id}: chỉ số ${m} không có trong danh mục`);
    if (!k.metrics.length && !k.gap) e.push(`${k.id}: không trỏ chỉ số nào thì phải nêu gap`);
    if (![...MEASURABLE, 'benchmark', 'owner_repo'].includes(k.source)) e.push(`${k.id}: source lạ "${k.source}"`);
    if (MEASURABLE.includes(k.source) !== (k.value !== undefined)) e.push(`${k.id}: value chỉ dành cho (và bắt buộc với) nguồn đo được ${MEASURABLE.join(', ')}`);
  }
  for (const x of map.experiments ?? []) if (!x.id || !['PROPOSED', 'BLOCKED', 'RUNNING', 'DONE'].includes(x.status) || !bilingual(x.reason)) e.push(`thí nghiệm "${x.id}": thiếu status / reason`);
  return e;
}

const MEASURE = {
  inventory: (k, { inventory }) => ({ release: inventory.release, ...ratio(inventory.symbols.filter((s) => s[k.value]?.value && s[k.value].source !== 'unknown').length, inventory.symbols.length) }),
  search_eval: (k, { search, latest }) => search && {
    status: search.release === latest ? 'MEASURED' : 'STALE', release: search.release, n: k.value === 'negatives_clean' ? search.counts.negative : search.counts.positive,
    [k.value === 'mrr' ? 'value' : 'percent']: search.bol_search[k.value], baseline: search.baseline_find?.[k.value] ?? null,
  },
  search_holdout: (k, { search, latest }) => search?.holdout && MEASURE.search_eval(k, { search: { ...search.holdout, release: search.release }, latest }),
  matrix: (k, { matrix }) => (matrix.runs.length ? { release: matrix.release, ...matrix.totals[k.value] } : null),
  benchmark: () => ({ status: 'UNKNOWN', reason: 'no_published_run' }),
  owner_repo: () => ({ status: 'UNKNOWN', reason: 'not_collected' }),
};
/** Giá trị đo được từ dữ liệu đang có; còn lại UNKNOWN kèm lý do — không lấy 0 thay cho "chưa đo". */
export const kpiRows = (map, data) => map.kpis.map((k) => ({
  id: k.id, en: k.en, vi: k.vi, metrics: k.metrics, ...(k.gap ? { gap: k.gap } : {}), source: k.source, status: 'MEASURED', ...(MEASURE[k.source](k, data) ?? { status: 'UNKNOWN', reason: 'no_data' }),
}));

// ───────────────────────── đọc / ghi library/

function loadLibrary() {
  const profiles = readJson(join(DIR, 'profiles.json'));
  const evDir = join(DIR, 'evidence'); const evidences = {};
  for (const repo of existsSync(evDir) ? readdirSync(evDir).sort() : []) evidences[repo] = readdirSync(join(evDir, repo)).sort().map((f) => readJson(join(evDir, repo, f)));
  return { index: readJson(join(LIB, 'index.json')), profiles, map: readJson(join(DIR, 'kpi-map.json')), evidences, repos: [...new Set(profiles.capabilities.map((c) => c.library))].sort() };
}
const releaseOf = (index, repo, release) => index.repos[repo]?.releases.find((r) => r.release === release);

/** Mọi tệp sinh: { đường tương đối trong _impact: nội dung }. */
function generate(L) {
  const out = {}; const libraries = {}; const matrices = {};
  const search = readJson(join(LIB, '_agent/eval/report.json'));
  for (const repo of L.repos) {
    const { latest } = L.index.repos[repo]; const evidences = L.evidences[repo] ?? [];
    const releases = [...new Set([...evidences.map((e) => e.release), latest])].sort(verCmp);
    for (const release of releases) {
      matrices[repo] = buildMatrix(L.profiles, { repo, release, headSha: releaseOf(L.index, repo, release).head_sha, evidences });
      out[`${repo}/${release}.json`] = text(matrices[repo]);
    }
    const matrix = matrices[repo]; // bản cuối trong danh sách đã sắp = latest
    const inventory = readJson(join(LIB, releaseOf(L.index, repo, latest).file));
    libraries[repo] = {
      latest, releases, totals: matrix.totals, gates: matrix.capabilities.map((c) => ({ id: c.id, ...c.gate })),
      kpis: kpiRows(L.map, { inventory, search: search.library === repo ? search : null, matrix, latest }),
    };
  }
  out['summary.json'] = text({ schema_version: SUMMARY, profile_status: L.profiles.status, profile_decision: L.profiles.decision, experiments: L.map.experiments, libraries });
  out['IMPACT.md'] = markdown(L, libraries, matrices);
  return out;
}

const MARK = { PASS: '✅', FAIL: '❌', PARTIAL: '◐', BLOCKED: '⛔', UNKNOWN: '?', STALE: '⌛' };
const NEED = { required: 'required', conditional: 'conditional', not_applicable: 'n/a' };
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---|').join('')}`, ...rows.map((r) => `| ${r.join(' | ')} |`)];
const kpiValue = (k) => (k.numerator !== undefined ? `${k.numerator} / ${k.denominator} (${k.percent}%)` : k.percent !== undefined ? `${k.percent}%` : k.value ?? '—');
function markdown(L, libraries, matrices) {
  const dims = DIMS.map((d) => L.profiles.dimensions[d].en);
  const o = ['# Bizcity Open Library — public impact', '', '<!-- generated by tools/library-impact.mjs build --write; do not edit -->', '',
    'What is measured today, what is not, and which run proves it. `UNKNOWN` means nobody has measured it; it never means zero.', ''];
  for (const [repo, lib] of Object.entries(libraries)) {
    const m = matrices[repo]; const t = m.totals; const caps = m.capabilities;
    const run = (r) => `\`${r.run_id}\` ${r.status} ${r.counts.passed}/${r.counts.total}${r.dirty ? ', dirty tree: kept in history, not used as proof' : ''}`;
    o.push(`## ${repo} ${lib.latest}`, '', `- Required claims verified: **${t.required_claims_verified.numerator} / ${t.required_claims_verified.denominator}**`,
      `- Critical gates met: **${t.critical_gates_met.numerator} / ${t.critical_gates_met.denominator}**`, `- Required profile: ${m.profile_status} (${m.profile_decision})`,
      ...(m.runs.length ? m.runs.map((r) => `- Run ${run(r)}`) : ['- No verification run for this release']), '',
      '### Required', '', ...table(['Capability', ...dims], caps.map((c) => [c.name.en, ...DIMS.map((d) => `${NEED[c.cells[d].need]}${c.cells[d].critical ? ', gate' : ''}`)])), '',
      '### Actual', '', ...table(['Capability', ...dims], caps.map((c) => [c.name.en, ...DIMS.map((d) => { const x = c.cells[d]; return x.state === 'NA' ? 'n/a' : `${MARK[x.state]} ${x.state} ${x.verified}/${x.claims}`; })])), '',
      '### Claims without proof', '', ...caps.flatMap((c) => c.claims).filter((x) => x.state !== 'PASS').map((x) => `- \`${x.id}\` — ${x.state} (${x.reason}): ${x.en}`), '',
      '### Indicators', '', ...table(['Indicator', 'Catalog metric', 'Status', 'Value', 'Baseline', 'n', 'Release'],
        lib.kpis.map((k) => [k.en, k.metrics.join(', ') || 'not in catalog', `${k.status}${k.reason ? ` (${k.reason})` : ''}`, kpiValue(k), k.baseline == null ? '—' : `${k.baseline}${k.percent !== undefined ? '%' : ''}`, k.n ?? k.denominator ?? '—', k.release ?? '—'])), '');
  }
  o.push('## Experiments', '', ...table(['Experiment', 'Status', 'Reason'], L.map.experiments.map((x) => [x.id, x.status, x.reason.en])), '',
    'A `PASS` covers only the claim it stands next to, on that release. It is not a certificate for the whole system.', '');
  return o.join('\n');
}

function checkAll(L) {
  const errs = checkLibraryNames(Object.keys(L.index.repos));
  for (const repo of L.repos) {
    const rel = releaseOf(L.index, repo, L.index.repos[repo]?.latest);
    if (!rel) { errs.push(`thư viện ${repo} không có trong library/index.json`); continue; }
    const mine = { ...L.profiles, capabilities: L.profiles.capabilities.filter((c) => c.library === repo) };
    errs.push(...checkProfiles(mine, { release: rel.release, assets: new Set(readJson(join(LIB, rel.file)).symbols.map((s) => s.id)) }));
  }
  for (const [repo, list] of Object.entries(L.evidences)) for (const ev of list) errs.push(...checkEvidence(ev, releaseOf(L.index, repo, ev.release)?.head_sha));
  return [...errs, ...checkKpiMap(L.map, new Set(readJson(CATALOG).metrics.map((m) => m.id)))];
}

// ───────────────────────── tự kiểm

function runVector(impl, V, v) {
  if (v.check === 'names') return impl.checkLibraryNames(v.names).length ? 'INVALID' : 'VALID';
  const p = mergePatch(V.base.profiles, v.claims ? { capabilities: [{ ...V.base.profiles.capabilities[0], ...v.claims }] } : {});
  const runs = (v.runs ?? V.base.runs).map((r) => {
    const x = { ...V.base.run, ...r };
    return { ...x, counts: { total: x.cases.length, passed: x.cases.filter((c) => c[2] === 'passed').length }, cases_sha256: v.tamper ? casesHash([]) : casesHash(x.cases) };
  });
  const ev = { ...V.base.evidence, runs };
  if (v.check === 'profiles') return impl.checkProfiles(p).length ? 'INVALID' : 'VALID';
  if (v.check === 'evidence') return impl.checkEvidence(ev, v.release_head ?? ev.head_sha).length ? 'INVALID' : 'VALID';
  const c = impl.buildMatrix(p, { repo: 'lib', release: v.release ?? ev.release, headSha: ev.head_sha, evidences: [ev] }).capabilities[0];
  return `${c.cells.security.state}/${c.gate.closed.length ? 'closed' : 'open'}`;
}
export const runVectors = (impl, V) => V.cases.map((v) => ({ v, got: runVector(impl, V, v) })).filter(({ v, got }) => got !== v.expect).map(({ v, got }) => `${v.name}: cần ${v.expect}, ra ${got}`);

const REAL = { checkLibraryNames, checkProfiles, checkEvidence, buildMatrix };
const onRuns = (f) => ({ ...REAL, buildMatrix: (p, x) => buildMatrix(p, { ...x, evidences: x.evidences.map((e) => ({ ...e, runs: e.runs.map(f) })) }) });
const asPassed = (from) => onRuns((r) => ({ ...r, cases: r.cases.map(([f, n, s]) => [f, n, s === from ? 'passed' : s]) }));
const MUTANTS = {
  'nhận lượt từ cây mã không sạch': onRuns((r) => ({ ...r, dirty: false })),
  'nhận lượt dở dang': onRuns((r) => ({ ...r, status: 'PASS' })),
  'ca bỏ qua tính là đạt': asPassed('skipped'),
  'ca hỏng tính là đạt': asPassed('failed'),
  'dùng bằng chứng của bản khác': { ...REAL, buildMatrix: (p, x) => buildMatrix(p, { ...x, evidences: x.evidences.map((e) => ({ ...e, release: x.release })) }) },
  'bỏ tuyên bố chưa có test': { ...REAL, buildMatrix: (p, x) => buildMatrix({ ...p, capabilities: p.capabilities.map((c) => ({ ...c, claims: c.claims.filter((q) => q.tests.length) })) }, x) },
  'không kiểm bằng chứng': { ...REAL, checkEvidence: () => [] },
  'không kiểm tên thư viện': { ...REAL, checkLibraryNames: () => [] },
  'không kiểm hồ sơ': { ...REAL, checkProfiles: () => [] },
};

// ───────────────────────── lệnh

function selfTest() {
  const V = readJson(VECTORS); const bad = runVectors(REAL, V);
  for (const b of bad) console.error(`  ✘ ${b}`);
  const alive = Object.entries(MUTANTS).filter(([, m]) => !runVectors(m, V).length).map(([k]) => k);
  for (const a of alive) console.error(`  ✘ đột biến sống sót: ${a}`);
  const ok = !bad.length && !alive.length;
  console.log(`SC-LIM-0 library-impact --self-test: ${V.cases.length} vector, ${Object.keys(MUTANTS).length} đột biến — ${ok ? 'ĐẠT' : 'KHÔNG ĐẠT'}`);
  return ok ? 0 : 1;
}

function importCmd(opt, write) {
  const dir = opt('run'); const repo = opt('repo'); const release = opt('release');
  if (!dir || !repo || !release) { console.error('Dùng: import --run <thư mục lượt> --repo <repo> --release <bản> [--write]'); return 2; }
  const head = releaseOf(readJson(join(LIB, 'index.json')), repo, release)?.head_sha;
  if (!head) { console.error(`bản ${release} của ${repo} chưa có trong library/index.json — chạy symbol-inventory catchup trước`); return 1; }
  const f = join(DIR, 'evidence', repo, `${release}.json`);
  const ev = existsSync(f) ? readJson(f) : { schema_version: EVIDENCE, repo, release, head_sha: head, runs: [] };
  let r; try { r = importRun(dir, { repo, headSha: head }); } catch (x) { console.error(`  ✘ ${x.message}`); return 1; }
  if (ev.runs.some((q) => q.run_id === r.run_id)) { console.log(`lượt ${r.run_id} đã có — không đổi (lượt bất biến)`); return 0; }
  ev.runs = [...ev.runs, r].sort((a, b) => cmp(a.run_id, b.run_id));
  console.log(`lượt ${r.run_id} ${r.status}, ${r.cases.length} ca${r.dirty ? ' — CÂY MÃ KHÔNG SẠCH: giữ trong lịch sử, không dùng làm bằng chứng' : ''}`);
  if (!write) { console.log('(chạy thử — thêm --write để ghi)'); return 0; }
  mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text(ev)); console.log(`đã ghi library/_impact/evidence/${repo}/${release}.json`);
  return 0;
}

function syncGenerated(L, write) {
  const want = generate(L); let off = 0;
  for (const [rel, body] of Object.entries(want)) {
    const p = join(DIR, rel);
    if (existsSync(p) && readFileSync(p, 'utf8') === body) continue;
    off++;
    if (write) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, body); }
    console.log(`  ${write ? 'đã ghi' : 'lệch'} library/_impact/${rel}`);
  }
  const frac = (r) => `${r.numerator}/${r.denominator}`;
  const s = Object.entries(JSON.parse(want['summary.json']).libraries).map(([k, v]) => `${k}@${v.latest}: tuyên bố bắt buộc có bằng chứng ${frac(v.totals.required_claims_verified)}, cổng ${frac(v.totals.critical_gates_met)}`).join('; ');
  return { off, s };
}

function main(argv) {
  const opt = (n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? undefined : argv[i + 1]; };
  const write = argv.includes('--write'); const cmd = argv[0];
  if (cmd === '--self-test') return selfTest();
  if (cmd === 'import') return importCmd(opt, write);
  if (cmd !== 'build' && cmd !== 'check') { console.error('lệnh: import | build | check | --self-test (xem đầu tệp)'); return 2; }
  const L = loadLibrary(); const errs = checkAll(L);
  for (const x of errs) console.error(`  ✘ ${x}`);
  console.log(`SC-LIM-1 hồ sơ / bằng chứng / bảng KPI: ${errs.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
  if (errs.length) return 1;
  const { off, s } = syncGenerated(L, cmd === 'build' && write);
  if (cmd === 'build') { console.log(`${s}${off && !write ? ' (chạy thử — thêm --write để ghi)' : ''}`); return 0; }
  console.log(`SC-LIM-2 ma trận năng lực khớp nguồn — ${s} — ${off ? 'KHÔNG ĐẠT (chạy: node tools/library-impact.mjs build --write)' : 'ĐẠT'}`);
  return off ? 1 : 0;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/library-impact.mjs')) process.exitCode = main(process.argv.slice(2));
