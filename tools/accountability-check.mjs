#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-21 09:52 PM Johnny Chu - Chu Hoàng Anh] BA-13 — bộ kiểm bizcity_accountability@1 (docs/standard/BIZCITY-ACCOUNTABILITY-v1.md). Không phụ thuộc gói ngoài (R-PLAT-5).
//
//   node tools/accountability-check.mjs                       # danh mục ca + bảng bước mẫu (SC-BA-1)
//   node tools/accountability-check.mjs score <evidence.json> [--lanes <scoreboard-lich-su.jsonl>] [--md <ra.md>] [--append <lich-su.jsonl>]   # điểm BA-13 (SC-BA-2)
//   node tools/accountability-check.mjs day <day.json>        # đếm một ngày trên tập điểm dự kiến (SC-BA-3)
//   node tools/accountability-check.mjs steps <steps.json>    # bảng bước đủ trường chưa (SC-BA-4)
//   node tools/accountability-check.mjs --self-test
//   thêm --json: kết quả máy đọc. Thoát 0 chỉ khi đạt; chặn, chưa đủ, chưa đo thoát 1; tệp sai khuôn thoát 2.
//
// Công cụ kiểm hình dạng và phép đếm. Nó không mở biên nhận trong Evidence Ledger, không xác minh chữ ký số và không thay người nghiệm thu.

import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, validate } from './lib/json-schema.mjs';

const DIR = join(ROOT, 'schema/accountability');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const SCHEMA = readJson(join(DIR, 'accountability.schema.json'));
const CASES = readJson(join(DIR, 'cases.json'));
const IDS = Object.keys(CASES.cases);
const shape = (def, v) => validate(SCHEMA, { $ref: `#/$defs/${def}` }, v);
const must = (def, v) => { const e = shape(def, v); if (e.length) throw new Error(`tệp sai khuôn ${def}:\n  ${e.join('\n  ')}`); };
const ms = (iso) => { const t = new Date(iso).getTime(); if (Number.isNaN(t)) throw new Error(`thời điểm không có thật: ${iso}`); return t; };

/* ── SC-BA-1: danh mục ── */
function checkCatalog(cat = CASES) {
  const out = [], listed = cat.groups.flatMap((g) => g.cases), ids = Object.keys(cat.cases);
  if (ids.length !== 20 || cat.points_per_case !== 5) out.push(`mẫu số phải là 20 ca × 5 điểm, đang có ${ids.length} × ${cat.points_per_case}`);
  for (const id of ids) if (listed.filter((x) => x === id).length !== 1) out.push(`${id} phải thuộc đúng một nhóm`);
  for (const id of listed) if (!cat.cases[id]) out.push(`nhóm nhắc ${id} không có trong danh mục`);
  for (const g of cat.groups) if (g.cases.length !== 4) out.push(`nhóm ${g.id} phải có 4 ca`);
  return out;
}

/* ── SC-BA-2: điểm BA-13 ── */
const hasProof = (r, asOf) => !!r?.receipt && ms(r.receipt.finished_at) <= asOf;
/** Lỗi luôn là lỗi, kể cả khi thiếu biên nhận. Đạt mà thiếu biên nhận thì không phải đạt. */
function stateOf(r, asOf) {
  if (!r || r.outcome === 'not_run') return 'not_run';
  if (r.outcome === 'fail') return 'fail';
  if (!hasProof(r, asOf)) return 'no_proof';
  return r.outcome === 'stale' || (r.receipt.valid_until && ms(r.receipt.valid_until) < asOf) ? 'stale' : 'pass';
}
const WORST = ['fail', 'no_proof', 'stale', 'not_run', 'pass'];

