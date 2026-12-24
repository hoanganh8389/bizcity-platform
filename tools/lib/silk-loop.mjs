// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-24 08:59 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP FL-07 — One Learning Loop: ghép con trỏ của một bài học (Failure Ledger, Trust, Silk, sổ bằng chứng, Open BA, intake)
//   thành bản ghi tính ra `learning_loop@1` và bảy đoạn LL1–LL7 (Silk Thread §1c). Chỉ đọc; không chép thân bài học / sợi / kết quả test; không tạo mã chặn mới khi framework chủ đã có.
//   Thiết kế: docs/phases/PHASE-003-FAILURE-LEDGER/60-HOP-DONG-VONG-HOC.md

export const LOOP_SCHEMA = 'learning_loop@1';
export const STAGES = Object.freeze(['LL1', 'LL2', 'LL3', 'LL4', 'LL5', 'LL6', 'LL7']);
export const STAGE_NAMES = Object.freeze({ LL1: 'Recorded', LL2: 'Guarded', LL3: 'Proven', LL4: 'Verified', LL5: 'Published', LL6: 'Reused', LL7: 'Adaptive' });
const FIXED = new Set(['đã sửa', 'luật']);
const STATES = new Set(['PASS', 'FAIL', 'UNKNOWN', 'STALE']);

const st = (state, extra = {}) => ({ state, ...extra });
const uniq = (a) => [...new Set(a)].sort();
const short = (repo) => String(repo ?? '').split('/').pop().toLowerCase();
/** Gộp trạng thái của nhiều Silk cho một cổng: một PASS là đủ; không PASS thì FAIL nếu có FAIL, còn lại UNKNOWN. */
function anyGate(silks, level) {
  if (!silks.length) return st('UNKNOWN', { why: ['NO_SILK'] });
  const g = silks.map((s) => ({ ref: s.ref, status: s.gates?.[level]?.status ?? 'UNKNOWN', codes: (s.gates?.[level]?.blockers ?? []).map((b) => b.code) }));
  const pass = g.filter((x) => x.status === 'PASS');
  if (pass.length) return st('PASS', { by: pass.map((x) => x.ref) });
  const why = uniq(g.flatMap((x) => x.codes));
  return st(g.some((x) => x.status === 'FAIL') ? 'FAIL' : 'UNKNOWN', { why: why.length ? why : [`${level}_NOT_PASS`] });
}

/**
 * Một bài học ⇒ bản ghi. Đầu vào đều là dữ liệu đã đọc sẵn (thuần, không Git, không mạng):
 *  - rec: một bản ghi `kiem-loi-da-gap --json` (failureId, legacyId, status, rootCauseStatus, controlProof, learningState, silks, testRefs, repeatedBy)
 *  - silks: Silk đã đánh giá của `maturity` (mỗi phần tử có `repo`, `ref`, `id`, `kind`, `version`, `property_refs`, `gates`)
 *  - links: `failureLinks` (chiều sợi ⇒ bài học, mục "Lỗi đã biết")
 *  - openBa: danh sách `failure_ref` có trong chỉ mục Open BA, hoặc null khi không đọc được
 */
