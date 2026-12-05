#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-05 06:51 PM Johnny Chu - Chu Hoàng Anh] UIF-1 — bộ kiểm bizcity_item_lifecycle@1 (docs/standard/BIZCITY-ITEM-LIFECYCLE-v1.md). Không phụ thuộc gói ngoài (R-PLAT-5).
//
//   node tools/item-lifecycle-check.mjs                         # HOUSE: vector (SC-UIF-1) + sáu hồ sơ vàng nhất quán (SC-UIF-2) + chuẩn ↔ golden (SC-UIF-3)
//   node tools/item-lifecycle-check.mjs --app <bizcity.item-lifecycle.json> [--strict]
//        # tệp khai của app (open-ketoan, open-silk mẫu, open-kiot…) đo theo sáu hồ sơ vàng (SC-UIF-4); --strict: thiếu hồ sơ nào là KHÔNG ĐẠT
//   node tools/item-lifecycle-check.mjs --self-test             # golden / app SAI dựng sẵn phải bị bắt
//   thêm --json: kết quả theo bizcity_conformance_report@1. Một phát hiện mức fail là KHÔNG ĐẠT (mã thoát 1).
//
// Bộ kiểm này đo KHAI BÁO (mức UIF-L0). Sáu luồng chạy thật trên PostgreSQL (UIF-AT04…) là test của app, báo bằng
// conformance report của app — không ghi "đạt" ở đây khi chưa có phép kiểm chạy được (R-ECP-SCORE).

import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT, print, validate } from './lib/json-schema.mjs';

const DIR = join(ROOT, 'schema/item-lifecycle');
const SCHEMA = JSON.parse(readFileSync(join(DIR, 'item-lifecycle.schema.json'), 'utf8'));
const GOLDEN = JSON.parse(readFileSync(join(DIR, 'golden-profiles.json'), 'utf8'));
const STD = readFileSync(join(ROOT, 'docs/standard/BIZCITY-ITEM-LIFECYCLE-v1.md'), 'utf8');
const check = (def, v) => validate(SCHEMA, { $ref: `#/$defs/${def}` }, v);
const clone = (x) => JSON.parse(JSON.stringify(x));

/* ── SC-UIF-1: vector + hình của golden ── */
function checkVectors() {
  const out = [];
  for (const f of readdirSync(join(DIR, 'vectors')).filter((x) => x.endsWith('.vectors.json'))) {
    for (const c of JSON.parse(readFileSync(join(DIR, 'vectors', f), 'utf8')).cases) {
      c.valid.forEach((v, i) => { const e = check(c.def, v); if (e.length) out.push({ id: 'SC-UIF-1', level: 'fail', where: `${c.name} valid[${i}]`, msg: 'bị từ chối: ' + e.join('; ') }); });
      c.invalid.forEach((v, i) => { if (!check(c.def, v).length) out.push({ id: 'SC-UIF-1', level: 'fail', where: `${c.name} invalid[${i}]`, msg: 'lọt: ' + JSON.stringify(v).slice(0, 160) }); });
    }
  }
  for (const e of check('golden', GOLDEN)) out.push({ id: 'SC-UIF-1', level: 'fail', where: 'golden-profiles.json', msg: e });
  return out;
}