export function score(ev) {
  must('evidence', ev);
  if (ev.suite !== CASES.suite) throw new Error(`bộ kiểm ${ev.suite} khác danh mục ${CASES.suite}`);
  const asOf = ms(ev.as_of), seen = new Map();
  for (const r of ev.results) {
    const def = CASES.cases[r.case], key = `${r.case}|${r.branch ?? ''}`;
    if (!def) throw new Error(`${r.case} không có trong bộ kiểm`);
    if (def.branches ? !def.branches.includes(r.branch) : r.branch !== undefined) throw new Error(`${r.case}: nhánh ${r.branch ?? '(trống)'} không hợp lệ`);
    if (seen.has(key)) throw new Error(`${key} khai hai lần: mỗi ca một kết quả`);
    seen.set(key, r);
  }
  const cases = IDS.map((id) => {
    const parts = (CASES.cases[id].branches ?? ['']).map((branch) => { const r = seen.get(`${id}|${branch}`); return { branch, r, state: stateOf(r, asOf) }; });
    const state = WORST.find((s) => parts.some((p) => p.state === s));
    return {
      id, state, points: state === 'pass' ? CASES.points_per_case : 0,
      executed: state === 'pass' || parts.some((p) => p.state === 'fail' && hasProof(p.r, asOf)),
      parts: parts.map((p) => ({ branch: p.branch, state: p.state })), ci: parts.map((p) => p.r?.receipt?.ci_url).filter(Boolean),
    };
  });
  const count = (list) => Object.fromEntries(WORST.map((s) => [s, list.filter((c) => c.state === s).length]));
  const sum = (list) => list.reduce((s, c) => s + c.points, 0);
  const counts = count(cases), executed = cases.filter((c) => c.executed).length;
  return {
    schema: 'bizcity_accountability_score@1', suite: CASES.suite, as_of: ev.as_of, scope: ev.scope, simulated: ev.simulated, denominator: IDS.length,
    counts, points: sum(cases), executed, coverage: executed / IDS.length,
    verdict: counts.fail ? 'CHẶN' : counts.pass === IDS.length ? 'ĐẠT BỘ AC' : 'CHƯA ĐỦ',
    groups: CASES.groups.map((g) => { const l = cases.filter((c) => g.cases.includes(c.id)); return { id: g.id, title: g.title, counts: count(l), points: sum(l), max: g.cases.length * CASES.points_per_case }; }),
    cases,
  };
}

/* ── SC-BA-3: một ngày ── */
export function day(d) {
  must('day', d);
  const base = { schema: 'bizcity_accountability_day_result@1', business_date: d.business_date, as_of: d.as_of, scope: d.scope, simulated: d.simulated };
  const notMeasured = (why) => ({ ...base, measured: false, green: false, verdict: 'CHƯA ĐO', why });
  if (!d.expected || !d.schedule_ref) return notMeasured('không có lịch đáng tin cậy nên không có mẫu số');
  const expected = new Set(d.expected), excluded = d.excluded ?? [];
  if (expected.size !== d.expected.length) return notMeasured('lịch có mã điểm trùng');
  const both = excluded.filter((x) => expected.has(x.id)).map((x) => x.id);
  if (both.length) return notMeasured(`điểm vừa phải mở vừa được loại: ${both.join(', ')}`);
  const by = new Map(), unexpected = new Set(), duplicated = new Set(), withoutBasis = [];
  for (const r of d.reported) {
    if (!expected.has(r.id)) { unexpected.add(r.id); continue; }
    let state = r.state;
    if (state === 'carried' && !r.carry) { state = 'blocked'; withoutBasis.push(r.id); }
    if (by.has(r.id)) { duplicated.add(r.id); if (by.get(r.id) !== state) state = 'unknown'; }
    by.set(r.id, state);
  }
  const counts = { clean: 0, carried: 0, blocked: 0, waiting: 0, recheck: 0, unknown: 0 };
  for (const id of expected) counts[by.get(id) ?? 'unknown']++;
  const n = expected.size, green = n > 0 && counts.clean === n && !unexpected.size && !duplicated.size;
  return {
    ...base, measured: true, green, verdict: green ? 'ĐẠT' : 'CẦN THEO DÕI', expected: n, excluded: excluded.length, counts,
    follow_up: n - counts.clean, not_effective: n - counts.clean - counts.carried,
    clean_rate: n ? counts.clean / n : null, effective_rate: n ? (counts.clean + counts.carried) / n : null,
    missing: [...expected].filter((id) => !by.has(id)), unexpected: [...unexpected], duplicated: [...duplicated], carried_without_basis: withoutBasis,
  };
}

/* ── SC-BA-4: bảng bước ── */
export function steps(s) {
  const out = shape('steps', s), names = Array.isArray(s?.steps) ? s.steps.map((x) => x?.step) : [];
  names.forEach((n, i) => { if (n && names.indexOf(n) !== i) out.push(`$.steps[${i}].step: trùng "${n}"`); });
  return out;
}

