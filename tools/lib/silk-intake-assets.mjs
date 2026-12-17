// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-17 09:26 AM Johnny Chu - Chu Hoàng Anh] ONE-SILK B — một việc, một biên nhận, nhiều quyết định theo TỪNG tài sản (Business Silk và Trust Silk):
//   bản kèm `native-intake-assets.json` đặt cạnh `native-intake-report.json` (bizcity_native_intake_report@1 giữ nguyên, cổng cohort UIU-05b không đọc tệp này).
//   Quyết định cuối suy từ diff như silk gate (thêm sợi = CREATE, sửa sợi = EVOLVE, khai REUSE), còn lại NO-OP; quyết định đầu đọc từ biên nhận `intake start`.
//   EVOLVE phải tăng version; REUSE / NO-OP không đổi version; đổi quyết định so với lúc tra cứu phải có lý do. Chỉ đọc Git, không ghi sổ, không gọi mạng.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parse } from '../silk.mjs';
import { gate } from './silk-gate.mjs';
import { contentOf } from './silk-content.mjs';
import { ownRepo } from './silk-library.mjs';
import { REPORT_SCHEMA } from './silk-intake-gate.mjs';

export const ASSETS_SCHEMA = 'bizcity_native_intake_assets@1';
export const ASSETS_FILE = 'native-intake-assets.json';
const DECISIONS = ['CREATE', 'EVOLVE', 'REUSE', 'NO-OP'];
const KINDS = ['business', 'trust', 'unknown'];
const PROBLEMS = ['VERSION_NOT_BUMPED', 'CREATE_EXISTED', 'CHANGED_WITHOUT_REASON', 'UNPLANNED_CHANGE', 'MISSING_SILK'];
const SHA = /^[0-9a-f]{40}$/;
const ID = /^(?:[\w.-]+\/[\w.-]+:)?[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/;
const tryGit = (repo, args) => { try { return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }); } catch { return null; } };
const keys = (o, want, opt = []) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every((k) => want.includes(k) || opt.includes(k)) && want.every((k) => k in o);

