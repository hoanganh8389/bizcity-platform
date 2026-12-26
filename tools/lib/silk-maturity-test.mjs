// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-20 12:38 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-10 — tự kiểm Silk Lifecycle Maturity: repo và sổ bằng chứng giả lập, chủ yếu là CA ÂM — bằng chứng cũ, bẩn, sửa tay, bỏ qua, tự khai không được nâng mức.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { buildIndex, check } from '../silk.mjs';
import { checkRun } from '../verification-run-check.mjs';
import { REPORT_FILE, REPORT_SCHEMA } from './silk-intake-gate.mjs';
import { START_SCHEMA } from './silk-intake-record.mjs';
import { bindingsOf, junitCases, maturity, maturityMarkdown, silkBind } from './silk-maturity.mjs';

const sha256 = (b) => `sha256:${createHash('sha256').update(b).digest('hex')}`;
const CODE = 'export function pay(n) {\n  return n;\n}\n\nexport function other() {\n  return 1;\n}\n';
const TEST = "it('trả đúng'); it('từ chối số âm'); it('phát hiện lệch sổ');\n";
const CASES = [['trả đúng', 'pass'], ['từ chối số âm', 'pass'], ['phát hiện lệch sổ', 'pass']];
const TABLE = '| R01 | positive | `test/a.test.ts` | trả đúng |\n| R01 | negative | `test/a.test.ts` | từ chối số âm |\n| R01 | check | `src/diag.ts` | DEBT_X |\n| R01 | detects | `test/a.test.ts` | phát hiện lệch sổ |\n';