export function loopRecord(rec, { silks = [], links = [], openBa = null } = {}) {
  const ref = rec.failureId;
  const home = short(String(ref).split(':')[0]);
  // chiều sổ: mã `trust.*` trong dòng ⇒ Trust Silk của repo chứa sổ; chiều sợi: mục "Lỗi đã biết"
  const fromLedger = (rec.silks ?? []).map((id) => silks.find((s) => s.id === id && short(s.repo) === home)).filter(Boolean);
  const back = links.filter((l) => l.failure_ref === ref || l.failure_ref === `${home}:${rec.legacyId}`);
  const fromSilk = back.map((l) => silks.find((s) => s.id === l.silk_id && short(s.repo) === short(l.silk_repo))).filter(Boolean);
  const linked = [...new Map([...fromLedger, ...fromSilk].map((s) => [s.ref, s])).values()].sort((a, b) => a.ref.localeCompare(b.ref));
  const missing = (rec.silks ?? []).filter((id) => !fromLedger.some((s) => s.id === id));
  const props = uniq(linked.flatMap((s) => s.property_refs ?? []));
  const tests = (rec.testRefs ?? []).filter((t) => t.status === 'found').map((t) => t.name);
  const badTests = (rec.testRefs ?? []).filter((t) => t.status !== 'found').map((t) => `${t.name}: ${t.status}`);

  const fields = {};
  fields.failure = st('PASS', { ref, legacy_id: rec.legacyId ?? null, status: rec.status ?? null });
  fields.root_cause = st(rec.rootCauseStatus && rec.rootCauseStatus !== 'unknown' ? 'PASS' : 'FAIL', { status: rec.rootCauseStatus ?? 'unknown', confirmed: rec.rootCauseStatus === 'confirmed', ...(rec.rootCauseStatus === 'unknown' || !rec.rootCauseStatus ? { why: ['ROOT_CAUSE_UNKNOWN'] } : {}) });
  fields.property = st(props.length ? 'PASS' : 'FAIL', { refs: props, ...(props.length ? {} : { why: ['NO_PROPERTY'] }) });
  const fixed = FIXED.has(rec.status);
  fields.test = st(!fixed ? 'FAIL' : badTests.length ? 'STALE' : tests.length ? 'PASS' : 'FAIL',
    { refs: tests, ...(!fixed ? { why: ['NOT_FIXED'] } : badTests.length ? { why: badTests } : tests.length ? {} : { why: ['NO_TEST'] }) });
  const cp = rec.controlProof ?? 'none';
  fields.control = st(cp === 'red-green' ? 'PASS' : cp === 'stale' ? 'STALE' : 'FAIL', { proof: cp, ...(cp === 'red-green' ? {} : { why: [cp === 'stale' ? 'CONTROL_STALE' : 'NO_CONTROL'] }) });
  fields.evidence = st(rec.learningState === 'verified' ? 'PASS' : 'UNKNOWN', { learning_state: rec.learningState ?? null, ...(rec.learningState === 'verified' ? {} : { why: ['NO_RUN_RECEIPT'] }) });
  const m1 = anyGate(linked, 'M1');
  fields.silk = linked.length
    ? st(missing.length ? 'FAIL' : m1.state, { refs: linked.map((s) => `${s.ref}@${s.version ?? '?'}`), back_link: back.length > 0, ...(missing.length ? { why: missing.map((m) => `SILK_NOT_FOUND ${m}`) } : m1.why ? { why: m1.why } : {}) })
    : st(missing.length ? 'FAIL' : 'UNKNOWN', { refs: [], back_link: false, why: missing.length ? missing.map((m) => `SILK_NOT_FOUND ${m}`) : ['NO_SILK'] });
  fields.open_ba = openBa === null ? st('UNKNOWN', { why: ['OPEN_BA_NOT_READ'] }) : st(openBa.includes(ref) ? 'PASS' : 'FAIL', openBa.includes(ref) ? {} : { why: ['NOT_IN_OPEN_BA'] });
  const m4 = anyGate(linked, 'M4');
  fields.reuse = st(m4.state, m4.why ? { why: m4.why } : { by: m4.by });
  const m5 = anyGate(linked, 'M5');
  const rec2 = rec.repeatedBy ?? [];
  // tái phát (Q-LL-4): trước mắt chỉ liên kết người đã gắn trong sổ (cột "lặp lại"); có ⇒ chưa thích nghi
  fields.adaptive = rec2.length ? st('FAIL', { recurrence: rec2, why: ['RECURRED'] }) : st(m5.state, { recurrence: [], ...(m5.why ? { why: m5.why } : { by: m5.by }) });

  const need = {
    LL1: [fields.failure, fields.root_cause], LL2: [fields.test, fields.property], LL3: [fields.control], LL4: [fields.evidence],
    LL5: [fields.silk, fields.open_ba], LL6: [fields.reuse], LL7: [fields.adaptive],
  };
  const stages = Object.fromEntries(STAGES.map((k) => [k, need[k].every((f) => f.state === 'PASS') ? 'PASS' : need[k].find((f) => f.state !== 'PASS').state]));
  const stop = STAGES.findIndex((k) => stages[k] !== 'PASS');
  const stage = stop < 0 ? 'LL7' : stop === 0 ? null : STAGES[stop - 1];
  const next = stop < 0 ? null : STAGES[stop];
  const blocking = next ? uniq(need[next].filter((f) => f.state !== 'PASS').flatMap((f) => f.why ?? [])) : [];
  return { failure_ref: ref, stage, stage_name: stage ? STAGE_NAMES[stage] : null, next, blocking, stages, fields };
}

