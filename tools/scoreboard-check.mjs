#!/usr/bin/env node
// [2026-12-05 02:58 PM Johnny Chu - Chu Hoàng Anh] SCOREBOARD-0.1 — bộ kiểm bizcity_adoption_scoreboard@1: danh mục chỉ số đúng khuôn; số đo (actuals) không số giả (R-SB-1…3).
//   node tools/scoreboard-check.mjs                                   # tự kiểm danh mục docs/standard/metrics/opensilk-agent-adoption.json
//   node tools/scoreboard-check.mjs --actuals <tệp actuals.json>      # + kiểm số đo của một repo (vd opensilk-growth registry/scoreboard-actuals.json)
//   node tools/scoreboard-check.mjs --self-test                       # ca dương / âm có sẵn
// Mã thoát: 0 ĐẠT · 1 có lỗi · 2 dùng sai.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CATALOG = join(ROOT, 'docs/standard/metrics/opensilk-agent-adoption.json');
const GROUPS = ['ZF', 'PE', 'AD', 'BR', 'FW', 'TR', 'OP', 'AP'];
const UNITS = ['seconds', 'minutes', 'hours', 'days', 'percent', 'count', 'per_1000_runs'];
const CHECKPOINTS = ['D30', 'D90', 'D180', 'D365'];
const STATUSES = ['unknown', 'pass', 'miss', 'blocked', 'observe'];

export function checkCatalog(c) {
  const errs = [];
  if (c?.schema !== 'bizcity_adoption_scoreboard@1') errs.push('schema phải là bizcity_adoption_scoreboard@1');
  if (!/^\d+\.\d+\.\d+$/.test(c?.metric_schema_version ?? '')) errs.push('metric_schema_version phải là semver');
  const ids = new Set();
  for (const m of c?.metrics ?? []) {
    const at = m?.id ?? '?';
    if (!/^(ZF|PE|AD|BR|FW|TR|OP|AP)\d{2}$/.test(at)) errs.push(`${at}: id sai khuôn`);
    if (ids.has(at)) errs.push(`${at}: trùng id`); ids.add(at);
    if (!GROUPS.includes(m.group) || m.group !== at.slice(0, 2)) errs.push(`${at}: group không khớp id`);
    if (!UNITS.includes(m.unit)) errs.push(`${at}: đơn vị lạ "${m.unit}"`);
    if (m.baseline !== null) errs.push(`${at}: baseline phải null cho tới khi đo (đo rồi ghi vào actuals, không vào danh mục)`);
    if (m.kind === 'target') {
      if (!['<=', '>=', '=='].includes(m.comparison)) errs.push(`${at}: comparison lạ`);
      for (const k of CHECKPOINTS) if (typeof m.targets?.[k] !== 'number') errs.push(`${at}: thiếu mục tiêu ${k}`);
    } else if (m.kind === 'observe') {
      if (m.comparison !== null || CHECKPOINTS.some((k) => m.targets?.[k] !== null)) errs.push(`${at}: chỉ số observe không có mục tiêu`);
    } else errs.push(`${at}: kind phải là target | observe`);
    if (typeof m.mandatory_gate !== 'boolean') errs.push(`${at}: thiếu mandatory_gate`);
    if (m.mandatory_gate && m.comparison !== '==') errs.push(`${at}: cổng bắt buộc phải là "==" (fail-closed)`);
    if (!m.evidence_source || !m.owner_role) errs.push(`${at}: thiếu evidence_source / owner_role`);
  }
  if (!(c?.metrics?.length > 0)) errs.push('danh mục rỗng');
  return errs;
}

const meets = (m, cp, v) => {
  const t = m.targets[cp];
  return m.comparison === '<=' ? v <= t : m.comparison === '>=' ? v >= t : v === t;
};