/** Một repo app thử với sổ bằng chứng ở ngoài repo. */
function lab(root, name) {
  const repo = join(root, name), ledger = join(root, `${name}-ledger`);
  mkdirSync(repo, { recursive: true }); mkdirSync(join(ledger, 'runs'), { recursive: true });
  const run = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  run('init', '-q'); run('config', 'user.email', 't@example.invalid'); run('config', 'user.name', 't'); run('config', 'core.autocrlf', 'false'); run('remote', 'add', 'origin', `https://github.com/o/${name}.git`);
  const put = (f, t) => { mkdirSync(dirname(join(repo, f)), { recursive: true }); writeFileSync(join(repo, f), t); };
  const commit = (m) => { run('add', '-A'); run('commit', '-q', '--allow-empty', '-m', m); return run('rev-parse', 'HEAD'); };
  let n = 0;
  const book = ({ commit: c, at = '2026-12-01T00:00:00.000Z', cases = CASES, dirty = false, status = 'PASS', repoName = name, file = 'test/a.test.ts', report = null }) => {
    const id = `${at.replace(/[-:.]/g, '')}-${(++n).toString(16).padStart(16, '0')}`, dir = join(ledger, 'runs', id);
    mkdirSync(join(dir, 'artifacts'), { recursive: true });
    const xml = `<testsuites>${cases.map(([t, s]) => `<testcase name="Nhóm &gt; ${t}" classname="${file}">${s === 'fail' ? '<failure/>' : s === 'skip' ? '<skipped/>' : ''}</testcase>`).join('')}</testsuites>`;
    const files = report ? { [REPORT_FILE]: JSON.stringify(report) } : { 'junit.xml': xml };
    const artifacts = Object.entries(files).map(([k, text]) => { const b = Buffer.from(text); writeFileSync(join(dir, 'artifacts', k), b); return { path: `artifacts/${k}`, media_type: 'application/json', sha256: sha256(b), bytes: b.length, visibility: 'private', availability: 'present' }; });
    const count = (s) => (report ? (s === 'pass' ? 1 : 0) : cases.filter((x) => x[1] === s).length);
    const manifest = {
      schema: 'bizcity_verification_run@1', run_id: id, repo: repoName, scope: { mode: 'full', name: 'x' }, kind: report ? 'acceptance' : 'test', runner: 'vitest', runner_version: 'v1',
      source: { commit: c, dirty, lock_digest: sha256('l') }, recipe: { command: ['vitest'], missing: ['config_digest', 'test_digest', 'fixture_digest', 'source_digest'] }, environment: { type: 'local', os: 'linux', arch: 'x64', runtime: 'node' },
      started_at: at, finished_at: at, duration_ms: 0, status, exit_code: status === 'PASS' ? 0 : 1, ...(status === 'PASS' ? {} : { reason: { code: 'TEST_FAILED', message: 'x' } }),
      counts: { level: 'case', total: report ? 1 : cases.length, passed: count('pass'), failed: count('fail'), skipped: count('skip'), todo: 0, cancelled: 0 },
      metrics: [], artifacts, relations: {}, provenance: { type: 'machine', tool: 'vitest', tool_version: '1' },
    };
    const wrong = checkRun(manifest); // sổ thử sai khuôn sẽ làm mọi ca âm "đạt" giả
    if (wrong.length) throw new Error(`fixture manifest: ${JSON.stringify(wrong)}`);
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest));
    return id;
  };
  const reset = () => { rmSync(join(ledger, 'runs'), { recursive: true, force: true }); mkdirSync(join(ledger, 'runs')); };
  return { repo, ledger, name, run, put, commit, book, reset };
}
function silkText(pin, { table = TABLE, extra = '', version = '0.1.0', meta = {} } = {}) {
  const m = { silk: 'bizcity_silk_thread@1', id: 'debt.pay', title: 'Trả nợ', intent: 'trả đúng số nợ', version, language: 'vi', repo: 'o/app', commit: pin, updated: '2026-12-01', origin: 'native', spec: 'decided', implementation: 'implemented', verification: 'none', acceptance: 'not-recorded', sharing: 'repo', ...meta };
  return `---\n${Object.entries(m).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n# Silk\n\n## Ý định\nx\n\n## Quy tắc hiện hành\n\n| ID | Quy tắc | Nguồn |\n|---|---|---|\n| R01 | trả đúng | \`src/a.ts#pay\` |\n${table ? `\n## Kiểm chứng\n\n| Quy tắc | Vai | Tệp | Ca |\n|---|---|---|---|\n${table}` : ''}${extra}\n## Nguồn\n\n- \`src/a.ts\`\n`;
}
const FILE = 'docs/silk/debt.pay.silk.md';
/** Commit Silk + index + phiếu rà. */
function saveSilk(l, text, review = 'silk-review: debt.pay@0.1.0 gh:ke-toan 2026-12-01\n') {
  l.put(FILE, text); l.put('docs/silk/REVIEW.md', review); l.put('docs/silk/index.json', `${JSON.stringify(buildIndex(l.repo), null, 2)}\n`);
  return l.commit('silk');
}
const at = (day) => `2026-12-${String(day).padStart(2, '0')}T00:00:00.000Z`;
function reportFor(l, o) {
  return {
    schema_version: REPORT_SCHEMA, task: { task_id: o.task, repo: `o/${l.name}`, ref: `o/app#${o.task}`, pr: 1, target_branch: 'main', base_sha: o.base, reviewed_head_sha: o.base, contributor: 'dev', attribution: 'pr-author', mode: o.mode ?? 'native-contributor' },
    environment: { platform_commit: 'x', profile_digest: 'x', instructions_digest: 'x', agent: 'unknown' }, discovery: [],
    initial_decision: { decision: o.decision, ids: o.ids, at: at(2), recorded_in: o.base, ancestor_of_code: o.before ?? true }, first_code: { commit: o.base, at: at(2) }, final_decision: { decision: o.decision, ids: o.ids, reason: 'x' },
    knowledge: { silks: [{ ref: 'o/app:debt.pay', version: '0.1.0', before_version: '0.1.0', rules_changed: [], rules_used: ['R01'] }], gate: { state: 'COVERED', rules_touched: [] }, check_findings: 0, reconcile: 'FRESH', duplicates: 'NONE', unresolved_required: 0 },
    tests: { runs: o.runs, compare: 'CLEAR', required_skipped: [] }, review: [], manual: { routine_silk_authoring: 0, approvals: 0, clarifications: 0 }, safety: { published: false, production_write: false },
  };
}
const startFor = (o) => `${JSON.stringify({ schema_version: START_SCHEMA, task_id: o.task, ref: `o/app#${o.task}`, target_branch: 'main', base_sha: o.base, discovery: [], initial_decision: { decision: o.decision, ids: o.ids } })}\n`;
const codes = (s, g) => s.gates[g].blockers.map((b) => b.code);
const refused = (f) => { try { f(); return false; } catch { return true; } };