/** Cả sổ: chỉ bài học đã nối Silk ít nhất một chiều (giống phạm vi Open BA), hoặc mọi bài học khi `all`. */
export function learningLoop(recs, { silks = [], links = [], openBa = null, only = null, all = false, commits = {} } = {}) {
  const linkedRefs = new Set(links.map((l) => l.failure_ref));
  const pick = (Array.isArray(recs) ? recs : []).filter((r) => (only ? [r.failureId, r.legacyId].includes(only) : all || (r.silks ?? []).length || linkedRefs.has(r.failureId)));
  const items = pick.map((r) => loopRecord(r, { silks, links, openBa })).sort((a, b) => a.failure_ref.localeCompare(b.failure_ref));
  const at = Object.fromEntries([['none', 0], ...STAGES.map((k) => [k, 0])]);
  for (const x of items) at[x.stage ?? 'none'] += 1;
  const reached = Object.fromEntries(STAGES.map((k, i) => [k, items.filter((x) => x.stage && STAGES.indexOf(x.stage) >= i).length]));
  return { schema: LOOP_SCHEMA, measured_at: commits, summary: { lessons: items.length, at_stage: at, reached }, items };
}

export function loopText(r) {
  const out = [`${LOOP_SCHEMA} — ${r.summary.lessons} bài học`, `đạt tới: ${STAGES.map((k) => `${k} ${r.summary.reached[k]}`).join(' · ')}`, ''];
  for (const x of r.items) {
    const why = x.blocking.join(', ');
    out.push(`${x.failure_ref.padEnd(18)} ${(x.stage ?? '—').padEnd(4)} ${x.next ? `→ ${x.next} ${x.stages[x.next]}${why ? ` (${why})` : ''}` : 'đủ bảy đoạn'}`);
  }
  return out.join('\n');
}

// ── tự kiểm: vector + đột biến, chủ yếu ca âm (thiếu / cũ / tự khai không được nâng đoạn) ──
const SILK = (over = {}) => ({ repo: 'hoanganh8389/open-silk', ref: 'hoanganh8389/open-silk:trust.idempotency', id: 'trust.idempotency', kind: 'trust', version: '1.2.0', property_refs: ['TS-03'],
  gates: { M1: { status: 'PASS', blockers: [] }, M4: { status: 'UNKNOWN', blockers: [{ code: 'NO_VERIFIED_REUSE' }] }, M5: { status: 'UNKNOWN', blockers: [{ code: 'LEARNING_LOOP_OPEN' }] } }, ...over });
const REC = (over = {}) => ({ failureId: 'open-silk:L-233', legacyId: 'L-233', status: 'đã sửa', rootCauseStatus: 'hypothesis', controlProof: 'red-green', learningState: 'candidate',
  silks: ['trust.idempotency'], testRefs: [{ name: 'open-ketoan:apps/api/test/l233.test.ts', status: 'found' }], repeatedBy: [], ...over });
const m1Fail = SILK({ gates: { M1: { status: 'FAIL', blockers: [{ code: 'SCOPE_NOT_REVIEWED' }] }, M4: { status: 'UNKNOWN', blockers: [] }, M5: { status: 'UNKNOWN', blockers: [] } } });
const pass = { status: 'PASS', blockers: [] };