/** R-SB-1…3: số đo không giả. Trả danh sách lỗi (rỗng = đạt). */
export function checkActuals(a, c) {
  const errs = [];
  const byId = new Map((c.metrics ?? []).map((m) => [m.id, m]));
  const seen = new Set();
  if (a?.metric_schema_version !== c.metric_schema_version) errs.push(`actuals ghi metric_schema_version ${a?.metric_schema_version}, danh mục ${c.metric_schema_version}`);
  for (const r of a?.actuals ?? []) {
    const at = `${r?.metric_id ?? '?'}@${r?.checkpoint ?? '?'}/${r?.scope ?? '?'}`;
    const m = byId.get(r?.metric_id);
    if (!m) { errs.push(`${at}: không có trong danh mục`); continue; }
    const key = `${r.metric_id}|${r.checkpoint}|${r.scope}|${r.cohort ?? ''}`;
    if (seen.has(key)) errs.push(`${at}: trùng dòng`); seen.add(key);
    if (!CHECKPOINTS.includes(r.checkpoint) && r.checkpoint !== 'D0') errs.push(`${at}: checkpoint lạ`);
    if (!STATUSES.includes(r.status)) errs.push(`${at}: trạng thái lạ "${r.status}"`);
    if (!r.scope) errs.push(`${at}: thiếu scope`);
    if (r.unit && r.unit !== m.unit) errs.push(`${at}: đơn vị ${r.unit} ≠ danh mục ${m.unit}`);
    if (r.status === 'observe' && m.kind !== 'observe') errs.push(`${at}: "observe" chỉ cho chỉ số không mục tiêu`);
    if ((r.status === 'pass' || r.status === 'miss') && m.kind === 'observe') errs.push(`${at}: chỉ số observe không pass / miss`);
    if (r.status === 'blocked' && !r.next_action) errs.push(`${at}: blocked cần next_action`);
    if (r.status === 'pass' || r.status === 'miss') {
      const miss = ['value', 'sample_count', 'evidence_ref', 'measured_at'].filter((k) => r[k] === null || r[k] === undefined || r[k] === '');
      if (miss.length) errs.push(`${at}: ${r.status} thiếu ${miss.join(', ')} (R-SB-1 — không số giả)`);
      else {
        if (!(r.sample_count > 0)) errs.push(`${at}: sample_count phải > 0`);
        if (m.unit === 'percent' && r.denominator === 0) errs.push(`${at}: mẫu số 0 không cho ra tỷ lệ (R-SB-2)`);
        if (m.unit === 'percent' && typeof r.numerator === 'number' && typeof r.denominator === 'number' && r.denominator > 0
          && Math.abs((100 * r.numerator) / r.denominator - r.value) > 0.05) errs.push(`${at}: value ${r.value} ≠ ${r.numerator}/${r.denominator}`);
        const cp = r.checkpoint === 'D0' ? 'D30' : r.checkpoint;
        const ok = meets(m, cp, r.value);
        if (r.status === 'pass' && !ok) errs.push(`${at}: ghi pass nhưng ${r.value} không thoả ${m.comparison} ${m.targets[cp]}`);
        if (r.status === 'miss' && ok) errs.push(`${at}: ghi miss nhưng ${r.value} thoả mục tiêu`);
      }
    }
    if ('waiver' in r) errs.push(`${at}: không có miễn trừ (R-SB-3)`);
  }
  return errs;
}

export function summarize(a, c) {
  const out = {};
  for (const g of GROUPS) out[g] = { pass: 0, miss: 0, unknown: 0, blocked: 0, observe: 0, total: 0 };
  const latest = new Map();
  for (const r of a?.actuals ?? []) latest.set(r.metric_id, r);
  for (const m of c.metrics) {
    const s = latest.get(m.id)?.status ?? (m.kind === 'observe' ? 'observe' : 'unknown');
    out[m.group][s] += 1; out[m.group].total += 1;
  }
  return out;
}

function selfTest() {
  const c = JSON.parse(readFileSync(CATALOG, 'utf8'));
  const base = { metric_schema_version: c.metric_schema_version };
  const ok = (rows) => checkActuals({ ...base, actuals: rows }, c);
  const cases = [
    ['unknown không số', [{ metric_id: 'ZF03', checkpoint: 'D30', scope: 's', status: 'unknown', value: null }], 0],
    ['pass đủ trường, đạt', [{ metric_id: 'ZF03', checkpoint: 'D30', scope: 's', status: 'pass', value: 1, sample_count: 10, evidence_ref: 'x', measured_at: '2026-12-05' }], 0],
    ['pass thiếu bằng chứng', [{ metric_id: 'ZF03', checkpoint: 'D30', scope: 's', status: 'pass', value: 1, sample_count: 10, measured_at: 't' }], 1],
    ['pass mà không đạt', [{ metric_id: 'ZF03', checkpoint: 'D30', scope: 's', status: 'pass', value: 9, sample_count: 10, evidence_ref: 'x', measured_at: 't' }], 1],
    ['mẫu số 0', [{ metric_id: 'TR03', checkpoint: 'D30', scope: 's', status: 'pass', value: 100, sample_count: 1, evidence_ref: 'x', measured_at: 't', numerator: 0, denominator: 0 }], 1],
    ['miễn trừ cổng', [{ metric_id: 'TR02', checkpoint: 'D30', scope: 's', status: 'miss', value: 1, sample_count: 1, evidence_ref: 'x', measured_at: 't', waiver: 'ok' }], 1],
    ['observe pass', [{ metric_id: 'AD04', checkpoint: 'D30', scope: 's', status: 'pass', value: 1, sample_count: 1, evidence_ref: 'x', measured_at: 't' }], 1],
    ['id lạ', [{ metric_id: 'XX01', checkpoint: 'D30', scope: 's', status: 'unknown' }], 1],
  ];
  let bad = 0;
  for (const [name, rows, want] of cases) { const n = ok(rows).length; const pass = want === 0 ? n === 0 : n > 0; if (!pass) bad++; console.log(`${pass ? '✔' : '✖'} ${name}`); }
  return bad;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) process.exit(selfTest() ? 1 : 0);
  const c = JSON.parse(readFileSync(CATALOG, 'utf8'));
  const errs = checkCatalog(c).map((e) => `danh mục: ${e}`);
  const ai = args.indexOf('--actuals');
  let a = null;
  if (ai >= 0) { if (!args[ai + 1]) { console.error('--actuals <tệp>'); process.exit(2); } a = JSON.parse(readFileSync(args[ai + 1], 'utf8')); errs.push(...checkActuals(a, c)); }
  for (const e of errs) console.log(`✖ ${e}`);
  console.log(`KẾT LUẬN: ${errs.length ? 'KHÔNG ĐẠT' : 'ĐẠT'} (${c.metrics.length} chỉ số${a ? `, ${a.actuals.length} số đo` : ''}, ${errs.length} lỗi) — scoreboard`);
  process.exit(errs.length ? 1 : 0);
}
