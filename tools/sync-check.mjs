#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-11-30 07:15 PM Johnny Chu - Chu Hoàng Anh] SYNC-1 — bộ kiểm bizcity_sync@1 0.1 phần giao nhận. Không phụ thuộc gói ngoài (R-PLAT-5).
//   node tools/sync-check.mjs --self-test     # SC-SYNC-1 schema · SC-SYNC-2 băm + chữ ký · SC-SYNC-3 sổ nhận · SC-SYNC-4 phân lớp phản hồi
//   SC-SYNC-5…8 (feed, con trỏ snapshot, đối soát, chuyển chủ) thêm ở 0.2 — chưa có trong bộ này.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, print, validate } from './lib/json-schema.mjs';
import { bodyHash, classifyResponse, inboxDecision, verify } from './lib/sync-delivery.mjs';

const DIR = join(ROOT, 'schema/sync');
const SCHEMA = JSON.parse(readFileSync(join(DIR, 'delivery.schema.json'), 'utf8'));
const V = JSON.parse(readFileSync(join(DIR, 'vectors/delivery.vectors.json'), 'utf8'));
const check = (def, v) => validate(SCHEMA, { $ref: `#/$defs/${def}` }, v);
const out = [];
const bad = (id, where, msg) => out.push({ id, level: 'fail', where, msg });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

for (const c of V.cases) {
  c.valid.forEach((v, i) => { const e = check(c.def, v); if (e.length) bad('SC-SYNC-1', `${c.name} valid[${i}]`, 'bị từ chối: ' + e.join('; ')); });
  c.invalid.forEach((v, i) => { if (!check(c.def, v).length) bad('SC-SYNC-1', `${c.name} invalid[${i}]`, 'lọt: ' + JSON.stringify(v).slice(0, 160)); });
}
const std = readFileSync(join(ROOT, 'docs/standard/BIZCITY-SYNC-v1.md'), 'utf8');
for (const d of Object.keys(SCHEMA.$defs).filter((k) => /^[A-Z]/.test(k))) if (!std.includes(d)) bad('SC-SYNC-1', 'BIZCITY-SYNC-v1.md', `chuẩn chưa nhắc ${d} của schema`);
for (const r of SCHEMA.$defs.InboundError.properties.error.properties.details.properties.reason.enum) if (!std.includes(r)) bad('SC-SYNC-1', 'BIZCITY-SYNC-v1.md', `chuẩn chưa khai reason ${r}`);

for (const h of V.hash) { const got = bodyHash(h.event); if (got !== h.expect) bad('SC-SYNC-2', `hash: ${h.name}`, `${got} ≠ ${h.expect}`); }
const s = V.signature;
for (const c of s.cases) {
  const got = verify({ header: s.header, keyId: c.keyId, rawBody: c.rawBody ?? s.rawBody, now: c.now ?? s.now, keys: s.keys, revoked: c.revoked ?? [] });
  if (got !== c.expect) bad('SC-SYNC-2', `chữ ký: ${c.name}`, `${got} ≠ ${c.expect}`);
}

for (const c of V.inbox) { const got = inboxDecision(c.existing, c.incoming); if (!same(got, c.expect)) bad('SC-SYNC-3', c.name, `${JSON.stringify(got)} ≠ ${JSON.stringify(c.expect)}`); }

for (const c of V.classify.cases) {
  const got = classifyResponse(c.response, V.classify.expect);
  if (!same(got, c.expect)) bad('SC-SYNC-4', c.name, `${JSON.stringify(got)} ≠ ${JSON.stringify(c.expect)}`);
  if (c.response.receipt && c.expect.class === 'done') { const e = check('DeliveryReceipt', c.response.receipt); if (e.length) bad('SC-SYNC-4', c.name, 'biên nhận sai schema: ' + e.join('; ')); }
}

const ids = ['SC-SYNC-1', 'SC-SYNC-2', 'SC-SYNC-3', 'SC-SYNC-4'];
const fails = out.length;
const result = { schema: 'bizcity_conformance_report@1', tool: 'sync-check', tool_version: '0.1.0', standard: 'bizcity_sync@1', ran_at: new Date().toISOString(), lane: 'vector', scope: 'schema/sync',
  checks: ids.map((id) => ({ id, status: out.some((x) => x.id === id) ? 'fail' : 'pass' })), findings: out, verdict: fails ? 'KHÔNG ĐẠT' : 'ĐẠT' };
process.exitCode = print(result, process.argv.includes('--json'));