/* ── bản đọc BA-SCOREBOARD.md ── */
const LABEL = { pass: 'Đạt', fail: 'Lỗi', stale: 'Hết hiệu lực', no_proof: 'Thiếu căn cứ', not_run: 'Chưa chạy' };
const HEAD = { 'CHẶN': 'CHẶN', 'CHƯA ĐỦ': 'CHƯA ĐỦ BẰNG CHỨNG', 'ĐẠT BỘ AC': 'ĐẠT BỘ AC' };
const KETOAN = 'https://github.com/hoanganh8389/open-ketoan/blob/main/docs/dac-ta-nghiep-vu/chia-viec';
const STORE_DAY = Array.from({ length: 9 }, (_, i) => `L1-C${18 + i}`);

function laneSection(lanes) {
  const of = (row, kq) => Object.entries(row.ket_qua ?? {}).filter(([, v]) => v.kq === kq).map(([k]) => k);
  const last = lanes.at(-1), pass = of(last, 'DAT').filter((c) => STORE_DAY.includes(c)).length, fail = of(last, 'DO').filter((c) => STORE_DAY.includes(c)).length;
  const lane = (row, i) => (typeof row.diem?.[i] === 'number' ? row.diem[i].toFixed(1) : '—');
  return ['## Việc cần theo dõi trong Open Kế toán', '',
    `Ca đỏ theo lịch sử lane gần nhất — **${of(last, 'DO').join(', ') || 'không có'}**.  `,
    `Store Day BL-30 · L1-C18–26 · ${pass}/9 đạt · ${fail} lỗi · ${9 - pass - fail} chưa xác nhận.  `,
    `[Bảng bốn lane](${KETOAN}/SCOREBOARD.md) · [Lịch sử nguồn](${KETOAN}/scoreboard-lich-su.jsonl)`, '',
    '| 5 lần ghi gần nhất | Lane 1 | Lane 2 | Lane 3 | Lane 4 | Ca đạt | Ca đỏ |', '|---|---:|---:|---:|---:|---:|---:|',
    ...lanes.slice(-5).reverse().map((r) => `| ${r.luc} | ${[1, 2, 3, 4].map((i) => lane(r, i)).join(' | ')} | ${of(r, 'DAT').length} | ${of(r, 'DO').length} |`), '',
    'Điểm lane dùng công thức của bảng nguồn. Không cộng sang BA. Số ca chỉ tính các kết quả đã ghi trong từng mốc.', ''];
}
export function markdown(s, lanes) {
  const result = (c) => LABEL[c.state] + (new Set(c.parts.map((p) => p.state)).size > 1 ? ` (${c.parts.map((p) => `${p.branch}: ${LABEL[p.state].toLowerCase()}`).join(', ')})` : '');
  const measured = s.counts.not_run < s.denominator;
  return ['# Business Accountability & Daily Close', '',
    `**${s.simulated ? 'GIẢ LẬP · ' : ''}${HEAD[s.verdict]}** · ${s.executed}/${s.denominator} ca có căn cứ · ${s.counts.fail} lỗi AC · ${measured ? `${s.points}/100 điểm BA` : 'Chưa đo điểm BA'}  `,
    `Bộ kiểm ${s.suite} · mốc ${s.as_of} · phạm vi: ${s.scope}  `,
    'Mỗi ca đạt có biên nhận hợp lệ được 5 điểm. Một lỗi chặn bộ AC. Điểm chỉ áp dụng cho phạm vi đã kiểm.', '',
    ...(lanes?.length ? laneSection(lanes) : []),
    '## Bằng chứng BA-13', '', '| Nhóm | Đạt | Lỗi | Cũ | Thiếu căn cứ | Chưa chạy | Điểm |', '|---|---:|---:|---:|---:|---:|---:|',
    ...s.groups.map((g) => `| ${g.title} | ${g.counts.pass} | ${g.counts.fail} | ${g.counts.stale} | ${g.counts.no_proof} | ${g.counts.not_run} | ${g.points}/${g.max} |`), '',
    '## Chi tiết nghiệm thu', '', '| Ca | Luật | Điều kiện | Kết quả | CI |', '|---|---|---|---|---|',
    ...s.cases.map((c) => `| ${c.id} | ${CASES.cases[c.id].rules} | ${CASES.cases[c.id].text} | ${result(c)} | ${c.ci.map((u, i) => `[${i + 1}](${u})`).join(' ') || '—'} |`), '',
    '[Workspace v1 · OpenSilk #887](https://github.com/hoanganh8389/open-silk/pull/887) · [Hướng dẫn tích hợp](https://github.com/hoanganh8389/open-silk/blob/main/docs/guides/WORKSPACE.md)', '',
    'Bảng kỹ thuật. Không ghi dữ liệu giao dịch, nhân sự hoặc kết quả vận hành từng cửa hàng vào GitHub.', ''].join('\n');
}
/** Lịch sử chỉ thêm. Điểm giả lập không bao giờ vào lịch sử. */
export function append(file, s) {
  if (s.simulated) throw new Error('điểm giả lập không được ghi vào lịch sử');
  const { cases, groups: _groups, ...row } = s;
  appendFileSync(file, `${JSON.stringify({ ...row, cases: Object.fromEntries(cases.map((c) => [c.id, c.state])) })}\n`);
}