/* ── SC-UIF-2: sáu hồ sơ vàng nhất quán ── */
export function checkGolden(g) {
  const out = [];
  const bad = (where, msg) => out.push({ id: 'SC-UIF-2', level: 'fail', where, msg });
  const caps = new Map(g.capabilities.map((c) => [c.id, c]));
  for (const c of g.capabilities) {
    for (const r of c.requires || []) if (!caps.has(r)) bad(`năng lực ${c.id}`, `requires năng lực lạ ${r}`);
    for (const r of c.conflicts || []) if (!caps.has(r)) bad(`năng lực ${c.id}`, `conflicts năng lực lạ ${r}`);
  }
  for (const p of g.profiles) {
    const w = (s) => `hồ sơ ${p.id}${s ? ' › ' + s : ''}`;
    const req = new Set(p.required); const all = new Set([...p.required, ...p.optional]);
    for (const c of p.required) if (p.optional.includes(c)) bad(w(), `${c} vừa bắt buộc vừa tuỳ chọn`);
    for (const c of all) {
      const def = caps.get(c);
      if (!def) { bad(w(), `năng lực ${c} không có trong sổ năng lực (UIF-R04)`); continue; }
      if (def.nature !== 'any' && def.nature !== p.nature) bad(w(), `năng lực ${c} (${def.nature}) trái bản chất ${p.nature} (UIF-AT03)`);
      for (const r of def.requires || []) if (!all.has(r)) bad(w(), `${c} cần ${r} nhưng hồ sơ không có`);
      for (const r of def.conflicts || []) if (all.has(r)) bad(w(), `${c} xung đột ${r}`);
    }
    const states = new Set(p.states);
    // [2026-12-06 01:20 AM Johnny Chu - Chu Hoàng Anh] UIF-OS-4c2 — Q-UIF-14: nhãn trạng thái đủ cho MỌI trạng thái của hồ sơ, không nhãn thừa
    for (const s of p.states) if (!p.state_labels?.[s]) bad(w(), `thiếu nhãn trạng thái ${s} (state_labels)`);
    for (const s of Object.keys(p.state_labels || {})) if (!states.has(s)) bad(w(), `nhãn cho trạng thái lạ ${s}`);
    if (!states.has(p.initial)) bad(w(), `trạng thái đầu ${p.initial} không có`);
    for (const t of p.terminal) if (!states.has(t)) bad(w(), `trạng thái cuối ${t} không có`);
    const ids = new Set();
    for (const t of p.transitions) {
      if (ids.has(t.id)) bad(w(t.id), 'trùng mã chuyển');
      ids.add(t.id);
      if (!states.has(t.from) || !states.has(t.to)) bad(w(t.id), `trạng thái lạ ${t.from} → ${t.to}`);
      if (p.terminal.includes(t.from)) bad(w(t.id), `đi ra từ trạng thái cuối ${t.from}`);
      if (!all.has(t.capability)) bad(w(t.id), `dùng năng lực ${t.capability} ngoài hồ sơ`);
      else if (!t.optional && !req.has(t.capability)) bad(w(t.id), `năng lực tuỳ chọn ${t.capability} trên chuyển bắt buộc — đánh dấu optional`);
    }
    // đường vàng: bước đi liền từ trạng thái đầu, chỉ qua chuyển bắt buộc
    let at = p.initial;
    for (const id of p.golden_path) {
      const t = p.transitions.find((x) => x.id === id);
      if (!t) { bad(w('golden_path'), `chuyển ${id} không có`); break; }
      if (t.optional) bad(w('golden_path'), `${id} là chuyển tuỳ chọn`);
      if (t.from !== at) { bad(w('golden_path'), `${id} đi từ ${t.from}, đang ở ${at} — đường đứt`); break; }
      at = t.to;
    }
    // mọi trạng thái tới được từ trạng thái đầu; trạng thái không cuối phải có lối ra
    const seen = new Set([p.initial]); let grow = true;
    while (grow) { grow = false; for (const t of p.transitions) if (seen.has(t.from) && !seen.has(t.to)) { seen.add(t.to); grow = true; } }
    for (const s of p.states) if (!seen.has(s)) bad(w(), `trạng thái ${s} không tới được`);
    for (const s of p.states) if (!p.terminal.includes(s) && !p.transitions.some((t) => t.from === s && t.to !== s)) bad(w(), `trạng thái ${s} cụt (không cuối, không lối ra)`);
    // dịch vụ: không có chuyển nào chạm kho / vật lý
    if (p.nature === 'service') for (const t of p.transitions) if (caps.get(t.capability)?.nature === 'physical') bad(w(t.id), 'dịch vụ không được có chuyển vật lý');
    // [2026-12-05 07:04 PM Johnny Chu - Chu Hoàng Anh] UIF-2 — bốn nguyên tắc master: trace được (mọi chuyển sau bước đầu nối chứng từ bước trước), xuyên suốt + bóc tách được (định danh bản ghi đủ)
    for (const t of p.transitions) {
      if (t.from !== p.initial && !t.link) bad(w(t.id), 'thiếu link — chuyển sau bước đầu phải nối chứng từ bước trước (R-STD-UIF-16 trace được)');
      if (t.from === p.initial && t.link) bad(w(t.id), 'chuyển đầu không có bước trước để nối');
    }
    const keys = new Set(p.keys || []);
    for (const k of traceKeys(p.required, p.tracking, p.nature)) if (!keys.has(k)) bad(w('keys'), `thiếu định danh ${k} (R-STD-UIF-13…15)`);
    if (p.nature === 'service' && keys.has('location')) bad(w('keys'), 'dịch vụ không có vị trí kho');
  }
  return out;
}