/** So hai version x.y.z: > 0 khi a mới hơn b. Version lạ ⇒ NaN (không coi là đã tăng). */
export function compareVersion(a, b) {
  const p = (v) => (/^\d+\.\d+\.\d+$/.test(String(v)) ? String(v).split('.').map(Number) : null);
  const x = p(a), y = p(b);
  if (!x || !y) return NaN;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/** Đọc `--assets id=DECISION,id2=DECISION`. Trả [{ id, decision }]; sai dạng ⇒ ném lỗi. */
export function parseAssetArgs(list) {
  return (list ?? []).filter(Boolean).map((item) => {
    const m = /^([^=\s]+)=(CREATE|EVOLVE|REUSE|NO-OP)$/.exec(String(item).trim());
    if (!m || !ID.test(m[1])) throw new Error(`--assets: "${item}" phải là <Silk ID>=CREATE|EVOLVE|REUSE|NO-OP`);
    return { id: m[1], decision: m[2] };
  });
}

/**
 * Dựng biên nhận nhiều tài sản cho một việc (base...head). `start` là biên nhận intake start (có thể có `asset_decisions`).
 * `changed_reasons` = { [id]: lý do } cho tài sản đổi quyết định so với lúc tra cứu.
 */
export function intakeAssets(repo, { task, base, head = 'HEAD', start = null, body = '', changed_reasons = {}, dir = 'docs/silk' } = {}) {
  const headSha = tryGit(repo, ['rev-parse', `${head}^{commit}`])?.trim();
  const baseSha = tryGit(repo, ['rev-parse', `${base}^{commit}`])?.trim();
  if (!task || !headSha || !baseSha) throw new Error('cần --task, --base, --head đọc được');
  const from = tryGit(repo, ['merge-base', baseSha, headSha])?.trim();
  const g = gate(repo, { base: baseSha, head: headSha, body, dir });
  const planned = new Map();
  for (const a of start?.asset_decisions ?? []) planned.set(a.id, a.decision);
  for (const id of start?.initial_decision?.ids ?? []) if (!planned.has(id)) planned.set(id, start.initial_decision.decision);
  const final = new Map();
  for (const d of g.decisions) for (const id of d.ids) if (!final.has(id) || d.from === 'diff') final.set(id, d.decision === 'ID' ? 'REUSE' : d.decision);
  const at = (ref, id) => {
    if (id.includes(':')) return null;
    const s = parse(tryGit(repo, ['show', `${ref}:${dir}/${id}.silk.md`]) ?? '');
    return s ? { meta: s.meta, rules: contentOf(s.meta, s.body).rules } : null;
  };
  const assets = [...new Set([...planned.keys(), ...final.keys()])].sort().map((id) => {
    const a = at(from, id), b = at(headSha, id);
    const meta = b?.meta ?? a?.meta;
    const decision = final.get(id) ?? 'NO-OP';
    const before = new Map((a?.rules ?? []).map((r) => [r.id, `${r.type}|${r.text}|${r.sources.join(',')}`]));
    const changed = (b?.rules ?? []).filter((r) => before.get(r.id) !== `${r.type}|${r.text}|${r.sources.join(',')}`).map((r) => r.id);
    for (const rid of before.keys()) if (!(b?.rules ?? []).some((r) => r.id === rid)) changed.push(rid);
    const out = {
      ref: id.includes(':') ? id : `${meta?.repo ?? ownRepo(repo) ?? 'unknown/unknown'}:${id}`,
      kind: id.includes(':') ? 'unknown' : KINDS.includes(meta?.kind) ? meta.kind : meta ? 'business' : 'unknown',
      initial: planned.get(id) ?? null,
      final: decision,
      version_before: a ? String(a.meta.version ?? '') : null,
      version_after: b ? String(b.meta.version ?? '') : null,
      rules_changed: [...new Set(changed)].sort(),
      problems: [],
    };
    if (changed_reasons[id]) out.changed_reason = String(changed_reasons[id]).slice(0, 400);
    const local = !id.includes(':');
    if (local && !a && !b) out.problems.push('MISSING_SILK');
    if (decision === 'EVOLVE' && !(compareVersion(out.version_after, out.version_before) > 0)) out.problems.push('VERSION_NOT_BUMPED');
    if (decision === 'CREATE' && a) out.problems.push('CREATE_EXISTED');
    if (out.initial && out.initial !== decision && !out.changed_reason) out.problems.push('CHANGED_WITHOUT_REASON');
    if (!out.initial && ['CREATE', 'EVOLVE'].includes(decision) && start && !out.changed_reason) out.problems.push('UNPLANNED_CHANGE');
    return out;
  });
  const by_kind = {};
  for (const x of assets) { by_kind[x.kind] ??= Object.fromEntries(DECISIONS.map((d) => [d, 0])); by_kind[x.kind][x.final] += 1; }
  return {
    schema_version: ASSETS_SCHEMA,
    task_id: task,
    repo: ownRepo(repo) ?? 'unknown/unknown',
    base_sha: from,
    head_sha: headSha,
    report_schema: REPORT_SCHEMA,
    planned: !!start,
    assets,
    by_kind,
    problems: assets.flatMap((x) => x.problems.map((p) => `${x.ref} ${p}`)),
  };
}

/** Khuôn biên nhận nhiều tài sản (khoá đóng). Trả danh sách lỗi; rỗng = đúng khuôn. */
export function checkAssets(r) {
  const e = [];
  if (!keys(r, ['schema_version', 'task_id', 'repo', 'base_sha', 'head_sha', 'report_schema', 'planned', 'assets', 'by_kind', 'problems'])) return ['khoá đầu sai'];
  if (r.schema_version !== ASSETS_SCHEMA) e.push('schema_version');
  if (!SHA.test(r.base_sha ?? '') || !SHA.test(r.head_sha ?? '')) e.push('base_sha / head_sha');
  if (r.report_schema !== REPORT_SCHEMA) e.push('report_schema');
  if (!Array.isArray(r.assets) || !r.assets.every((a) => keys(a, ['ref', 'kind', 'initial', 'final', 'version_before', 'version_after', 'rules_changed', 'problems'], ['changed_reason'])
    && ID.test(String(a.ref).replace(/^[\w.-]+\/[\w.-]+:/, 'x/y:')) && KINDS.includes(a.kind) && DECISIONS.includes(a.final) && (a.initial === null || DECISIONS.includes(a.initial))
    && Array.isArray(a.rules_changed) && Array.isArray(a.problems) && a.problems.every((p) => PROBLEMS.includes(p)))) e.push('assets sai');
  if (new Set((r.assets ?? []).map((a) => a.ref)).size !== (r.assets ?? []).length) e.push('tài sản trùng');
  if (!Array.isArray(r.problems)) e.push('problems sai');
  return e;
}


// [2026-12-17 09:26 AM Johnny Chu - Chu Hoàng Anh] ONE-SILK B — đi trọn trên repo tạm: một việc Business NO-OP + Trust EVOLVE; không tăng version; đổi quyết định thiếu lý do; REUSE; đổi ngoài kế hoạch
export function intakeAssetsSelfTest(want, { intakeStart, intakeReport, checkReport }) {
  const dir = mkdtempSync(join(tmpdir(), 'silk-assets-'));
  try {
    const run = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const put = (f, t) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t); };
    run('init', '-q'); run('config', 'user.email', 't@example.invalid'); run('config', 'user.name', 't'); run('config', 'core.autocrlf', 'false'); run('remote', 'add', 'origin', 'https://github.com/o/r.git');
    put('src/a.ts', 'export function canChange() { return 1; }\n'); put('test/a.test.ts', 'export const guard = 1;\n'); run('add', '-A'); run('commit', '-qm', 'base');
    const c0 = run('rev-parse', 'HEAD').trim();
    const silk = (id, kind, v, text, src) => `---\nsilk: bizcity_silk_thread@1\n${kind === 'trust' ? 'kind: trust\nproperty_refs: [TS-03]\n' : ''}id: ${id}\ntitle: T ${id}\nintent: ý định ${id}\nversion: ${v}\nlanguage: vi\nrepo: o/r\ncommit: ${c0}\nupdated: 2026-12-17\norigin: native\nspec: decided\nimplementation: implemented\nverification: reported\nacceptance: pending\nsharing: repo\n---\n\n## Ý định\nx\n\n## Quy tắc hiện hành\n\n| ID | Quy tắc | Nguồn |\n|---|---|---|\n| R01 | ${text} | \`${src}\` |\n`;
    const BIZ = 'sales.adjust', TRUST = 'trust.no-double-post';
    put(`docs/silk/${BIZ}.silk.md`, silk(BIZ, 'business', '0.1.0', 'chỉ điều chỉnh phiếu đã ghi sổ', 'src/a.ts#canChange'));
    put(`docs/silk/${TRUST}.silk.md`, silk(TRUST, 'trust', '0.1.0', 'thử lại không đảo bút toán lần hai', 'test/a.test.ts#guard'));
    run('add', '-A'); run('commit', '-qm', 'silks'); run('branch', 'base');
    const flow = (name, { assets = [], bump = true, msg = '', trustEdit = true, startIt = true } = {}) => {
      run('checkout', '-q', '-B', name, 'base');
      if (startIt) { intakeStart(dir, { task: name, ref: `NT-${name}`, target: 'dev', query: 'thử lại không đảo bút toán', decision: 'EVOLVE', ids: [TRUST], assets }); run('add', '-A'); run('commit', '-qm', 'intake'); }
      put('src/a.ts', `export function canChange() { return 2; } // ${name}\n`); run('add', '-A'); run('commit', '-qm', 'code');
      if (trustEdit) put(`docs/silk/${TRUST}.silk.md`, silk(TRUST, 'trust', bump ? '0.2.0' : '0.1.0', 'thử lại không đảo bút toán lần hai, kể cả khi điều chỉnh', 'test/a.test.ts#guard'));
      run('add', '-A'); run('commit', '-qm', `silk${msg ? '\n\n' + msg : ''}`, '--allow-empty');
      const head = run('rev-parse', 'HEAD').trim();
      let start = null; try { start = JSON.parse(run('show', `${head}:docs/silk/intake/${name}.json`)); } catch { start = null; }
      return { head, start };
    };
    const of = (r, id) => r.assets.find((a) => a.ref === `o/r:${id}`);
    const f1 = flow('t1', { assets: [{ id: BIZ, decision: 'NO-OP' }, { id: TRUST, decision: 'EVOLVE' }] });
    const a1 = intakeAssets(dir, { task: 't1', base: 'base', head: f1.head, start: f1.start });
    want('ONE-SILK B: một việc, hai tài sản — Business NO-OP, Trust EVOLVE 0.1.0 → 0.2.0, quy tắc R01 đổi, không vấn đề, đúng khuôn', checkAssets(a1).length === 0 && !a1.problems.length
      && of(a1, BIZ)?.kind === 'business' && of(a1, BIZ)?.final === 'NO-OP' && of(a1, BIZ)?.version_after === '0.1.0'
      && of(a1, TRUST)?.kind === 'trust' && of(a1, TRUST)?.final === 'EVOLVE' && of(a1, TRUST)?.version_after === '0.2.0' && of(a1, TRUST)?.rules_changed.join() === 'R01'
      && a1.by_kind.business['NO-OP'] === 1 && a1.by_kind.trust.EVOLVE === 1);
    run('checkout', '-q', f1.head);
    const rep = intakeReport(dir, { task: 't1', base: 'base', head: f1.head, pr: 1, contributor: 'c', mode: 'fixture', runs: [], compare: 'CLEAR', manual: { routine_silk_authoring: 0, approvals: 0, clarifications: 0 } });
    want('ONE-SILK B: báo cáo strict bizcity_native_intake_report@1 của cùng việc vẫn đúng khuôn, không thêm khoá (cohort UIU-05b không đổi)', checkReport(rep).length === 0 && !('asset_decisions' in rep) && rep.final_decision.decision === 'EVOLVE');
    const f2 = flow('t2', { assets: [{ id: TRUST, decision: 'EVOLVE' }], bump: false });
    want('ONE-SILK B: sửa quy tắc Trust Silk mà không tăng version ⇒ VERSION_NOT_BUMPED', of(intakeAssets(dir, { task: 't2', base: 'base', head: f2.head, start: f2.start }), TRUST)?.problems.join() === 'VERSION_NOT_BUMPED');
    const f3 = flow('t3', { assets: [{ id: BIZ, decision: 'EVOLVE' }, { id: TRUST, decision: 'EVOLVE' }] });
    const noWhy = of(intakeAssets(dir, { task: 't3', base: 'base', head: f3.head, start: f3.start }), BIZ);
    const why = of(intakeAssets(dir, { task: 't3', base: 'base', head: f3.head, start: f3.start, changed_reasons: { [BIZ]: 'quy tắc kế toán không đổi, chỉ sửa bảo vệ kỹ thuật' } }), BIZ);
    want('ONE-SILK B: lúc tra định EVOLVE Business, cuối cùng NO-OP ⇒ thiếu lý do là CHANGED_WITHOUT_REASON; có lý do thì nhận', noWhy?.final === 'NO-OP' && noWhy.problems.join() === 'CHANGED_WITHOUT_REASON' && why?.problems.length === 0 && !!why.changed_reason);
    const f4 = flow('t4', { assets: [{ id: BIZ, decision: 'REUSE' }, { id: TRUST, decision: 'EVOLVE' }], msg: `Silk: REUSE ${BIZ}` });
    const a4 = of(intakeAssets(dir, { task: 't4', base: 'base', head: f4.head, start: f4.start }), BIZ);
    want('ONE-SILK B: REUSE không tăng version, không vấn đề', a4?.final === 'REUSE' && a4.version_before === a4.version_after && a4.problems.length === 0);
    const f5 = flow('t5', { assets: [{ id: BIZ, decision: 'NO-OP' }] });
    const f6 = flow('t6', { startIt: false });
    want('ONE-SILK B: sửa Trust Silk ngoài kế hoạch đã khai ⇒ UNPLANNED_CHANGE; việc không có biên nhận start ⇒ không đoán kế hoạch', of(intakeAssets(dir, { task: 't5', base: 'base', head: f5.head, start: { ...f5.start, initial_decision: { decision: 'NO-OP', ids: [] } } }), TRUST)?.problems.join() === 'UNPLANNED_CHANGE'
      && intakeAssets(dir, { task: 't6', base: 'base', head: f6.head, start: f6.start }).planned === false && of(intakeAssets(dir, { task: 't6', base: 'base', head: f6.head, start: null }), TRUST)?.problems.length === 0);
    let bad = 0;
    try { parseAssetArgs(['sales.adjust=MAYBE']); } catch { bad++; }
    try { parseAssetArgs(['../x=EVOLVE']); } catch { bad++; }
    want('ONE-SILK B: --assets sai dạng bị từ chối; khoá lạ trong biên nhận bị checkAssets bắt', bad === 2 && checkAssets({ ...a1, extra: 1 }).length > 0 && checkAssets({ ...a1, assets: [{ ...a1.assets[0], final: 'MAYBE' }] }).length > 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
