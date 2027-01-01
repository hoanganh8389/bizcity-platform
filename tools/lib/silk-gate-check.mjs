// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-18 02:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-1 — Silk Completion Gate: kiểm TỪNG loại quyết định trong một chỗ (silk gate gọi vào đây).
//   CREATE: nguồn có thật, chỉ mục có id, không trùng ý định. EVOLVE: tri thức đổi VÀ version tăng (semver). Sửa sợi mà tri thức không đổi (ghim lại) = REUSE.
//   REUSE: id có thật (ngoài repo: phải giải được qua thư viện ở commit ghim, không thì UNKNOWN), version khai phải khớp, quy tắc dẫn phải có.
//   NO-OP: lý do thật, không phải câu mẫu. Dùng lại compareVersion / contentOf / similarSilks đã có, không viết lần hai. Chỉ đọc Git.
import { execFileSync } from 'node:child_process';
import { exists, parse, prefetch, refsOf, textAt } from '../silk.mjs';
import { contentOf, plain } from './silk-content.mjs';
import { similarSilks } from './silk-ledger.mjs';

const tryGit = (repo, args) => { try { return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }); } catch { return null; } };
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).map(String);

/** So hai version x.y.z: > 0 khi a mới hơn b. Version lạ ⇒ NaN (không coi là đã tăng). */
export function compareVersion(a, b) {
  const p = (v) => (/^\d+\.\d+\.\d+$/.test(String(v)) ? String(v).split('.').map(Number) : null);
  const x = p(a), y = p(b);
  if (!x || !y) return NaN;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

// [2026-12-18 02:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-2 — khoá tri thức: meta trừ trường trạng thái / ghim + các mục có cấu trúc (ý định, quy tắc, luồng, ví dụ, test / nghiệm thu / dùng lại / giới hạn);
//   KHÔNG gồm Lịch sử / Ghi công / Nguồn (ghi nhận đồng ý công bố không đổi luật — ca thật open-ketoan #1899). Bảng quy tắc khác khuôn ⇒ lấy nguyên dòng `| Rxx |`.
const VOLATILE = new Set(['commit', 'updated', 'version', 'runs', 'verification', 'acceptance', 'acceptance_ref', 'sharing', 'consent_ref', 'implementation', 'spec']);
/** Sợi ở một ref: meta, khoá tri thức (KHÔNG gồm commit / ngày / version / trạng thái, vì ghim lại hay đổi trạng thái không đổi luật) và mã quy tắc. */
export function silkAt(repo, ref, path) {
  const text = ref ? textAt(repo, ref, path) : null;
  const s = text && parse(text);
  if (!s) return null;
  const c = contentOf(s.meta, s.body);
  return { meta: s.meta, body: s.body, rules: new Set(c.rules.map((r) => r.id)), knowledge: JSON.stringify([Object.entries(s.meta).filter(([k]) => !VOLATILE.has(k)).sort(), c.intent, c.warnings, rulesKey(c, s.body), c.flow, c.example, c.sections]) };
}

const rulesKey = (c, body) => (c.rules.length ? c.rules.map((x) => [x.id, x.type, x.text]) : body.split('\n').filter((l) => /^\|\s*R\d{1,3}\s*\|/.test(l)).map((l) => plain(l)));

/** Nguồn sợi dẫn mà không có ở `ref` (tệp hay thư mục). */
function missingSources(repo, ref, body) {
  const paths = refsOf(body).map((r) => r.split('#')[0]).filter(Boolean);
  prefetch(repo, paths.map((p) => [ref, p]));
  return paths.filter((p) => !exists(repo, ref, p));
}

/** Id trong chỉ mục ở `ref`; null = repo không có chỉ mục (không bắt buộc). */
function indexIds(repo, ref, dir) {
  const raw = tryGit(repo, ['show', `${ref}:${dir}/index.json`]);
  if (raw === null) return null;
  try { return new Set((JSON.parse(raw).items ?? []).map((i) => i.id)); } catch { return new Set(); }
}

const SILK_KIND = (path, dir) => path.startsWith(`${dir}/`) && path.endsWith('.silk.md');

/**
 * Quyết định suy từ diff, mỗi tệp sợi một mục: { decision, ids, from, problems: [{code,msg}] }.
 * `others` = sợi khác ở head (để kiểm trùng ý định khi CREATE).
 */
export function diffDecisions(repo, { from, head, dir, changed }) {
  const ids = indexIds(repo, head, dir);
  const silks = changed.filter((c) => SILK_KIND(c.path, dir) && c.state !== 'D');
  const others = (tryGit(repo, ['ls-tree', '--name-only', head, `${dir}/`]) ?? '').split('\n').filter((p) => p.endsWith('.silk.md'))
    .map((p) => silkAt(repo, head, p)?.meta).filter(Boolean);
  return silks.map(({ state, path }) => {
    const id = path.slice(dir.length + 1, -'.silk.md'.length);
    const after = silkAt(repo, head, path);
    const before = state === 'A' ? null : silkAt(repo, from, path);
    const problems = [];
    const lost = after ? missingSources(repo, head, after.body) : [];
    if (lost.length) problems.push({ code: 'SOURCE_MISSING', msg: `${id}: nguồn không có ở head — ${lost.slice(0, 3).join(', ')}` });
    if (!after) return { decision: 'EVOLVE', ids: [id], from: 'diff', problems: [{ code: 'SILK_UNREADABLE', msg: `${id}: tệp sợi không đọc được` }] };
    if (!before) return { decision: 'CREATE', ids: [id], from: 'diff', problems: [...problems, ...createProblems(id, after, ids, others)] };
    if (before.knowledge === after.knowledge) return { decision: 'REUSE', ids: [id], from: 'diff-repin', problems };
    if (!(compareVersion(after.meta.version, before.meta.version) > 0)) problems.push({ code: 'VERSION_NOT_BUMPED', msg: `${id}: tri thức đổi nhưng version ${before.meta.version} → ${after.meta.version} không tăng (semver)` });
    return { decision: 'EVOLVE', ids: [id], from: 'diff', problems };
  });
}

function createProblems(id, after, ids, others) {
  const out = [];
  if (ids && !ids.has(id)) out.push({ code: 'INDEX_STALE', msg: `${id}: chưa có trong chỉ mục — chạy silk index` });
  const allowed = new Set([...list(after.meta.related), ...list(after.meta.supersedes), ...list(after.meta.distinct_from)]);
  const dup = similarSilks(others.filter((m) => m.id !== id), `${after.meta.intent ?? ''} ${after.meta.title ?? ''}`).filter((h) => !allowed.has(h.id));
  if (dup.length) out.push({ code: 'DUPLICATE_INTENT', msg: `${id}: trùng ý định với ${dup.slice(0, 3).map((h) => h.id).join(', ')} — EVOLVE sợi đó, hoặc khai related / supersedes` });
  return out;
}

// Câu mẫu không phải lý do. Lý do chỉ nói về kỹ thuật (không đụng lõi / migration) không nói gì về tri thức: nhắc, chưa chặn (Q-SCG-3).
const PLACEHOLDER = /^(<[^>]*>|lý do|ly do|reason|\.{3}|…|n\/a|na|none|không có|-+)$/i;
// [2027-01-01 05:54 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — thêm "chỉ sửa mã", "chỉ tài liệu kế hoạch, chưa có hành vi mới": vẫn chỉ nhắc (Q-SCG-3)
const TECHNICAL = /^(?:[\s,.;—–-]|không|đụng|chạm|lõi|core|migration|schema|no|touch|thay đổi|đổi|chỉ|sửa|mã|code|tài liệu|kế hoạch|chưa|có|hành vi|mới|only|docs?)*$/iu;
// [2027-01-01 05:54 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — hoãn tri thức không phải "không có tri thức": lý do tự nhận là còn phải ghi (ca thật open-kiot #337, #340 "… cập nhật khi có mã"). Chỉ khớp câu hứa ghi sau, không khớp chữ "sau" nói về thời gian khác.
const DEFERRED = new RegExp([
  String.raw`(?<!\p{L})(?:cập nhật|bổ sung|ghi|tạo|viết|làm|thêm|sửa|update|add|capture|create|write|evolve)(?!\p{L})[^.;]{0,40}?(?<!\p{L})(?:khi (?:đã )?(?:có|làm|viết|xong) (?:mã|code)|ở (?:PR|lần|lượt|đợt) (?:sau|khác|kế)|sau khi (?:có|xong) (?:mã|code)|sau(?=\s*(?:[.;,)]|$))|later|in a follow-?up|when (?:the )?code|once (?:the )?code)`,
  String.raw`(?<!\p{L})(?:chờ|đợi) (?:có )?(?:mã|code)(?!\p{L})`, String.raw`(?<!\p{L})để (?:PR |lần |lượt |đợt )?sau(?=\s*(?:[.;,)]|$))`, String.raw`(?:không|chưa) (?:có|đủ) thời gian`, 'no time',
].join('|'), 'iu');

/** Kiểm một dòng NO-OP. `business`: thay đổi có dấu hiệu nghiệp vụ. */
export function noopProblems(reason, business) {
  const r = String(reason ?? '').trim();
  if (r.length < 8) return { problems: [{ code: 'NOOP_NO_REASON', msg: 'NO-OP phải kèm lý do' }], warnings: [] };
  if (PLACEHOLDER.test(r)) return { problems: [{ code: 'NOOP_PLACEHOLDER', msg: `NO-OP: "${r}" là câu mẫu, không phải lý do` }], warnings: [] };
  if (DEFERRED.test(r)) return { problems: [{ code: 'NOOP_DEFERRED', msg: `NO-OP: "${r}" là hoãn ghi, không phải không có tri thức — điều đã chốt thì sửa sợi ngay ở mức đặc tả (implementation: spec-only), chưa chốt thì ghi rõ là chưa chốt` }], warnings: [] };
  const warnings = business && TECHNICAL.test(r) ? [{ code: 'NOOP_REASON_TECHNICAL', msg: `NO-OP: "${r}" chỉ nói về kỹ thuật — ghi vì sao không có tri thức nghiệp vụ mới (đã có trong <Silk ID>? chỉ giao diện?)` }] : [];
  return { problems: [], warnings };
}

/**
 * Kiểm một REUSE đã khai. `own`: Map id → meta ở head; `library`: mục thư viện (mảng) hoặc null khi không nạp được.
 * Trả { problems, unknowns, warnings } — ngoài repo mà không giải được là UNKNOWN, không bao giờ COVERED.
 */
export function reuseProblems(id, { version, rules }, own, library) {
  const out = { problems: [], unknowns: [], warnings: [] };
  if (id.includes(':')) {
    const hit = library?.find((it) => `${it.repo}:${it.id}` === id);
    if (!hit) out.unknowns.push({ code: 'REUSE_UNRESOLVED', msg: `REUSE ${id}: không giải được qua thư viện ở commit ghim${library ? '' : ' (chưa nạp thư viện)'}` });
    else if (version && hit.version && String(hit.version) !== version) out.problems.push({ code: 'REUSE_VERSION_MISMATCH', msg: `REUSE ${id}@${version}: thư viện đang có ${hit.version}` });
    return out;
  }
  const meta = own.get(id);
  if (!meta) { out.problems.push({ code: 'REUSE_UNKNOWN_ID', msg: `không có sợi "${id}"` }); return out; }
  if (version && String(meta.version) !== version) out.problems.push({ code: 'REUSE_VERSION_MISMATCH', msg: `REUSE ${id}@${version}: sợi đang là ${meta.version}` });
  const bad = rules.filter((r) => !meta.__rules?.has(r));
  if (bad.length) out.problems.push({ code: 'REUSE_RULE_UNKNOWN', msg: `REUSE ${id}: sợi không có quy tắc ${bad.join(', ')}` });
  if (!rules.length) out.warnings.push({ code: 'REUSE_WITHOUT_EVIDENCE', msg: `REUSE ${id}: ghi quy tắc đã dùng (vd. Silk: REUSE ${id} R01) để có bằng chứng dùng lại` });
  return out;
}

/** Map id → meta (kèm __rules) của mọi sợi ở `ref`. */
export function ownSilks(repo, ref, dir) {
  const out = new Map();
  for (const p of (tryGit(repo, ['ls-tree', '--name-only', ref, `${dir}/`]) ?? '').split('\n').filter((x) => x.endsWith('.silk.md'))) {
    const s = silkAt(repo, ref, p);
    if (s) out.set(p.slice(dir.length + 1, -'.silk.md'.length), { ...s.meta, __rules: s.rules });
  }
  return out;
}

/** Glob đường dẫn (`*`, `**`) ⇒ RegExp. */
export const globRe = (g) => new RegExp(`^${String(g).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '\u0000').replace(/\*\*/g, '\u0001').replace(/\*/g, '[^/]*').replace(/\u0000/g, '(?:.*/)?').replace(/\u0001/g, '.*')}$`);

/** Đường nghiệp vụ riêng của repo (`<dir>/gate.json`, đọc ở BASE: PR không tự nới cổng của mình) cộng `extra` (chỉ để đo thử khi chạy bóng). */
export function businessPaths(repo, base, dir, extra = []) {
  return gateConfig(repo, base, dir, extra).paths;
}
/** Như trên kèm trạng thái cấu hình: 'ok' · 'absent' (chưa khai) · 'invalid' (tệp hỏng — không được coi như rỗng). */
export function gateConfig(repo, base, dir, extra = []) {
  const raw = tryGit(repo, ['show', `${base}:${dir}/gate.json`]);
  let own = [], state = raw === null ? 'absent' : 'ok';
  try { if (raw !== null) own = list(JSON.parse(raw).business_paths); } catch { state = 'invalid'; }
  return { state, paths: [...own, ...list(extra)].map(globRe) };
}