export function loopSelfTest(t) {
  const rec = (r, o) => loopRecord(r, o);
  // vector: L-233 hôm nay ⇒ LL3 (đỏ/xanh có, biên nhận chạy chưa)
  const a = rec(REC(), { silks: [m1Fail], openBa: ['open-silk:L-233'] });
  t('L-233 hôm nay = LL3, kế là LL4 UNKNOWN', a.stage === 'LL3' && a.next === 'LL4' && a.stages.LL4 === 'UNKNOWN');
  t('M1 hụt ⇒ silk mang mã chặn của framework chủ', a.fields.silk.state === 'FAIL' && a.fields.silk.why.includes('SCOPE_NOT_REVIEWED'));
  // đột biến từng nguồn ⇒ đoạn phải tụt
  t('nguyên nhân unknown ⇒ không có đoạn nào', rec(REC({ rootCauseStatus: 'unknown' }), { silks: [m1Fail] }).stage === null);
  t('chưa sửa ⇒ dừng ở LL1', rec(REC({ status: 'mở' }), { silks: [m1Fail] }).stage === 'LL1');
  t('test missing ⇒ STALE, dừng ở LL1', (() => { const x = rec(REC({ testRefs: [{ name: 'x', status: 'missing' }] }), { silks: [m1Fail] }); return x.stage === 'LL1' && x.stages.LL2 === 'STALE'; })());
  t('Silk không có trong index ⇒ không có tính chất, dừng ở LL1', rec(REC(), { silks: [] }).stage === 'LL1');
  t('đối chứng cũ ⇒ LL3 STALE', (() => { const x = rec(REC({ controlProof: 'stale' }), { silks: [m1Fail] }); return x.stage === 'LL2' && x.stages.LL3 === 'STALE'; })());
  t('không đối chứng ⇒ dừng ở LL2', rec(REC({ controlProof: 'none' }), { silks: [m1Fail] }).stage === 'LL2');
  // LL5: cần M1 PASS VÀ có trong Open BA; không đọc được Open BA ⇒ UNKNOWN, không PASS
  const v = REC({ learningState: 'verified' });
  t('verified + M1 + Open BA ⇒ LL5', rec(v, { silks: [SILK()], openBa: ['open-silk:L-233'] }).stage === 'LL5');
  t('Open BA không đọc được ⇒ LL5 UNKNOWN', (() => { const x = rec(v, { silks: [SILK()], openBa: null }); return x.stage === 'LL4' && x.stages.LL5 === 'UNKNOWN'; })());
  t('vắng trong Open BA ⇒ LL5 FAIL', rec(v, { silks: [SILK()], openBa: [] }).stages.LL5 === 'FAIL');
  t('Silk ở repo khác cùng id không được tính', rec(v, { silks: [SILK({ repo: 'o/khac', ref: 'o/khac:trust.idempotency' })], openBa: ['open-silk:L-233'] }).stage === 'LL1');
  // LL6/LL7 chỉ từ cổng M4/M5 của Platform; tự khai trong bản ghi sổ không nâng đoạn
  const full = SILK({ gates: { M1: pass, M4: pass, M5: pass } });
  t('M4 + M5 PASS ⇒ LL7', rec(v, { silks: [full], openBa: ['open-silk:L-233'] }).stage === 'LL7');
  t('tự khai reuse trong sổ không nâng LL6', rec({ ...v, reuse: 'REUSE', verifiedReuse: true }, { silks: [SILK()], openBa: ['open-silk:L-233'] }).stage === 'LL5');
  t('tái phát (repeatedBy) ⇒ LL7 FAIL dù M5 PASS', (() => { const x = rec(REC({ learningState: 'verified', repeatedBy: ['L-250'] }), { silks: [full], openBa: ['open-silk:L-233'] }); return x.stage === 'LL6' && x.fields.adaptive.why.includes('RECURRED'); })());
  // chiều sợi: Business Silk nối bằng "Lỗi đã biết"
  const biz = SILK({ repo: 'hoanganh8389/open-ketoan', ref: 'hoanganh8389/open-ketoan:accounting.x', id: 'accounting.x', kind: 'business', property_refs: ['DI-01'], gates: { M1: pass, M4: pass, M5: { status: 'UNKNOWN', blockers: [] } } });
  const b = rec(REC({ silks: [], learningState: 'verified' }), { silks: [biz], links: [{ failure_ref: 'open-silk:L-233', silk_id: 'accounting.x', silk_repo: 'hoanganh8389/open-ketoan' }], openBa: ['open-silk:L-233'] });
  t('chiều sợi được tính, back_link = true', b.fields.silk.back_link && b.stage === 'LL6');
  // cả sổ
  const r = learningLoop([REC(), REC({ failureId: 'open-silk:L-1', legacyId: 'L-1', silks: [] })], { silks: [m1Fail], openBa: ['open-silk:L-233'] });
  t('learningLoop chỉ lấy bài học đã nối Silk', r.items.length === 1 && r.summary.reached.LL3 === 1 && r.summary.reached.LL4 === 0);
  t('mọi trạng thái thuộc bốn giá trị', r.items.every((x) => Object.values(x.fields).every((f) => STATES.has(f.state)) && Object.values(x.stages).every((s) => STATES.has(s))));
  t('lý do chặn chỉ của đoạn kế', a.blocking.length === 1 && a.blocking[0] === 'NO_RUN_RECEIPT');
  t('loopText không lỗi', /LL3/.test(loopText(r)));
}