/* ── tự kiểm ── */
function selfTest() {
  const bad = []; let ran = 0;
  const eq = (name, got, want) => { ran++; if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`); };
  const throws = (name, fn, re) => { ran++; try { fn(); bad.push(`${name}: phải từ chối`); } catch (e) { if (!re.test(e.message)) bad.push(`${name}: sai lý do: ${e.message}`); } };
  const omit = (o, k) => Object.fromEntries(Object.entries(o).filter(([x]) => x !== k));

  const receipt = { run_id: '20261221T030000000Z-0123456789abcdef', repo: 'open-silk', commit: 'a'.repeat(40), environment: 'local', policy: 'BA-AC-1.1', finished_at: '2026-12-21T03:00:00Z', checked_by: 'người kiểm giả lập', expected: 'x', actual: 'x', scope: 'giả lập' };
  const keys = IDS.flatMap((id) => (CASES.cases[id].branches ?? [null]).map((branch) => ({ case: id, ...(branch ? { branch } : {}) })));
  const ev = (edit = (r) => r) => ({ schema: 'bizcity_accountability_evidence@1', suite: CASES.suite, as_of: '2026-12-21T10:00:00+07:00', scope: 'giả lập', simulated: true, results: keys.map((k) => edit({ ...k, outcome: 'pass', receipt })).filter(Boolean) });
  const ac05 = (f) => ev((r) => (r.case === 'AC05' ? f(r) : r)), brief = (e) => { const s = score(e); return [s.verdict, s.points, s.executed]; }, st = (e) => score(e).cases[4].state;
  eq('danh mục', checkCatalog(), []);
  eq('danh mục bớt một ca bị bắt', checkCatalog({ ...CASES, cases: omit(CASES.cases, 'AC01') }).length > 0, true);
  eq('20 đạt', brief(ev()), ['ĐẠT BỘ AC', 100, 20]);
  eq('19 đạt + 1 lỗi', brief(ac05((r) => ({ ...r, outcome: 'fail' }))), ['CHẶN', 95, 20]);
  eq('lỗi không biên nhận vẫn chặn, không tính là đã chạy', brief(ac05((r) => ({ case: r.case, outcome: 'fail' }))), ['CHẶN', 95, 19]);
  eq('19 đạt + 1 chưa chạy', brief(ac05(() => null)), ['CHƯA ĐỦ', 95, 19]);
  eq('đạt mà thiếu biên nhận', st(ac05((r) => ({ case: r.case, outcome: 'pass' }))), 'no_proof');
  eq('biên nhận hết hạn', st(ac05((r) => ({ ...r, receipt: { ...receipt, valid_until: '2026-12-21T02:59:59Z' } }))), 'stale');
  eq('biên nhận ở tương lai', st(ac05((r) => ({ ...r, receipt: { ...receipt, finished_at: '2026-12-21T03:00:01Z' } }))), 'no_proof');
  eq('AC20 thiếu một quy mô', brief(ev((r) => (r.branch === '10000' ? null : r))), ['CHƯA ĐỦ', 95, 19]);
  eq('rỗng', brief({ ...ev(), results: [] }), ['CHƯA ĐỦ', 0, 0]);
  throws('khai hai lần', () => score({ ...ev(), results: [...ev().results, ev().results[0]] }), /hai lần/);
  throws('ca lạ', () => score({ ...ev(), results: [{ case: 'AC21', outcome: 'pass' }] }), /không có trong bộ kiểm/);
  throws('biên nhận thiếu người kiểm', () => score(ac05((r) => ({ ...r, receipt: omit(receipt, 'checked_by') }))), /checked_by/);

  const all = Array.from({ length: 500 }, (_, i) => `CH${String(i + 1).padStart(3, '0')}`), clean = (ids) => ids.map((id) => ({ id, state: 'clean' }));
  const carry = { reason: 'thiếu 2 đang xác minh', approved_by: 'U23', accepted_by: 'U31', due_at: '2026-12-22T12:00:00+07:00', origin_ref: 'CASE-01' };
  const stateAt = (i) => (i < 490 ? 'clean' : i < 493 ? 'carried' : i < 497 ? 'blocked' : i < 499 ? 'waiting' : 'recheck');
  const run = (over = {}) => day({ schema: 'bizcity_accountability_day@1', business_date: '2026-12-21', as_of: '2026-12-21T23:59:00+07:00', scope: 'giả lập', schedule_ref: 'lich:1', simulated: true, expected: all, reported: all.map((id, i) => ({ id, state: stateAt(i), ...(stateAt(i) === 'carried' ? { carry } : {}) })), ...over });
  const nums = (r) => [r.counts.clean, r.follow_up, r.not_effective, r.counts.unknown, r.green];
  eq('AC15 490/3/4/2/1', nums(run()), [490, 10, 7, 0, false]);
  eq('AC15 tỷ lệ', [run().clean_rate, run().effective_rate], [0.98, 0.986]);
  eq('500 dự kiến, 490 gửi', nums(run({ reported: clean(all.slice(0, 490)) })), [490, 10, 10, 10, false]);
  const twice = run({ reported: [...clean(all.slice(0, 490)), ...clean(all.slice(0, 10))] });
  eq('mã trùng không bù điểm thiếu', [...nums(twice), twice.duplicated.length, twice.missing.length], [490, 10, 10, 10, false, 10, 10]);
  const alien = run({ reported: [...clean(all.slice(0, 499)), { id: 'LA-1', state: 'clean' }] });
  eq('mã lạ không bù điểm thiếu', [...nums(alien), alien.unexpected], [499, 1, 1, 1, false, ['LA-1']]);
  eq('trùng mã khác trạng thái', nums(run({ expected: ['A'], reported: [{ id: 'A', state: 'clean' }, { id: 'A', state: 'blocked' }] })), [0, 1, 1, 1, false]);
  const noBasis = run({ expected: ['A'], reported: [{ id: 'A', state: 'carried' }] });
  eq('chuyển tiếp không căn cứ thành bị chặn', [noBasis.counts.blocked, noBasis.counts.carried, noBasis.carried_without_basis], [1, 0, ['A']]);
  throws('chuyển tiếp thiếu người nhận', () => run({ expected: ['A'], reported: [{ id: 'A', state: 'carried', carry: omit(carry, 'accepted_by') }] }), /accepted_by/);
  eq('không có lịch', [run({ expected: null }).verdict, run({ schedule_ref: null }).verdict], ['CHƯA ĐO', 'CHƯA ĐO']);
  eq('nghỉ có lý do', nums(run({ expected: all.slice(1), excluded: [{ id: all[0], reason: 'nghỉ sửa chữa' }], reported: clean(all.slice(1)) })), [499, 0, 0, 0, true]);
  eq('điểm vừa mở vừa nghỉ', run({ excluded: [{ id: all[0], reason: 'nghỉ sửa chữa' }] }).verdict, 'CHƯA ĐO');
  eq('không có điểm nào thì không xanh', run({ expected: [], reported: [] }).green, false);

  const good = readJson(join(DIR, 'vectors/ck001.steps.json')), one = (s) => steps({ ...good, steps: [s] });
  eq('bảng bước CK001', steps(good), []);
  for (const f of ['department', 'accountable_role', 'due', 'if_not_done', 'refusal_cases', 'document']) eq(`AC19 thiếu ${f}`, one(omit(good.steps[0], f)).some((m) => m.includes(`thiếu "${f}"`)), true);
  eq('chiều để trống không lý do', one({ ...good.steps[0], what: {} }).length > 0, true);
  eq('chiều không áp dụng, có lý do', one({ ...good.steps[0], what: { none_because: 'dịch vụ, không có hàng' } }), []);

  const tmp = mkdtempSync(join(tmpdir(), 'ba-')), file = join(tmp, 'ls.jsonl');
  try {
    throws('điểm giả lập vào lịch sử', () => append(file, score(ev())), /giả lập/);
    for (let i = 0; i < 2; i++) append(file, score({ ...ev(), simulated: false }));
    eq('lịch sử chỉ thêm', readFileSync(file, 'utf8').trim().split('\n').length, 2);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  const md = markdown(score({ ...ev(), simulated: false, results: [] }), [{ luc: 'L', diem: { 1: 36.3, 2: 41.9, 3: 22, 4: 30.7 }, ket_qua: { 'L4-C01': { kq: 'DO' }, 'L1-C18': { kq: 'DAT' } } }]);
  for (const x of ['**CHƯA ĐỦ BẰNG CHỨNG** · 0/20 ca có căn cứ · 0 lỗi AC · Chưa đo điểm BA', '| L | 36.3 | 41.9 | 22.0 | 30.7 | 1 | 1 |', '1/9 đạt · 0 lỗi · 8 chưa xác nhận']) eq(`bản đọc có "${x}"`, md.includes(x), true);
  eq('bản đọc giả lập có nhãn', markdown(score(ev())).includes('**GIẢ LẬP · ĐẠT BỘ AC**'), true);
  return { bad, ran };
}

/* ── dòng lệnh ── */
function main(argv) {
  const json = argv.includes('--json');
  const opt = (k) => { const i = argv.indexOf(k); if (i < 0) return null; if (!argv[i + 1]) throw new Error(`${k} cần đường dẫn`); return argv[i + 1]; };
  if (argv.includes('--self-test')) { const { bad, ran } = selfTest(); console.log(bad.length ? bad.map((x) => `✗ ${x}`).join('\n') : `accountability-check tự kiểm: ĐẠT (${ran} phép)`); return bad.length ? 1 : 0; }
  const [cmd, file] = argv;
  if (!cmd || cmd === '--json') { const e = [...checkCatalog(), ...steps(readJson(join(DIR, 'vectors/ck001.steps.json')))]; console.log(e.length ? e.join('\n') : `SC-BA-1 ĐẠT: ${CASES.suite}, ${IDS.length} ca`); return e.length ? 1 : 0; }
  if (!['score', 'day', 'steps'].includes(cmd) || !file) throw new Error('dùng: score | day | steps <tệp>');
  const data = readJson(file);
  if (cmd === 'steps') { const e = steps(data); console.log(json ? JSON.stringify({ complete: !e.length, errors: e }) : e.length ? `CHƯA SẴN SÀNG\n  ${e.join('\n  ')}` : 'ĐỦ KHAI BÁO (chưa phải bằng chứng chạy)'); return e.length ? 1 : 0; }
  if (cmd === 'day') { const r = day(data); console.log(json ? JSON.stringify(r) : r.measured ? `${r.simulated ? 'GIẢ LẬP · ' : ''}${r.verdict}: ${r.counts.clean}/${r.expected} sạch · ${r.follow_up} cần theo dõi · ${r.not_effective} chưa chốt hiệu lực · ${r.counts.carried} chuyển tiếp · ${r.counts.unknown} chưa xác định` : `${r.verdict}: ${r.why}`); return r.green ? 0 : 1; }
  const s = score(data), lanesFile = opt('--lanes'), mdFile = opt('--md'), history = opt('--append');
  const lanes = lanesFile && readFileSync(lanesFile, 'utf8').split('\n').filter((x) => x.trim()).map((x) => JSON.parse(x));
  if (history) append(history, s);
  if (mdFile) writeFileSync(mdFile, markdown(s, lanes));
  console.log(json ? JSON.stringify(s) : `${s.simulated ? 'GIẢ LẬP · ' : ''}${s.verdict}: ${s.points}/100 · ${s.counts.pass} đạt · ${s.counts.fail} lỗi · ${s.executed}/${s.denominator} ca có căn cứ`);
  return s.verdict === 'ĐẠT BỘ AC' ? 0 : 1;
}
try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(`LỖI: ${e.message}`); process.exitCode = 2; }