/** Định danh mọi bản ghi vòng đời phải mang, suy từ năng lực + theo dõi + bản chất (chuẩn §2b). */
export function traceKeys(capabilities, tracking = [], nature = 'physical') {
  const c = new Set(capabilities); const tr = new Set(tracking);
  const k = ['tenant', 'item_id', 'type_version', 'purpose', 'doc_ref', 'qty', 'uom', nature === 'service' ? 'acceptance_ref' : 'location'];
  if (c.has('lot_tracking') || tr.has('lot')) k.push('lot');
  if (c.has('serial_tracking') || tr.has('serial')) k.push('serial');
  if (c.has('assign_holder')) k.push('holder');
  if (c.has('recognize_asset')) k.push('asset_id');
  if (c.has('produce')) k.push('production_order');
  return k;
}

/* ── SC-UIF-3: chuẩn ↔ golden (ma trận §5, đường vàng §4) ── */
function checkStandard() {
  const out = [];
  const bad = (where, msg) => out.push({ id: 'SC-UIF-3', level: 'fail', where, msg });
  const section = (n) => STD.split(/\n## /).find((s) => s.startsWith(`${n}.`)) ?? '';
  const s4 = section(4); const s5 = section(5);
  for (const p of GOLDEN.profiles) {
    if (!s4.includes('`' + p.id + '`')) bad('chuẩn §4', `thiếu hồ sơ ${p.id}`);
    const path = p.golden_path.map((x) => '`' + x + '`').join(' → ');
    if (!s4.includes(path)) bad('chuẩn §4', `đường vàng của ${p.id} không khớp: cần ${path}`);
  }
  const head = s5.split('\n').find((l) => l.startsWith('| Năng lực'));
  if (!head) { bad('chuẩn §5', 'không thấy bảng "| Năng lực |"'); return out; }
  const cols = head.split('|').slice(2, -1).map((x) => x.trim().replace(/`/g, ''));
  const order = GOLDEN.profiles.map((p) => p.id);
  if (cols.join(',') !== order.join(',')) bad('chuẩn §5', `cột ${cols.join(',')} ≠ ${order.join(',')}`);
  const rows = new Map();
  for (const l of s5.split('\n')) { const m = /^\| `([a-z_]+)` \|(.*)\|\s*$/.exec(l); if (m) rows.set(m[1], m[2].split('|').map((x) => x.trim())); }
  for (const c of GOLDEN.capabilities) {
    const r = rows.get(c.id);
    if (!r) { bad('chuẩn §5', `thiếu dòng năng lực ${c.id}`); continue; }
    GOLDEN.profiles.forEach((p, i) => {
      const want = p.required.includes(c.id) ? 'Y' : p.optional.includes(c.id) ? 'O' : '—';
      if (r[i] !== want) bad('chuẩn §5', `${c.id} × ${p.id}: chuẩn ghi "${r[i]}", golden là "${want}"`);
    });
  }
  for (const k of rows.keys()) if (!GOLDEN.capabilities.some((c) => c.id === k)) bad('chuẩn §5', `dòng ${k} không có trong sổ năng lực`);
  return out;
}

/* ── SC-UIF-4: tệp khai của app đo theo sáu hồ sơ vàng ── */
export function checkApp(app, { strict = false, golden = GOLDEN } = {}) {
  const out = [];
  const bad = (where, msg, level = 'fail') => out.push({ id: 'SC-UIF-4', level, where, msg });
  for (const e of check('appFile', app)) bad('hình', e);
  if (out.length) return out;
  if (app.golden_version !== golden.version) bad('golden_version', `app khai ${app.golden_version}, golden là ${golden.version}`, 'warn');
  const caps = new Map(golden.capabilities.map((c) => [c.id, c]));
  const keys = new Set();
  for (const t of app.types) {
    const w = (s) => `${t.key}${s ? ' › ' + s : ''}`;
    if (keys.has(t.key)) bad(w(), 'trùng key loại (UIF-R01: key ổn định, duy nhất)');
    keys.add(t.key);
    const p = golden.profiles.find((x) => x.id === t.extends);
    if (!p) { bad(w('extends'), `hồ sơ vàng ${t.extends} không có`); continue; }
    const have = new Set(t.capabilities);
    for (const c of t.capabilities) {
      const def = caps.get(c);
      if (!def) { bad(w(), `năng lực ${c} chưa đăng ký — năng lực mới cần module + kiểm chuẩn riêng (UIF-R04)`); continue; }
      if (def.nature !== 'any' && def.nature !== p.nature) bad(w(), `năng lực ${c} trái bản chất ${p.nature} (UIF-AT03)`);
      for (const r of def.requires || []) if (!have.has(r)) bad(w(), `${c} cần ${r}`);
      for (const r of def.conflicts || []) if (have.has(r)) bad(w(), `${c} xung đột ${r}`);
    }
    for (const c of p.required) if (!have.has(c)) bad(w(), `thiếu năng lực bắt buộc ${c} của hồ sơ ${p.id}`);
    const impl = new Set(t.transitions);
    for (const tr of p.transitions) {
      if (!tr.optional && !impl.has(tr.id)) bad(w(), `thiếu chuyển bắt buộc ${tr.id} (${tr.from} → ${tr.to})`);
      if (impl.has(tr.id) && !have.has(tr.capability)) bad(w(tr.id), `hiện thực chuyển nhưng không bật năng lực ${tr.capability}`);
    }
    for (const id of impl) if (!p.transitions.some((x) => x.id === id)) bad(w(), `chuyển ${id} không có trong hồ sơ ${p.id} — khai ở extra_transitions`);
    for (const x of t.extra_transitions || []) {
      if (p.transitions.some((y) => y.id === x.id)) bad(w(x.id), 'trùng mã chuyển của hồ sơ vàng');
      if (!have.has(x.capability)) bad(w(x.id), `năng lực ${x.capability} chưa bật`);
      if (!p.states.includes(x.from) || !p.states.includes(x.to)) bad(w(x.id), `trạng thái ngoài hồ sơ ${p.id}: ${x.from} → ${x.to}`, 'warn');
      if (p.terminal.includes(x.from)) bad(w(x.id), `đi ra từ trạng thái cuối ${x.from}`);
      if (x.from !== p.initial && !x.link) bad(w(x.id), 'thiếu link tới chứng từ bước trước (trace được)');
    }
    // [2026-12-05 07:04 PM Johnny Chu - Chu Hoàng Anh] UIF-2 — loại của app khai định danh bản ghi: đủ định danh của hồ sơ + của năng lực app bật thêm
    if (!t.keys) bad(w('keys'), 'chưa khai định danh bản ghi vòng đời (keys) — chưa chứng minh xuyên suốt / bóc tách / trace', 'warn');
    else { const k = new Set(t.keys); for (const need of new Set([...p.keys, ...traceKeys(t.capabilities, [], p.nature)])) if (!k.has(need)) bad(w('keys'), `thiếu định danh ${need} trên bản ghi vòng đời`); }
    // [2026-12-06 01:41 AM Johnny Chu - Chu Hoàng Anh] UIF-OS-5 — trường tuỳ biến theo loại: ràng buộc chéo mà schema không diễn đạt gọn
    for (const [n, f] of Object.entries(t.fields || {})) {
      if (!/^[a-z][a-z0-9_]{1,39}$/.test(n)) bad(w('fields › ' + n), 'tên trường: chữ thường, số, _ (2–40 ký tự)');
      if (f.kind === 'enum' && !f.values) bad(w('fields › ' + n), 'enum cần values');
      if (f.kind !== 'enum' && f.values) bad(w('fields › ' + n), 'values chỉ dành cho enum');
      if (f.kind !== 'text' && f.max !== undefined) bad(w('fields › ' + n), 'max chỉ dành cho text');
    }
    if (!(t.tests || []).length) bad(w('tests'), 'chưa trỏ test chạy luồng (UIF-AT04) — mức UIF-L0', 'warn');
  }
  // [2026-12-06 01:20 AM Johnny Chu - Chu Hoàng Anh] UIF-OS-4c2 — Q-UIF-12: app cấp ITEM_JOURNEY thì phải có test chạy thật
  if (app.journey?.provides && !(app.journey.tests || []).length) bad('journey', 'khai cấp ITEM_JOURNEY nhưng chưa trỏ test (công bố trung thực cần bằng chứng)', 'warn');
  for (const p of golden.profiles) if (!app.types.some((t) => t.extends === p.id)) bad('phủ', `chưa khai loại nào theo hồ sơ vàng ${p.id}`, strict ? 'fail' : 'warn');
  return out;
}

/* ── tự kiểm: golden / app SAI phải bị bắt ── */
function selfTest() {
  const out = [];
  const expect = (name, findings, want) => {
    const hit = findings.some((f) => f.level === 'fail' && f.msg.includes(want));
    if (!hit) out.push({ id: 'SC-UIF-SELF', level: 'fail', where: name, msg: `không bắt được: "${want}" (thấy: ${findings.map((f) => f.msg).join(' | ').slice(0, 200) || 'không có'})` });
  };
  const g = (mut) => { const x = clone(GOLDEN); mut(x); return checkGolden(x); };
  const prof = (x, id) => x.profiles.find((p) => p.id === id);
  expect('dịch vụ có tồn kho', g((x) => prof(x, 'service').optional.push('stock')), 'trái bản chất');
  expect('đường vàng đứt', g((x) => prof(x, 'goods').golden_path.splice(1, 1)), 'đường đứt');
  expect('đi ra từ trạng thái cuối', g((x) => prof(x, 'tool').transitions.push({ id: 'hoi_sinh', from: 'disposed', to: 'in_use', capability: 'issue' })), 'trạng thái cuối');
  expect('tiêu hao rồi thu hồi', g((x) => prof(x, 'consumable').terminal.push('in_use')), 'trạng thái cuối');
  expect('năng lực lạ', g((x) => prof(x, 'goods').optional.push('melt_gold')), 'không có trong sổ năng lực');
  expect('khấu hao + phân bổ', g((x) => prof(x, 'fixed_asset').optional.push('allocate_cost')), 'xung đột');
  expect('thiếu nhãn trạng thái', g((x) => { delete prof(x, 'goods').state_labels.sold; }), 'thiếu nhãn trạng thái sold');
  expect('nhãn cho trạng thái lạ', g((x) => { prof(x, 'goods').state_labels.ghost = { vi: 'Ma', en: 'Ghost' }; }), 'nhãn cho trạng thái lạ');
  expect('trạng thái mồ côi', g((x) => prof(x, 'raw_material').states.push('lost')), 'không tới được');
  expect('tuỳ chọn trên chuyển bắt buộc', g((x) => { delete prof(x, 'goods').transitions.find((t) => t.id === 'xuat_huy').optional; }), 'đánh dấu optional');
  // [2026-12-05 07:04 PM Johnny Chu - Chu Hoàng Anh] UIF-2 — bốn nguyên tắc master
  expect('chuyển không nối chứng từ', g((x) => { delete prof(x, 'goods').transitions.find((t) => t.id === 'khach_tra').link; }), 'thiếu link');
  expect('hàng hoá không có vị trí', g((x) => { prof(x, 'goods').keys = prof(x, 'goods').keys.filter((k) => k !== 'location'); }), 'thiếu định danh location');
  expect('CCDC không có người giữ', g((x) => { prof(x, 'tool').keys = prof(x, 'tool').keys.filter((k) => k !== 'holder'); }), 'thiếu định danh holder');
  expect('hồ sơ không có mục đích', g((x) => { prof(x, 'fixed_asset').keys = prof(x, 'fixed_asset').keys.filter((k) => k !== 'purpose'); }), 'thiếu định danh purpose');
  expect('dịch vụ có vị trí kho', g((x) => prof(x, 'service').keys.push('location')), 'không có vị trí kho');
  // app: bản đúng phủ đủ sáu hồ sơ
  const good = { schema: 'bizcity_item_lifecycle_app@1', app: 'self-test', golden_version: GOLDEN.version, types: GOLDEN.profiles.map((p) => ({ key: p.id, extends: p.id, capabilities: [...p.required], transitions: p.transitions.filter((t) => !t.optional).map((t) => t.id), keys: [...p.keys], tests: ['test/uif.test.ts'] })) };
  const goodFails = checkApp(good, { strict: true }).filter((f) => f.level === 'fail');
  if (goodFails.length) out.push({ id: 'SC-UIF-SELF', level: 'fail', where: 'app đúng', msg: 'bị chặn sai: ' + goodFails.map((f) => f.msg).join(' | ') });
  const a = (mut, strict = true) => { const x = clone(good); mut(x); return checkApp(x, { strict }); };
  const typ = (x, k) => x.types.find((t) => t.key === k);
  expect('tên trường sai khuôn', a((x) => { typ(x, 'tool').fields = { 'Bad-Name': { kind: 'text', label: 'x' } }; }), 'tên trường');
  expect('enum không có values', a((x) => { typ(x, 'tool').fields = { grade: { kind: 'enum', label: 'x' } }; }), 'enum cần values');
  expect('app thiếu khách trả', a((x) => { typ(x, 'goods').transitions = typ(x, 'goods').transitions.filter((t) => t !== 'khach_tra'); }), 'thiếu chuyển bắt buộc khach_tra');
  expect('app dịch vụ bật kho', a((x) => typ(x, 'service').capabilities.push('stock', 'receive')), 'trái bản chất');
  expect('app thiếu hồ sơ TSCĐ (--strict)', a((x) => { x.types = x.types.filter((t) => t.extends !== 'fixed_asset'); }), 'fixed_asset');
  expect('app loại mới trỏ hồ sơ lạ', a((x) => x.types.push({ key: 'jewelry.gold', extends: 'gold', capabilities: ['purchase'], transitions: ['mua'] })), 'không có');
  expect('app loại mới năng lực chưa đăng ký', a((x) => typ(x, 'goods').capabilities.push('melt_gold')), 'chưa đăng ký');
  expect('app CCDC thiếu người giữ trên bản ghi', a((x) => { typ(x, 'tool').keys = typ(x, 'tool').keys.filter((k) => k !== 'holder'); }), 'thiếu định danh holder');
  expect('app hàng hoá bật cấp phát mà không ghi người giữ', a((x) => typ(x, 'goods').capabilities.push('issue', 'assign_holder')), 'thiếu định danh holder');
  expect('app chuyển thêm không nối chứng từ', a((x) => { typ(x, 'goods').extra_transitions = [{ id: 'doi_hang', from: 'sold', to: 'in_stock', capability: 'stock' }]; }), 'thiếu link');
  expect('app trùng key', a((x) => x.types.push(clone(typ(x, 'goods')))), 'trùng key');
  expect('app chuyển thêm từ trạng thái cuối', a((x) => { typ(x, 'tool').extra_transitions = [{ id: 'hoi_sinh', from: 'disposed', to: 'in_use', capability: 'issue' }]; }), 'trạng thái cuối');
  return out;
}

/* ── chạy ── */
const args = process.argv.slice(2);
const asJson = args.includes('--json');
const argOf = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
let lane, checkIds, findings, scope;
if (argOf('--app')) {
  const file = resolve(argOf('--app'));
  lane = 'HOUSE'; scope = file; checkIds = ['SC-UIF-4'];
  let app; try { app = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { app = null; findings = [{ id: 'SC-UIF-4', level: 'fail', where: file, msg: 'không đọc được JSON: ' + e.message }]; }
  if (app) findings = checkApp(app, { strict: args.includes('--strict') });
} else {
  lane = 'HOUSE'; scope = 'bizcity-platform';
  checkIds = ['SC-UIF-1', 'SC-UIF-2', 'SC-UIF-3'];
  findings = [...checkVectors(), ...checkGolden(GOLDEN), ...checkStandard()];
  if (args.includes('--self-test')) { checkIds.push('SC-UIF-SELF'); findings.push(...selfTest()); }
}
const fails = findings.filter((f) => f.level === 'fail').length;
const result = {
  schema: 'bizcity_conformance_report@1', tool: 'item-lifecycle-check', tool_version: '0.1.0', standard: 'bizcity_item_lifecycle@1',
  ran_at: new Date().toISOString(), lane, scope,
  checks: checkIds.map((id) => ({ id, status: findings.some((f) => f.id === id && f.level === 'fail') ? 'fail' : findings.some((f) => f.id === id && f.level === 'warn') ? 'warn' : 'pass' })),
  findings, verdict: fails ? 'KHÔNG ĐẠT' : 'ĐẠT',
};
process.exit(print(result, asJson));