/** M2, M3: lượt nào được tính và lượt nào không. */
function evidenceCases(want, { l, c1, all, one }) {
  const lone = (o) => { l.reset(); l.book({ commit: c1, ...o }); return one(); };
  let s = one();
  want('SM-1 không có lượt ⇒ M1, M2 UNKNOWN', s.level === 1 && s.gates.M2.status === 'UNKNOWN' && codes(s, 'M2').includes('CASE_UNKNOWN'));
  s = lone({});
  want('SM-2 đủ ca dương, âm, phép kiểm và ca phát hiện ⇒ M3, dừng trước M4', s.level === 3 && s.rules[0].verified === 'PASS' && s.rules[0].observed === 'PASS' && s.gates.M4.status === 'UNKNOWN');
  const a = all();
  want('SM-3 tất định: cùng đầu vào ⇒ cùng digest', a.digest === all().digest);
  want('SM-4 markdown mở được tới lượt bằng chứng', maturityMarkdown(a).includes(s.rules[0].bindings[0].run_id));
  const no = (name, o) => want(name, lone(o).gates.M2.status === 'UNKNOWN');
  no('SM-5 lượt trên cây bẩn không tính', { dirty: true });
  no('SM-6 ca bị bỏ qua không phải PASS', { cases: [['trả đúng', 'skip'], CASES[1], CASES[2]] });
  no('SM-7 lượt của repo khác không tính', { repoName: 'khac' });
  no('SM-8 commit không có trong repo không tính', { commit: 'f'.repeat(40) });
  no('SM-9 ca cùng tên ở tệp khác không tính', { file: 'test/b.test.ts' });
  no('SM-10 ca vắng trong lượt không tính', { cases: [CASES[0]] });
  no('SM-11 lượt không kết thúc PASS không tính, kể cả ca của quy tắc xanh', { status: 'FAIL', cases: [...CASES, ['ca khác', 'fail']] });
  l.reset(); l.book({ commit: c1, at: at(1) }); l.book({ commit: c1, at: at(2), status: 'FAIL', cases: [['trả đúng', 'fail'], CASES[1], CASES[2]] });
  want('SM-12 lượt mới đỏ thắng lượt cũ xanh', one().gates.M2.status === 'FAIL');
  l.reset(); const t = l.book({ commit: c1 }); writeFileSync(join(l.ledger, 'runs', t, 'artifacts/junit.xml'), '<testsuites><testcase name="trả đúng"/></testsuites>');
  const bad = all().repos[0];
  want('SM-13 sổ bị sửa tay ⇒ loại cả lượt và nêu tên', bad.silks[0].gates.M2.status === 'UNKNOWN' && bad.evidence.rejected[0]?.state === 'TAMPERED');
}
/** Dòng nối, miễn trừ, và cổng M1. */
function bindingCases(want, { l, c0, one }) {
  const variant = (o, review) => { const c = saveSilk(l, silkText(c0, o), review); l.reset(); l.book({ commit: c }); return one(); };
  want('SM-14 phép kiểm khai mà không có trong mã ⇒ M3 FAIL', variant({ table: TABLE.replace('DEBT_X', 'DEBT_Y') }).gates.M3.status === 'FAIL');
  want('SM-15 có phép kiểm nhưng chưa chứng minh bắt được lỗi ⇒ không M3', codes(variant({ table: `${TABLE.split('\n').slice(0, 3).join('\n')}\n` }), 'M3').includes('DETECTION_NOT_PROVEN'));
  want('SM-16 thiếu ca âm ⇒ không M2', codes(variant({ table: TABLE.split('\n').filter((x) => !x.includes('negative')).join('\n') }), 'M2').includes('NEGATIVE_NOT_BOUND'));
  want('SM-17 nối quy tắc không có ⇒ FAIL, không bỏ qua', codes(variant({ table: `${TABLE}| R09 | positive | \`test/a.test.ts\` | trả đúng |\n` }), 'M2').includes('BINDING_INVALID'));
  const exempt = (where) => variant({ table: TABLE.replace(/\| R01 \| check[\s\S]*/, `| R01 | na-check | ${where} | không quan sát được lúc chạy |\n`) }).gates.M3.status;
  want('SM-18 miễn phép kiểm không có PR rà ⇒ FAIL; có PR và lý do ⇒ PASS', exempt('-') === 'FAIL' && exempt(`o/app#1@${c0}`) === 'PASS');
  const unread = variant({}, 'chưa có\n');
  want('SM-19 chưa ai rà ⇒ chưa đạt M1, nhưng phần máy vẫn PASS', unread.level === 0 && unread.gates.M1.mapping === 'PASS' && unread.gates.M2.status === 'PASS');
  want('SM-20 phiếu rà cho version cũ không dùng cho version mới', variant({ version: '0.2.0' }).level === 0);
  want('SM-21 mâu thuẫn chưa giải ⇒ M1 BLOCKED', variant({ extra: '\n## Mâu thuẫn chưa giải\n\ntài liệu khác mã\n' }).gates.M1.status === 'BLOCKED');
  l.put(FILE, silkText(c0, { meta: { title: 'Tên khác' } })); l.commit('quên index');
  want('SM-22 index cũ ⇒ M1 STALE', codes(one(), 'M1').includes('INDEX_STALE'));
}
/** Bằng chứng mất hiệu lực khi nguồn hoặc test đổi. */
function freshnessCases(want, { l, c0, all, one }) {
  const c = saveSilk(l, silkText(c0)); l.reset(); l.book({ commit: c });
  l.put('src/a.ts', CODE.replace('return 1', 'return 2')); l.commit('đổi hàm khác');
  want('SM-23 đổi hàm khác cùng tệp ⇒ bằng chứng còn dùng được', one().level === 3);
  l.put('src/a.ts', CODE.replace('return n', 'return n + 1')); l.commit('đổi hàm được dẫn');
  const r = all(), s = r.repos[0].silks[0];
  want('SM-24 đổi đúng hàm được dẫn ⇒ M1 và M2 STALE', s.level === 0 && s.gates.M1.status === 'STALE' && s.gates.M2.status === 'STALE' && r.summary.evidence_freshness.num === 0);
  l.put('src/a.ts', CODE); l.put('test/a.test.ts', `${TEST}// sửa\n`); l.commit('đổi test');
  want('SM-25 đổi tệp test ⇒ M2 STALE', one().gates.M2.status === 'STALE');
  l.put('test/a.test.ts', TEST); l.commit('trả test');
  l.put('src/a.ts', '// đang sửa\n');
  want('SM-26 cây bẩn ⇒ không Silk nào đạt M1', codes(one(), 'M1').includes('TREE_DIRTY'));
  l.put('src/a.ts', CODE);
}
function bindCommandCases(want, { l, c0 }) {
  saveSilk(l, silkText(c0, { table: '' }));
  const bind = (role, target) => silkBind(l.repo, { id: 'debt.pay', rule: 'R01', role, target });
  want('SM-27 bind thêm dòng; chạy lại không thêm', bind('positive', 'test/a.test.ts::trả đúng').added && bind('negative', 'test/a.test.ts::từ chối số âm').added && !bind('positive', 'test/a.test.ts::trả đúng').added);
  want('SM-28 bind từ chối ca bịa, vai lạ, đường dẫn ra ngoài', refused(() => bind('positive', 'test/a.test.ts::ca bịa')) && refused(() => bind('vai-la', 'test/a.test.ts::trả đúng')) && refused(() => bind('positive', '../x.ts::trả đúng')));
  want('SM-29 sợi sau bind vẫn qua silk.check', bindingsOf(readFileSync(join(l.repo, FILE), 'utf8')).length === 2 && check(l.repo).findings.length === 0);
}
/** M4 và M5: biên nhận, báo cáo, lượt của việc, lượt theo dõi. */
function reuseCases(want, { l, root, c0, one }) {
  const base = saveSilk(l, silkText(c0));
  const add = (o) => { l.put(`docs/silk/intake/${o.task}.json`, startFor({ base, ...o })); return l.commit(`intake ${o.task}`); };
  const T1 = { task: 'T1', decision: 'REUSE', ids: ['debt.pay'] };
  const score = (o = {}) => { l.reset(); const run = l.book({ commit: base, at: at(1) }); l.book({ commit: base, at: at(2), report: reportFor(l, { ...T1, base, runs: [run], ...o }) }); return one(); };
  add(T1);
  l.reset(); l.book({ commit: base, at: at(1) });
  want('SM-30 biên nhận tự khai, không có báo cáo kiểm được ⇒ không M4', one().level === 3);
  want('SM-31 tra Silk sau khi đã viết mã ⇒ không M4', score({ before: false }).level === 3);
  want('SM-32 việc giả lập ⇒ không M4', score({ mode: 'fixture' }).level === 3);
  want('SM-33 lượt test của việc không có thật ⇒ không M4', score({ runs: ['20261201T000000000Z-ffffffffffffffff'] }).level === 3);
  const ok = score();
  want('SM-34 tra trước mã + báo cáo + lượt PASS ⇒ M4; chưa có M5', ok.level === 4 && ok.gates.M4.proven === 1 && ok.gates.M5.closed === 0);
  add({ ...T1, base: c0 });
  want('SM-35 Silk chưa có lúc bắt đầu việc ⇒ không phải dùng lại', score().level === 3);
  add(T1); add({ task: 'T2', decision: 'EVOLVE', ids: ['debt.pay'] });
  const two = (day, second = {}) => {
    l.reset(); const run = l.book({ commit: base, at: at(1) });
    l.book({ commit: base, at: at(2), report: reportFor(l, { ...T1, base, runs: [run] }) });
    l.book({ commit: base, at: at(3), report: reportFor(l, { task: 'T2', decision: 'EVOLVE', ids: ['debt.pay'], base, runs: [run], ...second }) });
    l.book({ commit: base, at: at(day) }); return one();
  };
  want('SM-36 hai vòng, theo dõi đúng mốc 3 ngày ⇒ M5', two(6).level === 5);
  const early = two(5);
  want('SM-37 việc thứ hai mới qua 2 ngày ⇒ chỉ một vòng khép, chưa M5', early.level === 4 && early.gates.M5.closed === 1);
  const twice = two(11, { task: 'T1', decision: 'REUSE' });
  want('SM-38 một việc nộp hai lần vẫn là một vòng', twice.level === 4 && twice.gates.M5.closed === 1);
  const o = lab(root, 'shop'); o.put('src/a.ts', CODE); const oc = o.commit('mã');
  o.put(FILE, silkText(oc, { table: '', meta: { repo: 'o/shop', derived_from: '[o/app:debt.pay]' } })); o.commit('silk');
  l.reset(); l.book({ commit: base, at: at(1) });
  const said = maturity([{ dir: l.repo, evidence: l.ledger }, { dir: o.repo, evidence: o.ledger }]).repos[0].silks[0];
  want('SM-39 derived_from chỉ là tự khai: hiện ra, không tính M4', said.level === 3 && said.gates.M4.declared.join() === 'o/shop:debt.pay' && said.gates.M4.proven === 0);
  // [2026-12-26 11:05 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-10 G9 — dùng lại xuyên repo: repo khác tra trước mã, REUSE `o/app:debt.pay@0.1.0`, có báo cáo + lượt PASS ⇒ proven_cross_repo; bản báo cáo cũ bỏ id có `:` ⇒ không có version ⇒ không tính
  const K1 = { task: 'K1', decision: 'REUSE', ids: ['o/app:debt.pay'] };
  o.put(`docs/silk/intake/${K1.task}.json`, startFor({ base: oc, ...K1 })); const ok1 = o.commit('intake K1');
  const crossRef = { ref: 'o/app:debt.pay', version: '0.1.0', before_version: null, rules_changed: [], rules_used: ['R01'] };
  const across = (silks) => {
    l.reset(); l.book({ commit: base, at: at(1) }); o.reset();
    const run = o.book({ commit: ok1, at: at(2) }), rep = reportFor(o, { ...K1, base: ok1, runs: [run] });
    o.book({ commit: ok1, at: at(3), report: { ...rep, knowledge: { ...rep.knowledge, silks } } });
    return maturity([{ dir: l.repo, evidence: l.ledger }, { dir: o.repo, evidence: o.ledger }]).repos[0].silks[0];
  };
  const crossOk = across([crossRef]);
  want('SM-40 repo khác tra trước mã, REUSE có version + lượt PASS ⇒ M4 proven_cross_repo', crossOk.gates.M4.proven_cross_repo === 1 && crossOk.level === 4);
  const crossNoVer = across([{ ...crossRef, version: '' }]);
  want('SM-41 dùng lại xuyên repo không ghim version ⇒ không tính', crossNoVer.gates.M4.proven_cross_repo === 0 && crossNoVer.level === 3);
}
/** Trust Silk gốc: ca lấy từ catalog, phiếu rà là ô `review`; đổi mã của gói ⇒ bằng chứng cũ. */
function catalogCases(want, l) {
  const file = 'packages/p/test/s.test.mjs', cat = 'docs/trust/stability-properties.json';
  const prop = (review) => JSON.stringify({ properties: [{ id: 'TS-03', revision: 1, invariant: 'i', scope: 's', oracle: 'o', review, verifiers: ['positive', 'negative'].map((role) => ({ role, file, names: [`STAB TS-03 ${role}`] })) }] });
  l.put('packages/p/src/a.ts', CODE); l.put(file, 'x\n'); l.put(cat, prop(null));
  const pin = l.commit('mã');
  const text = silkText(pin, { table: '', meta: { id: 'trust.retry', kind: 'trust', property_refs: '[TS-03]', repo: 'o/core' } }).split('src/a.ts#pay').join(`${cat}#TS-03`).split('`src/a.ts`').join(`\`${cat}\``);
  l.put('docs/silk/trust.retry.silk.md', text); l.put('docs/silk/index.json', `${JSON.stringify(buildIndex(l.repo), null, 2)}\n`);
  const one = () => maturity([{ dir: l.repo, evidence: l.ledger }]).repos[0].silks[0];
  l.book({ commit: l.commit('silk'), file, cases: [['STAB TS-03 positive: x', 'pass'], ['STAB TS-03 negative: y', 'pass']] });
  const a = one();
  want('SM-41 trust gốc: ca lấy từ catalog, M2 PASS, chưa đạt M1 vì chủ chưa duyệt thuộc tính', a.level === 0 && a.gates.M2.status === 'PASS' && codes(a, 'M1').join() === 'SCOPE_NOT_REVIEWED');
  l.put(cat, prop({ by: 'owner' })); l.commit('duyệt');
  want('SM-42 duyệt thuộc tính không làm bằng chứng cũ đi', one().gates.M2.status === 'PASS');
  l.put('packages/p/src/a.ts', `${CODE}// đổi\n`); l.commit('đổi mã gói');
  want('SM-43 mã của gói đổi ⇒ bằng chứng trust STALE', one().gates.M2.status === 'STALE');
}

