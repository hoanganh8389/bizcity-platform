#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-06 08:50 PM Johnny Chu - Chu Hoàng Anh] CLL-02 — bộ kiểm bizcity_capability_learning@1 (BIZCITY-CAPABILITY-LEARNING-v1.md §8). Không phụ thuộc gói ngoài (R-PLAT-5), không gọi mạng.
//   node tools/capability-check.mjs --self-test     # SC-CLL-1: vector schema (mảnh biên nhận, quan sát, ca) + ví dụ trong chuẩn đúng schema + chuẩn nhắc đủ các định nghĩa
//   … --json                                        # bizcity_conformance_report@1
//   Dự kiến CLL-04: --repo <thư mục> [--strict] (SC-CLL-2…4), --collect, --report.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, print, validate } from './lib/json-schema.mjs';

const DIR = join(ROOT, 'schema/capability-learning');
const SCHEMA = JSON.parse(readFileSync(join(DIR, 'capability-learning.schema.json'), 'utf8'));
const V = JSON.parse(readFileSync(join(DIR, 'vectors/capability-learning.vectors.json'), 'utf8'));
const STD = readFileSync(join(ROOT, 'docs/standard/BIZCITY-CAPABILITY-LEARNING-v1.md'), 'utf8');
export const check = (def, v) => validate(SCHEMA, { $ref: `#/$defs/${def}` }, v);

const out = [];
const bad = (id, where, msg) => out.push({ id, level: 'fail', where, msg });

function selfTest() {
  const defs = new Set();
  for (const c of V.cases) {
    defs.add(c.def);
    if (!SCHEMA.$defs[c.def]) { bad('SC-CLL-1', c.name, `schema không có $defs.${c.def}`); continue; }
    if (!c.valid.length || !c.invalid.length) bad('SC-CLL-1', c.name, 'cần cả ca đúng lẫn ca sai');
    c.valid.forEach((v, i) => { const e = check(c.def, v); if (e.length) bad('SC-CLL-1', `${c.name} valid[${i}]`, 'bị từ chối: ' + e.join('; ')); });
    c.invalid.forEach((x, i) => { if (!check(c.def, x.value).length) bad('SC-CLL-1', `${c.name} invalid[${i}]`, `lọt (${x.why})`); });
  }
  // Ba bản ghi chính của chuẩn §2 phải có vector.
  for (const d of ['CapabilityLearningFragment', 'Observation', 'Case']) if (!defs.has(d)) bad('SC-CLL-1', 'vectors', `thiếu vector cho ${d}`);
  // Chuẩn phải nhắc các định nghĩa viết hoa của schema (như list-check).
  for (const d of Object.keys(SCHEMA.$defs).filter((k) => /^[A-Z]/.test(k) && k !== 'Decision')) if (!STD.includes(d)) bad('SC-CLL-1', 'BIZCITY-CAPABILITY-LEARNING-v1.md', `chuẩn chưa nhắc ${d} của schema`);
  // Ví dụ mảnh biên nhận trong chuẩn §2 phải đúng schema — tài liệu không được lệch máy đọc.
  const blocks = [...STD.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]);
  const ex = blocks.map((b) => { try { return JSON.parse(b); } catch { return null; } }).find((j) => j && j.capability_learning);
  if (!ex) bad('SC-CLL-1', 'BIZCITY-CAPABILITY-LEARNING-v1.md §2', 'không thấy ví dụ mảnh capability_learning dạng JSON');
  else { const e = check('CapabilityLearningFragment', ex.capability_learning); if (e.length) bad('SC-CLL-1', 'BIZCITY-CAPABILITY-LEARNING-v1.md §2', 'ví dụ sai schema: ' + e.join('; ')); }
}

selfTest();
const fails = out.length;
const result = {
  schema: 'bizcity_conformance_report@1', tool: 'capability-check', tool_version: '0.1.0', standard: 'bizcity_capability_learning@1',
  ran_at: new Date().toISOString(), lane: 'vector', scope: 'schema/capability-learning',
  checks: [{ id: 'SC-CLL-1', status: fails ? 'fail' : 'pass', note: `${V.cases.reduce((n, c) => n + c.valid.length, 0)} ca đúng · ${V.cases.reduce((n, c) => n + c.invalid.length, 0)} ca sai` }],
  findings: out, verdict: fails ? 'KHÔNG ĐẠT' : 'ĐẠT',
};
process.exitCode = print(result, process.argv.includes('--json'));
