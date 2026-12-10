// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-11-30 07:15 PM Johnny Chu - Chu Hoàng Anh] SYNC-1 — hàm tham chiếu của bizcity_sync@1 0.1 phần giao nhận: băm chuẩn hoá, chữ ký,
//   quyết định của sổ nhận, phân lớp phản hồi cho bên gửi. Thuần, không phụ thuộc gói ngoài (R-PLAT-5). Vector ở schema/sync/vectors/ lấy
//   đáp án từ đây; open-core và app PHP phải ra cùng kết quả.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

/** JSON chuẩn hoá: khoá sắp theo điểm mã UTF-16 ở mọi cấp, không khoảng trắng, chuỗi / số theo JSON.stringify. Không nhận undefined, hàm, số không hữu hạn. */
export function canonicalJson(v) {
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Error('số không hữu hạn'); return JSON.stringify(v); }
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(',')}]`;
  if (typeof v === 'object') {
    const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(v[k])}`).join(',')}}`;
  }
  throw new Error(`kiểu không hỗ trợ: ${typeof v}`);
}

/** Băm nội dung của một sự kiện: `sha256:<hex>` trên JSON chuẩn hoá của `event` (không gồm `target` — cùng sự kiện gửi nhiều đích có cùng băm). */
export const bodyHash = (event) => `sha256:${createHash('sha256').update(canonicalJson(event), 'utf8').digest('hex')}`;

/** Chữ ký: cùng khuôn webhook đang chạy của lõi — `t=<giây>,v1=<hex HMAC-SHA256(khoá, "<t>.<thân thô>")>`. */
export const sign = (key, rawBody, t) => `t=${t},v1=${createHmac('sha256', key).update(`${t}.${rawBody}`, 'utf8').digest('hex')}`;

/**
 * Kiểm chữ ký. `keys` = các khoá đang hiệu lực của app gửi theo `keyId` (hai khoá song song khi xoay). Trả null nếu đạt, hoặc reason.
 * Cửa sổ thời gian mặc định 300 giây hai phía.
 */
export function verify({ header, keyId, rawBody, now, keys, windowSec = 300, revoked = [] }) {
  if (revoked.includes(keyId)) return 'SYNC_KEY_REVOKED';
  const key = keys[keyId];
  if (!key) return 'SYNC_SIGNATURE_INVALID';
  const m = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(header ?? '');
  if (!m) return 'SYNC_SIGNATURE_INVALID';
  const t = Number(m[1]);
  if (Math.abs(now - t) > windowSec) return 'SYNC_SIGNATURE_EXPIRED';
  const want = Buffer.from(sign(key, rawBody, t).slice(-64), 'hex');
  const got = Buffer.from(m[2], 'hex');
  return want.length === got.length && timingSafeEqual(want, got) ? null : 'SYNC_SIGNATURE_INVALID';
}

/**
 * Quyết định của sổ nhận cho khoá (bản cài nguồn, mã sự kiện, đơn vị đích).
 * existing = dòng đã có (hoặc null) { bodyHash, receipt }; incomingHash = băm của lần gửi này.
 */
export function inboxDecision(existing, incomingHash) {
  if (!existing) return { outcome: 'accepted', http: 202 };
  if (existing.bodyHash === incomingHash) return { outcome: 'duplicate', http: 200, receipt: 'stored' };
  return { outcome: 'conflict', http: 409, code: 'CONFLICT', reason: 'SYNC_CONTENT_MISMATCH', quarantine: true };
}

const PERMANENT = new Set([400, 401, 403, 404, 409, 410, 413, 415, 422]);

/**
 * Bên gửi đọc phản hồi của điểm nhận ⇒ lớp: `done` (đã có biên nhận khớp), `retry` (tạm thời), `permanent` (không thử lại, dead).
 * `response` = { status, receipt?, retryAfter? } hoặc { network: 'timeout' | 'refused' | 'reset' }. `expect` = { eventId, target }.
 * Retry-After (giây) có trần `maxRetryAfterSec`.
 */
export function classifyResponse(response, expect, { maxRetryAfterSec = 3600 } = {}) {
  if (response.network) return { class: 'retry', reason: `network:${response.network}` };
  const s = response.status;
  if (s >= 200 && s < 300) {
    // 2xx không kèm biên nhận khớp KHÔNG phải xong (ADR-0003 open-core §2.5) ⇒ gửi lại cùng mã; điểm nhận đúng chuẩn trả biên nhận đã lưu.
    const r = response.receipt;
    if (!r || r.eventId !== expect.eventId || r.target?.instance !== expect.target.instance || r.target?.tenant !== expect.target.tenant) {
      return { class: 'retry', reason: 'receipt-mismatch' };
    }
    return { class: 'done' };
  }
  if (s === 429 || s === 503) {
    const ra = Number.isFinite(response.retryAfter) ? Math.min(Math.max(0, response.retryAfter), maxRetryAfterSec) : undefined;
    return ra === undefined ? { class: 'retry', reason: `http:${s}` } : { class: 'retry', reason: `http:${s}`, retryAfterSec: ra };
  }
  if (s >= 500) return { class: 'retry', reason: `http:${s}` };
  if (PERMANENT.has(s)) return { class: 'permanent', reason: `http:${s}` };
  return { class: 'permanent', reason: `http:${s}` };
}

// [2026-12-04 10:19 AM Johnny Chu - Chu Hoàng Anh] SYNC-BUCKETS — bản tham chiếu §5c: vùng của một dòng + mã băm từng vùng
/** Vùng = bits/4 ký tự hex đầu của sha256(UTF-8(id)). */
export function bucketOf(id, bits) {
  if (![4, 8, 12].includes(bits)) throw new Error('bits phải là 4, 8 hoặc 12');
  return createHash('sha256').update(String(id), 'utf8').digest('hex').slice(0, bits / 4);
}
/** Mã băm từng vùng: dòng "id\tversion\t0|1", xếp theo byte UTF-8 của id, nối "\n"; chỉ vùng có dòng, xếp theo vùng. */
export function bucketHashes(rows, bits) {
  const by = new Map();
  for (const r of rows) { const b = bucketOf(r.id, bits); if (!by.has(b)) by.set(b, []); by.get(b).push(r); }
  return [...by.keys()].sort().map((b) => {
    const rs = by.get(b).slice().sort((x, y) => Buffer.compare(Buffer.from(String(x.id), 'utf8'), Buffer.from(String(y.id), 'utf8')));
    const text = rs.map((r) => `${r.id}\t${r.version}\t${r.deleted ? 1 : 0}`).join('\n');
    return { bucket: b, count: rs.length, hash: `sha256:${createHash('sha256').update(text, 'utf8').digest('hex')}`, text };
  });
}