export function maturitySelfTest(want) {
  const root = mkdtempSync(join(tmpdir(), 'silk-mat-'));
  try {
    const l = lab(root, 'app');
    l.put('src/a.ts', CODE); l.put('src/diag.ts', "export const C = { code: 'DEBT_X' };\n"); l.put('test/a.test.ts', TEST);
    const c0 = l.commit('mã'), c1 = saveSilk(l, silkText(c0));
    const all = () => maturity([{ dir: l.repo, evidence: l.ledger }]);
    const t = { l, root, c0, c1, all, one: () => all().repos[0].silks[0] };
    want('SM-0 sợi có mục Kiểm chứng vẫn qua silk.check', check(l.repo).findings.length === 0);
    evidenceCases(want, t); bindingCases(want, t); freshnessCases(want, t); bindCommandCases(want, t); reuseCases(want, t);
    const xml = '<testcase name="a &quot;b&quot;" file=".\\t\\x.mjs"/><testcase name="c" classname="test"><error/></testcase><testcase name="d"><skipped/></testcase>';
    want('SM-40 JUnit: hỏng, bỏ qua, ký tự thoát, đường dẫn Windows', junitCases(xml).map((c) => `${c.name}|${c.file}|${c.status}`).join(';') === 'a "b"|t/x.mjs|pass;c|null|fail;d|null|skip');
    catalogCases(want, lab(root, 'core'));
  } finally { rmSync(root, { recursive: true, force: true }); }
}
