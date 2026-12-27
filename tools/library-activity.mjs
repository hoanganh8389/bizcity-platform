#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-11 01:08 PM Johnny Chu - Chu Hoàng Anh] LCL-C01 — bộ kiểm hợp đồng bizcity_library_activity@1 + bizcity_library_manifest@1 (PHASE-005 · 32, ADR-0004). Chỉ thư viện chuẩn Node (R-PLAT-5), không gọi mạng.
//   Sự kiện: chỉ thêm, khoá (source, repo_id, upstream_key) ⇒ event_id suy từ khoá; trùng khoá cùng băm = một sự kiện, khác băm = XUNG ĐỘT (quarantine);
//   tự khai không bao giờ là verified; không URL / email / token / đường dẫn máy / markup / ký tự điều khiển. Manifest: băm + cỡ từng tệp, phạm vi, chữ ký ed25519
//   kiểm bằng khoá tin cậy đưa vào TỪ NGOÀI (--keys); không chữ ký ⇒ UNSIGNED, không bao giờ in VERIFIED (checksum đơn thuần không chứng minh nguồn).
//   node tools/library-activity.mjs --self-test                         # SC-LA-1 vector sự kiện + lô; SC-LA-2 vector manifest + ký/kiểm khứ hồi + tệp trên đĩa
//   node tools/library-activity.mjs check <tệp.json|.jsonl>…            # kiểm sự kiện (một, mảng, hoặc mỗi dòng một) — báo trùng / xung đột
//   node tools/library-activity.mjs manifest --repo-slug o/r --repo-id N --source-sha <sha> --snapshot merged|release [--release v] --generation N --files <đường>… [--evidence type:value…] [--out f]
//   node tools/library-activity.mjs sign --manifest f --key <pem NGOÀI repo> --key-id <id> [--out f]
//   node tools/library-activity.mjs verify --manifest f [--dir <gốc tệp>] [--keys <tệp khoá tin cậy>] [--allow-unsigned]
// [2026-12-11 01:20 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — bên phát + replay (sổ chỉ thêm library/_activity/<repo>.jsonl):
//   node tools/library-activity.mjs from-changes <changes.json>… [--repo <dir>] [--append]   # biên nhận symbol ⇒ asset.* + release.published
//   node tools/library-activity.mjs releases <repo> [--repo <dir>] [--append]                # release.published cho mọi bản trong library/index.json
//   node tools/library-activity.mjs from-uses --new u.json [--old u.json] [--repo <dir>] [--append]   # cạnh dùng lại mới ⇒ asset.reused
//   node tools/library-activity.mjs from-github <payload.json> --event pull_request [--via api] [--append]
//   node tools/library-activity.mjs replay [<tệp>…] [--json] [--write]                       # projection tất định; --write ⇒ library/_activity/projection.json
//   node tools/library-activity.mjs check-library                                            # SC-LA-4 + SC-LA-5 (npm test)
// [2026-12-11 05:26 PM Johnny Chu - Chu Hoàng Anh] LCL-C03 — manifest của chính library/ cho bên đọc (plugin tracking-open-library):
//   node tools/library-activity.mjs publish-library [--write]   # library/manifest.json (merged, UNSIGNED tới Q-LCL-12); tệp ghim theo source_sha = commit nền
// [2026-12-11 09:42 PM Johnny Chu - Chu Hoàng Anh] Q-LCL-12 — publish-library --write TỰ KÝ khi máy có khoá riêng (BIZCITY_LIBRARY_KEY, mặc định ~/.bizcity-keys/library-signing-2026.pem, ngoài repo);
//   không có khoá ⇒ ghi bản chưa ký + cảnh báo (bizcity.vn giữ thế hệ đã ký cũ). check-library: chữ ký có mà sai ⇒ KHÔNG ĐẠT; chưa ký ⇒ cảnh báo SC-LA-6.
// Thoát: 0 ĐẠT · 1 KHÔNG ĐẠT · 2 dùng sai.
import { spawnSync } from 'node:child_process';
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign as edSign, verify as edVerify } from 'node:crypto';
import { appendFileSync, existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { ROOT, validate } from './lib/json-schema.mjs';
import { canon } from './code-quality-check.mjs';
import { LEAKS } from './verification-run-check.mjs';
import { verCmp } from './symbol-inventory.mjs';
import { canonicalSlug } from './lib/repo-alias.mjs'; // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4

const DIR = join(ROOT, 'schema/library-activity');
export const SCHEMA = JSON.parse(readFileSync(join(DIR, 'library-activity.schema.json'), 'utf8'));
const VECTORS = JSON.parse(readFileSync(join(DIR, 'vectors/library-activity.vectors.json'), 'utf8'));
const TOOL = 'bizcity-platform/library-activity';
const TOOL_VERSION = '1.0.0';
const MAX_EVENT_BYTES = 8192;
const SKEW_MS = 5 * 60e3;
const ED25519_SPKI = Buffer.from('302a300506032b6570032100', 'hex');
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

// ── chữ an toàn (R-LA-6 / R-LM-6) ───────────────────────────────────────────────────────────────
const UNSAFE = [
  ...LEAKS,
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/, 'địa chỉ email'],
  [/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/, 'ký tự điều khiển'],
  [/[‪-‮⁦-⁩​-‏﻿]/, 'ký tự ẩn / đảo chiều'],
  [/�/, 'ký tự thay thế U+FFFD (mã hoá hỏng)'],
];
/** Mọi chuỗi trong giá trị (đệ quy), kèm đường dẫn. */
function strings(v, path = '$', out = []) {
  if (typeof v === 'string') out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out.push([`${path}{key}`, k]); strings(x, `${path}.${k}`, out); }
  return out;
}
function unsafeText(v, rule) {
  const out = [];
  for (const [where, s] of strings(v)) for (const [re, what] of UNSAFE) if (re.test(s)) { out.push({ rule, message: `${where}: ${what}` }); break; }
  return out;
}

// ── sự kiện ────────────────────────────────────────────────────────────────────────────────────
/** event_id = act_ + 32 hex đầu của sha256(canon([source, repo_id, upstream_key])) — cùng khoá ⇒ cùng id (idempotent). */
export const eventIdOf = (e) => `act_${sha256(canon([e.source, e.repo_id, e.upstream_key])).slice(0, 32)}`;
export const dedupeKey = (e) => canon([e.source, e.repo_id, e.upstream_key]);

const NEED_EVIDENCE = new Set(['asset.fixed', 'asset.optimized', 'asset.verified', 'asset.verification_failed']);
const NOT_YET_TRUSTED = new Set(['pr.opened', 'pr.updated', 'pr.reviewed', 'pr.closed_unmerged']);

/** Luật ngoài khuôn của một sự kiện. Trả [{ rule, message }]. */
export function checkActivity(e) {
  const se = validate(SCHEMA, SCHEMA.$defs.activity, e);
  if (se.length) return se.map((m) => ({ rule: 'schema', message: m }));
  const out = [];
  const bad = (rule, message) => out.push({ rule, message });
  if (e.event_id !== eventIdOf(e)) bad('R-LA-2', `event_id phải là ${eventIdOf(e)} (suy từ source + repo_id + upstream_key)`);
  if (e.source_sha === null && !e.source_sha_reason) bad('R-LA-3', 'source_sha null thì phải có source_sha_reason');
  if (e.source_sha !== null && e.source_sha_reason) bad('R-LA-3', 'source_sha_reason chỉ dùng khi source_sha null');
  // R-LA-4: loại sự kiện ↔ trường
  const t = e.event_type;
  if (t.startsWith('pr.') && (e.source !== 'github' || e.pr_number === null)) bad('R-LA-4', `${t}: nguồn phải là github và có pr_number`);
  if ((t === 'pr.merged' || t === 'release.published') && e.source_sha === null) bad('R-LA-4', `${t}: phải có source_sha (merge SHA / SHA của tag)`);
  if (t === 'release.published' && e.release === null) bad('R-LA-4', 'release.published: phải có release');
  if (t.startsWith('asset.') && !e.asset_ids.length) bad('R-LA-4', `${t}: phải có ít nhất một asset_id`);
  if (NEED_EVIDENCE.has(t) && !e.evidence_ref) bad('R-LA-4', `${t}: phải có evidence_ref (không suy từ tiêu đề PR)`);
  if (t.startsWith('discussion.') && !['wordpress', 'github'].includes(e.source)) bad('R-LA-4', `${t}: nguồn phải là wordpress hoặc github`);
  if (t.startsWith('sync.') && !['platform', 'wordpress'].includes(e.source)) bad('R-LA-4', `${t}: nguồn phải là platform hoặc wordpress`);
  // R-LA-5: tin cậy — tự khai không nâng lên verified
  const verified = e.verification_state === 'verified' || e.provenance === 'verified';
  if (verified && !(e.verification_state === 'verified' && e.provenance === 'verified')) bad('R-LA-5', 'verified phải đồng thời ở provenance và verification_state');
  if (verified && !['github', 'platform'].includes(e.source)) bad('R-LA-5', `nguồn ${e.source} không bao giờ là verified`);
  if (e.provenance === 'declared' && e.verification_state === 'verified') bad('R-LA-5', 'sự kiện tự khai không được là verified');
  if (NOT_YET_TRUSTED.has(t) && e.verification_state === 'verified') bad('R-LA-5', `${t}: chưa merge ⇒ chỉ là đề xuất, không verified`);
  if (t === 'asset.verified' && e.verification_state !== 'verified') bad('R-LA-5', 'asset.verified cần verification_state verified');
  if (t === 'asset.verification_failed' && e.verification_state !== 'failed') bad('R-LA-5', 'asset.verification_failed cần verification_state failed');
  // R-LA-6: chữ an toàn
  out.push(...unsafeText(e, 'R-LA-6'));
  if (e.summary && /[<>]|[a-z][a-z0-9+.-]*:\/\/|\bjavascript:|\bdata:/i.test(e.summary)) bad('R-LA-6', 'summary là chữ thuần: không markup, không URL');
  for (const r of ['source_ref', 'evidence_ref']) if (e[r] && /\/\/|^[a-z][a-z0-9+.-]*:\//i.test(e[r].value)) bad('R-LA-6', `${r}: locator, không phải URL (URL dựng từ cấu hình phía đọc)`);
  if (e.visibility === 'redacted' && 'summary' in e) bad('R-LA-6', 'visibility redacted thì không có summary');
  // R-LA-7: thời gian
  const occ = Date.parse(e.occurred_at), rec = Date.parse(e.received_at);
  if (occ > rec + SKEW_MS) bad('R-LA-7', 'occurred_at sau received_at quá 5 phút');
  if (e.published_at && Date.parse(e.published_at) < occ) bad('R-LA-7', 'published_at trước occurred_at');
  // R-LA-8: cỡ
  const bytes = Buffer.byteLength(canon(e));
  if (bytes > MAX_EVENT_BYTES) bad('R-LA-8', `sự kiện ${bytes} byte > ${MAX_EVENT_BYTES}`);
  // R-LA-9: người
  for (const a of e.public_actor_ids) if (a.id.startsWith('wp:') && e.source !== 'wordpress') bad('R-LA-9', `${a.id}: mã WP chỉ trong sự kiện nguồn wordpress`);
  if (e.supersedes === e.event_id) bad('R-LA-9', 'supersedes không trỏ chính nó');
  return out;
}

/** Lô sự kiện: hợp lệ từng cái + khử trùng theo khoá. Trả { events, unique, duplicates, conflicts, errors }. */
export function checkBatch(list) {
  const seen = new Map();
  const res = { events: list.length, unique: 0, duplicates: 0, conflicts: [], errors: [] };
  list.forEach((e, i) => {
    for (const f of checkActivity(e)) res.errors.push({ index: i, ...f });
    if (!e || typeof e !== 'object') return;
    const k = dedupeKey(e);
    if (!seen.has(k)) { seen.set(k, e.payload_hash); res.unique++; return; }
    if (seen.get(k) === e.payload_hash) res.duplicates++;
    else res.conflicts.push({ index: i, rule: 'R-LA-10', message: `trùng khoá ${e.upstream_key} nhưng khác payload_hash ⇒ quarantine` });
  });
  return res;
}

/** Đọc tệp sự kiện: UTF-8 nghiêm (byte hỏng ⇒ lỗi), bỏ BOM; JSON một / mảng, hoặc JSONL. */
export function parseEvents(buf) {
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { throw new Error('R-LA-11: không phải UTF-8 hợp lệ'); }
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const t = text.trim();
  if (!t) throw new Error('R-LA-11: tệp rỗng');
  try { const v = JSON.parse(t); return Array.isArray(v) ? v : [v]; } catch { /* thử JSONL */ }
  return t.split(/\r?\n/).filter((l) => l.trim()).map((l, i) => {
    try { return JSON.parse(l); } catch { throw new Error(`R-LA-11: dòng ${i + 1} không phải JSON`); }
  });
}

// ── manifest ───────────────────────────────────────────────────────────────────────────────────
const SAFE_PATH = /^library\/(?!(.*\/)?\.\.?(\/|$))[A-Za-z0-9._@+-]+(\/[A-Za-z0-9._@+-]+)*$/;
export const scopeHashOf = (files) => `sha256:${sha256(canon(files))}`;
const unsigned = ({ signature, ...rest }) => rest;
export const signingBytes = (m) => Buffer.from(canon(unsigned(m)));
const pubKey = (b64) => createPublicKey({ key: Buffer.concat([ED25519_SPKI, Buffer.from(b64, 'base64')]), format: 'der', type: 'spki' });

/** Luật ngoài khuôn của manifest (không gồm chữ ký). Trả [{ rule, message }]. */
export function checkManifest(m) {
  const se = validate(SCHEMA, SCHEMA.$defs.manifest, m);
  if (se.length) return se.map((x) => ({ rule: 'schema', message: x }));
  const out = [];
  const bad = (rule, message) => out.push({ rule, message });
  const paths = m.files.map((f) => f.path);
  for (const p of paths) if (!SAFE_PATH.test(p)) bad('R-LM-2', `đường tệp không an toàn / ngoài library/: ${p}`);
  if (paths.some((p, i) => i && paths[i - 1] >= p)) bad('R-LM-2', 'files phải xếp tăng dần, không trùng');
  if (m.scope_hash !== scopeHashOf(m.files)) bad('R-LM-3', `scope_hash phải là ${scopeHashOf(m.files)}`);
  if ((m.snapshot === 'release') !== (m.release !== null)) bad('R-LM-4', 'snapshot release ⇔ có release; merged ⇒ release null');
  out.push(...unsafeText(unsigned(m), 'R-LM-6'));
  return out;
}

/** Kiểm chữ ký bằng khoá tin cậy đưa từ ngoài. Trả trạng thái: VERIFIED | UNSIGNED | UNTRUSTED_KEY | REVOKED_KEY | WRONG_PUBLISHER | BAD_SIGNATURE. */
export function signatureState(m, trusted) {
  if (!m.signature) return 'UNSIGNED';
  const k = trusted?.keys?.find((x) => x.key_id === m.signature.key_id);
  if (!k) return 'UNTRUSTED_KEY';
  if (k.status !== 'active') return 'REVOKED_KEY';
  if (k.publisher_repo_slug !== m.publisher.repo_slug) return 'WRONG_PUBLISHER';
  try { return edVerify(null, signingBytes(m), pubKey(k.public_key), Buffer.from(m.signature.value, 'base64')) ? 'VERIFIED' : 'BAD_SIGNATURE'; } catch { return 'BAD_SIGNATURE'; }
}

/** So tệp trên đĩa với manifest (R-LM-5). */
export function checkFiles(m, dir) {
  const out = [];
  for (const f of m.files) {
    const p = join(dir, f.path);
    if (!existsSync(p)) { out.push({ rule: 'R-LM-5', message: `${f.path}: không có` }); continue; }
    const b = readFileSync(p);
    if (b.length !== f.size) out.push({ rule: 'R-LM-5', message: `${f.path}: cỡ ${b.length} ≠ ${f.size}` });
    else if (sha256(b) !== f.sha256) out.push({ rule: 'R-LM-5', message: `${f.path}: sha256 lệch` });
  }
  return out;
}

export function buildManifest({ dir, repoSlug, repoId, sourceSha, snapshot, release = null, generation, files, evidence = [], publisherSha, publisherSlug = LIB_DEFAULT_PUBLISHER, generatedAt = new Date().toISOString().replace(/\.\d+Z$/, 'Z'), templates = ['bizcity_library_index@1', 'bizcity_symbol_changes@1', 'bizcity_symbol_inventory@1'] }) {
  const list = [...new Set(files)].sort().map((path) => { const b = readFileSync(join(dir, path)); return { path, size: b.length, sha256: sha256(b) }; });
  return {
    schema_version: 'bizcity_library_manifest@1',
    template_versions: templates,
    repo_id: repoId, repo_slug: repoSlug, snapshot, release, source_sha: sourceSha,
    publisher: { repo_slug: publisherSlug, sha: publisherSha, tool: TOOL, tool_version: TOOL_VERSION }, // [2026-12-25 08:05 PM Johnny Chu - Chu Hoàng Anh] OPEN-BA-CUTOVER C1
    generation, scope_hash: scopeHashOf(list), files: list,
    evidence_refs: evidence.map((s) => { const i = s.indexOf(':'); return { type: s.slice(0, i), value: s.slice(i + 1) }; }),
    generated_at: generatedAt,
  };
}

export function signManifest(m, privateKey, keyId) {
  const value = edSign(null, signingBytes(m), privateKey).toString('base64');
  return { ...m, signature: { alg: 'ed25519', key_id: keyId, value } };
}

// ── C02: bên phát (chuẩn hoá) + replay ─────────────────────────────────────────────────────────
// [2026-12-11 01:20 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — bộ chuẩn hoá tham chiếu (plugin PHP port lại, chạy cùng vector): GitHub PR / review ⇒ pr.*,
//   biên nhận thay đổi symbol ⇒ asset.* + release.published, cạnh dùng lại tĩnh ⇒ asset.reused; replay sổ ⇒ projection tất định có băm (không phụ thuộc thứ tự nhận).
export const REPOS_FILE = join(ROOT, 'library/repos.json');
export function loadRepos(p = REPOS_FILE) {
  const r = JSON.parse(readFileSync(p, 'utf8'));
  const e = validate(SCHEMA, SCHEMA.$defs.repos, r);
  if (e.length) throw new Error(`${relative(ROOT, p)}: ${e[0]}`);
  return r;
}
const keyHash = (s) => sha256(s).slice(0, 16);
const hashOf = (facts) => `sha256:${sha256(canon(facts))}`;
const SHA_RE = /^[0-9a-f]{40}$/;
const utc = (t) => { const d = new Date(t); return Number.isNaN(d.getTime()) ? null : d.toISOString().replace(/\.\d{3}Z$/, 'Z'); };
const finish = (e) => ({ ...e, event_id: eventIdOf(e) });

/** Tiêu đề PR ⇒ chữ thuần an toàn hoặc undefined (bỏ, không sửa hộ). Tiêu đề là dữ liệu không tin cậy (· 32 §2.2, §6). */
export function safeTitle(t) {
  if (typeof t !== 'string') return undefined;
  const s = t.replace(/\s+/g, ' ').trim();
  if (!s || s.length > 280) return undefined;
  if (UNSAFE.some(([re]) => re.test(s)) || /[<>]|[a-z][a-z0-9+.-]*:\/\/|\bjavascript:|\bdata:/i.test(s)) return undefined;
  return s;
}

/**
 * GitHub (webhook hoặc REST) ⇒ một sự kiện pr.*. Trả { event } | { ignored } | { rejected } (R-LA-12).
 * Chỉ đọc trường có kiểu (số, SHA, giờ, mã người); không đọc body / comment / URL. payload_hash băm **sự thật** của khoá (không băm body thô),
 * nên giao lại (redelivery) hay REST đọc lại cùng sự thật ⇒ trùng, không xung đột.
 */
export function fromGithub(payload, { event, via = 'webhook', repos, receivedAt }) {
  const rej = (m) => ({ rejected: `R-LA-12: ${m}` });
  if (!payload || typeof payload !== 'object') return rej('payload không phải object');
  const pr = via === 'api' ? payload : payload.pull_request;
  const repo = via === 'api' ? payload.base?.repo : payload.repository;
  if (via === 'webhook' && !['pull_request', 'pull_request_review'].includes(event)) return rej(`loại sự kiện ${event ?? '(thiếu header)'} không nhận`);
  if (!pr || !Number.isInteger(pr.number) || pr.number < 1) return rej('thiếu pull_request.number');
  const entry = Object.values(repos.repos).find((r) => r.repo_id === repo?.id);
  // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — GitHub trả full_name mới (open-backend) sau khi đổi tên; repo_id không đổi ⇒ so theo khoá chuẩn
  if (!entry || entry.repo_slug !== canonicalSlug(repo?.full_name)) return rej(`repo ${Number.isInteger(repo?.id) ? repo.id : '?'} ngoài library/repos.json`);
  if (pr.base?.ref !== entry.default_branch) return rej('PR không vào nhánh mặc định');
  const n = pr.number; const slug = entry.repo_slug;
  const gh = (u) => (Number.isInteger(u?.id) && u.id > 0 ? `gh:${u.id}` : null);
  const actors = (...xs) => xs.filter(([id]) => id).map(([id, role]) => ({ id, role }));
  const head = SHA_RE.test(pr.head?.sha ?? '') ? pr.head.sha : null;
  let t; let key; let at; let facts; let sha = head; let who = []; let prov = 'observed'; let state = 'pending'; let ref = { type: 'pr', value: `${slug}#${n}` };
  const action = via === 'api' ? (pr.merged ? 'merged' : pr.state === 'closed' ? 'closed' : 'opened') : payload.action;
  if (event === 'pull_request_review' && via === 'webhook') {
    if (action !== 'submitted') return { ignored: `review ${action}` };
    const rv = payload.review;
    if (!Number.isInteger(rv?.id)) return rej('thiếu review.id');
    t = 'pr.reviewed'; key = `pr/${n}/review/${rv.id}`; at = rv.submitted_at; state = 'not_applicable';
    sha = SHA_RE.test(rv.commit_id ?? '') ? rv.commit_id : head;
    who = actors([gh(rv.user), 'reviewer']); ref = { type: 'review', value: `${slug}#${n}/${rv.id}` };
    facts = { n, review: rv.id, state: String(rv.state ?? ''), at: utc(at), reviewer: gh(rv.user) };
  } else if (action === 'opened') { t = 'pr.opened'; key = `pr/${n}/opened`; at = pr.created_at; who = actors([gh(pr.user), 'opener']); facts = { n, at: utc(at), opener: gh(pr.user) }; }
  else if (action === 'reopened') { t = 'pr.opened'; key = `pr/${n}/reopened/${utc(pr.updated_at)}`; at = pr.updated_at; who = actors([gh(pr.user), 'opener']); facts = { n, at: utc(at), reopened: true }; }
  else if (action === 'synchronize') { if (!head) return rej('thiếu head.sha'); t = 'pr.updated'; key = `pr/${n}/updated/${head}`; at = pr.updated_at; facts = { n, head }; }
  else if (action === 'edited') { t = 'pr.updated'; key = `pr/${n}/edited/${utc(pr.updated_at)}`; at = pr.updated_at; facts = { n, at: utc(at) }; }
  else if (action === 'merged' || (action === 'closed' && pr.merged === true)) {
    if (!SHA_RE.test(pr.merge_commit_sha ?? '')) return rej('PR merged mà thiếu merge_commit_sha');
    t = 'pr.merged'; key = via === 'api' ? `pr/${n}/merged/api` : `pr/${n}/merged`; at = pr.merged_at; sha = pr.merge_commit_sha;
    who = actors([gh(pr.user), 'author'], [gh(pr.merged_by), 'merger']);
    facts = { n, merge: sha, at: utc(at), author: gh(pr.user), merger: gh(pr.merged_by) };
    if (via === 'api') { prov = 'verified'; state = 'verified'; }
  } else if (action === 'closed') { t = 'pr.closed_unmerged'; key = `pr/${n}/closed/${utc(pr.closed_at)}`; at = pr.closed_at; state = 'not_applicable'; facts = { n, at: utc(at) }; }
  else return { ignored: `pull_request ${action}` };
  if (!utc(at)) return rej(`thiếu / sai giờ của ${t}`);
  const e = {
    schema_version: 'bizcity_library_activity@1', source: 'github', upstream_key: key, repo_id: entry.repo_id, repo_slug: slug, event_type: t,
    occurred_at: utc(at), received_at: utc(receivedAt ?? Date.now()), asset_ids: [], source_sha: sha, ...(sha ? {} : { source_sha_reason: 'GitHub không gửi SHA cho sự kiện này' }),
    pr_number: n, release: null, source_ref: ref, public_actor_ids: who, provenance: prov, verification_state: state, visibility: 'public',
    ...(['pr.opened', 'pr.updated', 'pr.merged'].includes(t) && safeTitle(pr.title) ? { summary: safeTitle(pr.title) } : {}),
    payload_hash: hashOf(facts),
  };
  const out = finish(e);
  const errs = checkActivity(out);
  return errs.length ? rej(`sự kiện chuẩn hoá sai: ${errs[0].rule} ${errs[0].message}`) : { event: out };
}

const CHANGE_TYPE = { added: 'asset.created', removed: 'asset.removed', moved: 'asset.changed', signature: 'asset.changed', doc: 'asset.changed', visibility: 'asset.changed', role: 'asset.changed', unresolved: 'asset.changed' };
const CHANGE_LABEL = { added: 'Thêm API công khai', removed: 'Bỏ API công khai', moved: 'Dời tệp khai báo', signature: 'Đổi chữ ký', doc: 'Đổi mô tả', visibility: 'Đổi phạm vi công khai', role: 'Đổi vai trò', unresolved: 'Có thể đã đổi tên (chưa chắc)' };
export const spanOf = (c) => `${c.from.release ?? c.from.head_sha.slice(0, 12)}..${c.to.release ?? c.to.head_sha.slice(0, 12)}`;

/** Biên nhận bizcity_symbol_changes@1 ⇒ sự kiện asset.* (+ release.published nếu `to` là bản phát hành). Nguồn platform, observed — máy trích, không ai khai. */
export function fromChanges(c, entry, { occurredAt } = {}) {
  const sha = SHA_RE.test(c.to.head_sha) ? c.to.head_sha : null;
  const occ = utc(occurredAt ?? c.generated_at);
  const base = { schema_version: 'bizcity_library_activity@1', source: 'platform', repo_id: entry.repo_id, repo_slug: entry.repo_slug, occurred_at: occ, received_at: c.generated_at,
    source_sha: sha, ...(sha ? {} : { source_sha_reason: 'biên nhận không có SHA đích' }), release: c.to.release ?? null, public_actor_ids: [], provenance: 'observed', verification_state: 'not_applicable', visibility: 'public' };
  const out = c.changes.map((x) => {
    const prs = x.evidence?.prs ?? [];
    return finish({ ...base, upstream_key: `changes/${spanOf(c)}/${x.type}/${keyHash(x.id)}`, event_type: CHANGE_TYPE[x.type],
      asset_ids: x.type === 'unresolved' && x.candidate ? [x.id, x.candidate] : [x.id], pr_number: prs.length === 1 ? prs[0] : null,
      source_ref: prs.length === 1 ? { type: 'pr', value: `${entry.repo_slug}#${prs[0]}` } : sha ? { type: 'commit', value: sha } : { type: 'release', value: c.to.release ?? 'unknown' },
      summary: `${CHANGE_LABEL[x.type]}${prs.length > 1 ? ` (${prs.length} PR)` : ''}`, payload_hash: hashOf(x) });
  });
  if (c.to.release && sha) out.push(finish({ ...base, upstream_key: `release/${c.to.release}`, event_type: 'release.published', asset_ids: [], pr_number: null,
    source_ref: { type: 'release', value: c.to.release }, summary: `Phát hành ${c.to.release}`, payload_hash: hashOf({ release: c.to.release, sha }) }));
  return out;
}

/** Hai bản cạnh dùng lại (bizcity_library_uses@1) của MỘT repo dùng ⇒ asset.reused cho cạnh mới. Cạnh đã phân giải ⇒ verified (AST tại SHA); chưa phân giải ⇒ observed. Cạnh bỏ: chỉ đếm (chưa có loại sự kiện). */
export function fromUses(prev, next, entry) {
  const old = new Set((prev?.edges ?? []).map((x) => x.asset_id));
  const fresh = next.edges.filter((x) => !old.has(x.asset_id) && !x.asset_id.endsWith('#*'));
  const removed = (prev?.edges ?? []).filter((x) => !next.edges.some((y) => y.asset_id === x.asset_id)).length;
  const events = fresh.map((x) => finish({
    schema_version: 'bizcity_library_activity@1', source: 'platform', upstream_key: `uses/${next.consumer}/${next.head_sha.slice(0, 12)}/${keyHash(x.asset_id)}`,
    repo_id: entry.repo_id, repo_slug: entry.repo_slug, event_type: 'asset.reused', occurred_at: next.generated_at, received_at: next.generated_at,
    asset_ids: [x.asset_id], source_sha: next.head_sha, pr_number: null, release: x.release ?? null, source_ref: { type: 'commit', value: next.head_sha },
    public_actor_ids: [], provenance: x.resolved === true ? 'verified' : 'observed', verification_state: x.resolved === true ? 'verified' : 'unverified', visibility: 'public',
    summary: `${entry.repo_slug.split('/')[1]} import ${x.imports} chỗ${x.type_only ? ' (chỉ kiểu)' : ''}${x.resolved === true ? '' : ' — chưa phân giải được phiên bản'}`,
    payload_hash: hashOf({ consumer: next.consumer, sha: next.head_sha, asset: x.asset_id, release: x.release ?? null }),
  }));
  return { events, removed };
}

/**
 * Replay sổ ⇒ projection tất định (R-LA-13): khử trùng theo khoá, MỌI sự kiện của khoá xung đột vào quarantine (không chọn theo thứ tự đến),
 * sự kiện bị `supersedes` bỏ khỏi tác dụng, gấp theo (occurred_at, event_id). Bản phát hành mới nhất theo semver — sự kiện cũ đến sau không làm lùi.
 * `hash` chỉ băm `state` (số bản trùng không đổi băm).
 */
export function project(events, vc = verCmp) {
  const counts = { events: events.length, invalid: 0, duplicates: 0, conflicts: 0, retracted: 0, applied: 0 };
  const byKey = new Map();
  for (const e of events) {
    if (checkActivity(e).length) { counts.invalid++; continue; }
    const k = dedupeKey(e); const g = byKey.get(k) ?? { hashes: new Set(), list: [] };
    if (g.list.some((x) => x.payload_hash === e.payload_hash)) counts.duplicates++;
    else g.list.push(e);
    g.hashes.add(e.payload_hash); byKey.set(k, g);
  }
  const ok = [];
  for (const g of byKey.values()) { if (g.hashes.size > 1) counts.conflicts += g.list.length; else ok.push(g.list[0]); }
  const gone = new Set(ok.filter((e) => e.supersedes).map((e) => e.supersedes));
  const live = ok.filter((e) => !gone.has(e.event_id)).sort((a, b) => cmpStr(a.occurred_at, b.occurred_at) || cmpStr(a.event_id, b.event_id));
  counts.retracted = ok.length - live.length;
  const state = { repos: {}, reuse: {} };
  const R = (e) => (state.repos[e.repo_slug] ??= { prs: {}, releases: [], latest_release: null, assets: {}, discussions: 0, last_sync: null });
  for (const e of live) {
    counts.applied++;
    const r = R(e);
    const t = e.event_type;
    if (t.startsWith('pr.')) {
      const p = (r.prs[e.pr_number] ??= { state: 'proposed', reviews: 0, merge_sha: null, verified: false });
      if (t === 'pr.opened' && p.state !== 'merged') p.state = 'proposed';
      if (t === 'pr.reviewed') p.reviews++;
      if (t === 'pr.closed_unmerged' && p.state !== 'merged') p.state = 'closed_unmerged';
      if (t === 'pr.merged') { p.state = 'merged'; p.merge_sha = e.source_sha; p.verified ||= e.verification_state === 'verified'; }
    } else if (t === 'release.published') {
      if (!r.releases.includes(e.release)) r.releases = [...r.releases, e.release].sort(vc);
      r.latest_release = r.releases.at(-1);
    } else if (t === 'asset.reused') {
      for (const id of e.asset_ids) { const s = (state.reuse[id] ??= { consumers: [], verified: false }); if (!s.consumers.includes(e.repo_slug)) s.consumers = [...s.consumers, e.repo_slug].sort(); s.verified ||= e.verification_state === 'verified'; }
    } else if (t.startsWith('asset.')) {
      for (const id of e.asset_ids) {
        const a = (r.assets[id] ??= { status: 'active', changes: 0, fixed: 0, optimized: 0, verified: null, last_sha: null });
        if (t === 'asset.created') a.status = 'active';
        if (t === 'asset.removed') a.status = 'removed';
        if (t === 'asset.deprecated') a.status = 'deprecated';
        if (t === 'asset.changed') a.changes++;
        if (t === 'asset.fixed') a.fixed++;
        if (t === 'asset.optimized') a.optimized++;
        if (t === 'asset.verified') a.verified = true;
        if (t === 'asset.verification_failed') a.verified = false;
        if (e.source_sha) a.last_sha = e.source_sha;
      }
    } else if (t.startsWith('discussion.')) r.discussions += t === 'discussion.created' ? 1 : t === 'discussion.removed' ? -1 : 0;
    else if (t.startsWith('sync.')) r.last_sync = t;
  }
  return { schema: 'bizcity_library_projection@1', counts, state, hash: `sha256:${sha256(canon(state))}` };
}
const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// ── self-test ──────────────────────────────────────────────────────────────────────────────────
function mergePatch(base, patch) {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) return patch;
  const out = base && typeof base === 'object' && !Array.isArray(base) ? { ...base } : {};
  for (const [k, v] of Object.entries(patch)) if (v === null) delete out[k]; else out[k] = mergePatch(out[k], v);
  return out;
}
/** Ca vector: base + patch; `null` trong patch = xoá khoá; muốn giá trị null thật dùng chuỗi "@null". event_id / scope_hash tự tính lại sau vá (tắt bằng `fixId: false` / `fixScope: false` để thử đúng luật đó). */
function materialize(c) {
  const fill = (v) => (v === '@null' ? null : Array.isArray(v) ? v.map(fill) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)])) : v);
  const one = (p) => { let v = fill(mergePatch(structuredClone(VECTORS.bases[c.base]), p ?? {})); if (c.fixId !== false && v?.schema_version === 'bizcity_library_activity@1') v.event_id = eventIdOf(v); if (c.fixScope !== false && Array.isArray(v?.files)) v.scope_hash = scopeHashOf(v.files); if (c.signWith === 'vector') v = { ...v, signature: { alg: 'ed25519', key_id: VECTORS.trusted_keys.keys[0].key_id, value: c.signature } }; return v; };
  return c.batch ? c.batch.map(one) : one(c.patch);
}

export function runVectors(fns = { checkActivity, checkBatch, checkManifest, signatureState }) {
  const bad = [];
  for (const c of VECTORS.cases) {
    let got;
    if (c.raw !== undefined) {
      try { got = checkBatch(parseEvents(Buffer.from(c.raw, c.encoding ?? 'utf8'))).errors.map((x) => x.rule); } catch (e) { got = [e.message.split(':')[0]]; }
    } else {
      const v = materialize(c);
      if (c.kind === 'batch') { const r = fns.checkBatch(v); got = [...r.errors.map((x) => x.rule), ...r.conflicts.map((x) => x.rule)]; if (c.expect_unique !== undefined && r.unique !== c.expect_unique) bad.push(`${c.name}: unique ${r.unique} ≠ ${c.expect_unique}`); }
      else if (c.kind === 'manifest') { got = fns.checkManifest(v).map((x) => x.rule); if (c.expect_signature) { const s = fns.signatureState(v, mergePatch(VECTORS.trusted_keys, c.keys_patch ?? {})); if (s !== c.expect_signature) bad.push(`${c.name}: chữ ký ${s} ≠ ${c.expect_signature}`); } }
      else got = fns.checkActivity(v).map((x) => x.rule);
    }
    const want = c.expect ?? [];
    const ok = want.length ? want.every((r) => got.includes(r)) : !got.length;
    if (!ok) bad.push(`${c.name}: cần [${want.join(', ') || 'ĐẠT'}], được [${[...new Set(got)].join(', ') || 'ĐẠT'}]`);
  }
  return bad;
}

const dropRule = (rule) => {
  const strip = (f) => (...a) => { const r = f(...a); return Array.isArray(r) ? r.filter((x) => x.rule !== rule) : r; };
  return {
    checkActivity: strip(checkActivity),
    checkManifest: strip(checkManifest),
    checkBatch: (l) => { const r = checkBatch(l); return { ...r, errors: r.errors.filter((x) => x.rule !== rule), conflicts: r.conflicts.filter((x) => x.rule !== rule) }; },
    signatureState: rule === 'SIG' ? (m) => (m.signature ? 'VERIFIED' : 'UNSIGNED') : signatureState,
  };
};
const RULES = ['schema', 'R-LA-2', 'R-LA-3', 'R-LA-4', 'R-LA-5', 'R-LA-6', 'R-LA-7', 'R-LA-8', 'R-LA-9', 'R-LA-10', 'R-LM-2', 'R-LM-3', 'R-LM-4', 'R-LM-6', 'SIG'];

// [2026-12-25 08:06 PM Johnny Chu - Chu Hoàng Anh] OPEN-BA-CUTOVER C1 — SC-LA-7: bên công bố khác Platform (ADR-0008). Ký đúng key_id của bên đó ⇒ VERIFIED; ký nhầm key_id bên kia ⇒ WRONG_PUBLISHER;
//   manifest của bên này không qua check-library của bên kia; thế hệ = max(cũ, các bên) + 1; mỗi bên công bố có đúng một mục khoá tin cậy, chung khoá công khai (Q-OBA-1).
function selfTestPublishers() {
  const bad = [];
  const OBA = libPublisher('hoanganh8389/open-ba'); const PLAT = libPublisher();
  try { libPublisher('ai-do/khong-co'); bad.push('bên công bố lạ mà libPublisher không từ chối'); } catch { /* đúng */ }
  for (const p of [OBA, PLAT]) {
    const ks = LIB_TRUSTED.keys.filter((k) => k.publisher_repo_slug === p.repoSlug);
    if (ks.length !== 1 || ks[0].key_id !== p.keyId || ks[0].status !== 'active') bad.push(`${p.repoSlug}: cần đúng một khoá tin cậy active ${p.keyId}`);
  }
  if (new Set(LIB_TRUSTED.keys.map((k) => k.public_key)).size !== 1) bad.push('Q-OBA-1: các bên phải chung một khoá công khai');
  if (validate(SCHEMA, SCHEMA.$defs.trustedKeys, LIB_TRUSTED).length) bad.push('LIB_TRUSTED sai khuôn');
  if (nextGeneration(null) !== 1 || nextGeneration({ generation: 42 }) !== 43 || nextGeneration({ generation: 3 }, [{ generation: 42 }, null]) !== 43 || nextGeneration(null, [{ generation: 42 }]) !== 43) bad.push('nextGeneration sai');
  const tmp = mkdtempSync(join(tmpdir(), 'lib-pub-'));
  try {
    mkdirSync(join(tmp, 'library/_silk'), { recursive: true });
    writeFileSync(join(tmp, 'library/_silk/demo.json'), '{"items":[]}\n');
    const build = (pub, publisherSlug = pub.repoSlug) => buildManifest({ dir: tmp, repoSlug: pub.repoSlug, repoId: pub.repoId, sourceSha: '0'.repeat(40), snapshot: 'merged', generation: 43, files: libFiles(tmp), publisherSha: '1'.repeat(40), publisherSlug, generatedAt: '2026-12-25T00:00:00Z', templates: LIB_TEMPLATES });
    const m = build(OBA);
    if (m.publisher.repo_slug !== OBA.repoSlug) bad.push('buildManifest bỏ qua publisherSlug');
    if (checkManifest(m).length) bad.push(`manifest open-ba sai khuôn: ${checkManifest(m)[0].message}`);
    const { privateKey, publicKey } = generateKeyPairSync('ed25519');
    const raw = publicKey.export({ format: 'der', type: 'spki' }).subarray(ED25519_SPKI.length).toString('base64');
    const keys = { ...LIB_TRUSTED, keys: LIB_TRUSTED.keys.map((k) => ({ ...k, public_key: raw })) };
    if (signatureState(signManifest(m, privateKey, OBA.keyId), keys) !== 'VERIFIED') bad.push('open-ba ký key_id của mình mà không VERIFIED');
    if (signatureState(signManifest(m, privateKey, PLAT.keyId), keys) !== 'WRONG_PUBLISHER') bad.push('open-ba ký nhầm key_id Platform mà không WRONG_PUBLISHER');
    if (signatureState(signManifest(build(PLAT), privateKey, OBA.keyId), keys) !== 'WRONG_PUBLISHER') bad.push('Platform ký nhầm key_id open-ba mà không WRONG_PUBLISHER');
    writeFileSync(join(tmp, LIB_MANIFEST), `${JSON.stringify(m, null, 2)}\n`);
    if (checkLibManifest(tmp, OBA).errors.length) bad.push(`check-library open-ba báo lỗi: ${checkLibManifest(tmp, OBA).errors[0]}`);
    if (!checkLibManifest(tmp, PLAT).errors.some((e) => e.includes('phải là merged'))) bad.push('manifest open-ba lọt qua check-library của Platform');
    writeFileSync(join(tmp, LIB_MANIFEST), `${JSON.stringify(build(OBA, PLAT.repoSlug), null, 2)}\n`);
    if (!checkLibManifest(tmp, OBA).errors.some((e) => e.includes('phải là merged'))) bad.push('manifest repo open-ba nhưng publisher Platform lọt qua check-library open-ba');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  return bad;
}

function selfTestRoundTrip() {
  const bad = [];
  const tmp = mkdtempSync(join(tmpdir(), 'lib-act-'));
  try {
    mkdirSync(join(tmp, 'library/demo'), { recursive: true });
    writeFileSync(join(tmp, 'library/demo/1.0.0.json'), '{"a":1}\n');
    writeFileSync(join(tmp, 'library/index.json'), '{"b":2}\n');
    const m = buildManifest({ dir: tmp, repoSlug: 'demo/demo', repoId: 1, sourceSha: '0'.repeat(40), snapshot: 'release', release: '1.0.0', generation: 1, files: ['library/index.json', 'library/demo/1.0.0.json'], publisherSha: '1'.repeat(40), generatedAt: '2026-12-11T00:00:00Z' });
    const errs = checkManifest(m);
    if (errs.length) bad.push(`manifest dựng ra sai: ${errs.map((x) => x.message).join('; ')}`);
    if (checkFiles(m, tmp).length) bad.push('tệp khớp mà R-LM-5 báo lệch');
    const { privateKey, publicKey } = generateKeyPairSync('ed25519');
    const raw = publicKey.export({ format: 'der', type: 'spki' }).subarray(ED25519_SPKI.length).toString('base64');
    const keys = { schema_version: 'bizcity_library_trusted_keys@1', keys: [{ key_id: 'self-test', alg: 'ed25519', public_key: raw, status: 'active', publisher_repo_slug: m.publisher.repo_slug }] };
    if (validate(SCHEMA, SCHEMA.$defs.trustedKeys, keys).length) bad.push('khoá tin cậy sinh ra sai khuôn');
    const s = signManifest(m, privateKey, 'self-test');
    if (checkManifest(s).length) bad.push('manifest đã ký sai khuôn');
    if (signatureState(s, keys) !== 'VERIFIED') bad.push('ký rồi kiểm không ra VERIFIED');
    if (signatureState(m, keys) !== 'UNSIGNED') bad.push('không chữ ký mà không ra UNSIGNED');
    if (signatureState({ ...s, generation: 2 }, keys) !== 'BAD_SIGNATURE') bad.push('sửa manifest sau khi ký mà chữ ký vẫn qua');
    writeFileSync(join(tmp, 'library/index.json'), '{"b":3}\n');
    if (!checkFiles(m, tmp).some((x) => x.rule === 'R-LM-5')) bad.push('tệp bị sửa mà R-LM-5 không bắt');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  return bad;
}

// [2026-12-11 01:20 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — SC-LA-3: vector GitHub + fixture xuất bản ĐÃ KÝ (khoá riêng đã huỷ, chỉ giữ khoá công khai) + replay đổi thứ tự / giao trùng / xung đột / sự kiện cũ đến muộn.
const GH = JSON.parse(readFileSync(join(DIR, 'vectors/github.vectors.json'), 'utf8'));
const FIXP = join(ROOT, 'tools/fixtures/library-activity/publish');
const fillNull = (v) => (v === '@null' ? null : Array.isArray(v) ? v.map(fillNull) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fillNull(x)])) : v);
function selfTestC02() {
  const bad = [];
  for (const c of GH.cases) {
    const payload = fillNull(mergePatch(structuredClone(GH.bases[c.base]), c.patch ?? {}));
    const r = fromGithub(payload, { event: c.event, via: c.via ?? 'webhook', repos: GH.repos, receivedAt: GH.received_at });
    const x = c.expect;
    if (x.rejected) { if (!r.rejected?.startsWith('R-LA-12')) bad.push(`${c.name}: cần từ chối, được ${JSON.stringify(r).slice(0, 120)}`); continue; }
    if (x.ignored) { if (!r.ignored) bad.push(`${c.name}: cần bỏ qua`); continue; }
    const e = r.event; if (!e) { bad.push(`${c.name}: không ra sự kiện (${r.rejected ?? r.ignored})`); continue; }
    const errs = checkActivity(e); if (errs.length) bad.push(`${c.name}: sự kiện sai ${errs[0].rule}`);
    if (x.type && e.event_type !== x.type) bad.push(`${c.name}: loại ${e.event_type}`);
    if (x.key && e.upstream_key !== x.key) bad.push(`${c.name}: khoá ${e.upstream_key}`);
    if (x.provenance && e.provenance !== x.provenance) bad.push(`${c.name}: provenance ${e.provenance}`);
    if (x.state && e.verification_state !== x.state) bad.push(`${c.name}: state ${e.verification_state}`);
    if (x.sha && e.source_sha !== x.sha) bad.push(`${c.name}: sha ${e.source_sha}`);
    if (x.summary !== undefined && ('summary' in e) !== x.summary) bad.push(`${c.name}: summary ${'summary' in e}`);
    if (x.actors && canon(e.public_actor_ids.map((a) => `${a.id}:${a.role}`)) !== canon(x.actors)) bad.push(`${c.name}: người ${JSON.stringify(e.public_actor_ids)}`);
    if (JSON.stringify(e).includes('evil.example') || JSON.stringify(e).includes('LGTM') || JSON.stringify(e).includes('alice')) bad.push(`${c.name}: rò body / URL / handle vào sự kiện`);
  }
  // giao lại cùng sự thật (tiêu đề đổi) ⇒ cùng event_id, cùng băm ⇒ trùng, không xung đột
  const p1 = GH.bases.pr; const p2 = mergePatch(structuredClone(p1), { pull_request: { title: 'Tiêu đề khác' } });
  const a = fromGithub(p1, { event: 'pull_request', repos: GH.repos, receivedAt: GH.received_at }).event;
  const b = fromGithub(p2, { event: 'pull_request', repos: GH.repos, receivedAt: '2026-12-11T06:00:00Z' }).event;
  const bt = checkBatch([a, b]);
  if (a.event_id !== b.event_id || bt.unique !== 1 || bt.duplicates !== 1 || bt.conflicts.length) bad.push('giao lại cùng sự thật phải là một sự kiện');
  // fixture xuất bản đã ký + replay
  const keys = JSON.parse(readFileSync(join(FIXP, 'keys.json'), 'utf8'));
  const m = JSON.parse(readFileSync(join(FIXP, 'manifest.json'), 'utf8'));
  const exp = JSON.parse(readFileSync(join(FIXP, 'expected.json'), 'utf8'));
  for (const x of [...checkManifest(m), ...checkFiles(m, FIXP)]) bad.push(`fixture manifest: ${x.rule} ${x.message}`);
  if (signatureState(m, keys) !== 'VERIFIED') bad.push(`fixture manifest: chữ ký ${signatureState(m, keys)}`);
  const evs = m.files.filter((f) => f.path.endsWith('.jsonl')).flatMap((f) => parseEvents(readFileSync(join(FIXP, f.path))));
  const runs = { 'thứ tự ghi': evs, 'đảo ngược': [...evs].reverse(), 'giao trùng': [...evs, ...evs.slice(0, 4)], 'xen kẽ': evs.filter((_, i) => i % 2).concat(evs.filter((_, i) => !(i % 2))) };
  for (const [n, list] of Object.entries(runs)) { const pr = project(list); if (pr.hash !== exp.projection_hash) bad.push(`replay ${n}: băm ${pr.hash} ≠ ${exp.projection_hash}`); }
  const pr = project(evs); const st = pr.state.repos[exp.repo_slug];
  if (st?.latest_release !== exp.latest_release) bad.push(`bản mới nhất ${st?.latest_release} ≠ ${exp.latest_release} (sự kiện cũ đến muộn không được làm lùi)`);
  if (st?.prs?.[exp.pr]?.state !== 'merged' || st?.prs?.[exp.pr]?.verified !== true) bad.push('PR phải merged + verified (REST)');
  if (pr.counts.retracted !== exp.retracted) bad.push(`số bị rút lại ${pr.counts.retracted} ≠ ${exp.retracted}`);
  for (const [id, want] of Object.entries(exp.assets)) if (st?.assets?.[id]?.status !== want) bad.push(`tài sản ${id}: ${st?.assets?.[id]?.status} ≠ ${want}`);
  const evil = { ...evs[0], payload_hash: `sha256:${'f'.repeat(64)}` };
  const pc = project([...evs, evil]);
  if (pc.counts.conflicts !== 2) bad.push(`xung đột phải quarantine cả hai bản (được ${pc.counts.conflicts})`);
  const tmp = mkdtempSync(join(tmpdir(), 'lib-pub-'));
  try {
    for (const f of m.files) { mkdirSync(dirname(join(tmp, f.path)), { recursive: true }); writeFileSync(join(tmp, f.path), readFileSync(join(FIXP, f.path))); }
    writeFileSync(join(tmp, m.files[0].path), `${readFileSync(join(tmp, m.files[0].path), 'utf8')} `);
    if (!checkFiles(m, tmp).length) bad.push('artifact bị sửa mà không bị bắt (R-LM-5)');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  return bad;
}

// ── CLI ────────────────────────────────────────────────────────────────────────────────────────
function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2);
    if (['self-test', 'allow-unsigned', 'append', 'json', 'write'].includes(k)) { o[k] = true; continue; }
    const vals = [];
    while (i + 1 < argv.length && !argv[i + 1].startsWith('--')) vals.push(argv[++i]);
    o[k] = ['files', 'evidence', 'after'].includes(k) ? vals : vals[0];
  }
  return o;
}
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

// [2026-12-11 05:26 PM Johnny Chu - Chu Hoàng Anh] LCL-C03 — manifest của library/ (bên đọc ghim tệp theo source_sha: bất biến, không lệch CDN). Commit nền phải đã chứa mọi tệp (cây library/ sạch khi dựng).
export const LIB_MANIFEST = 'library/manifest.json';
// [2026-12-25 08:05 PM Johnny Chu - Chu Hoàng Anh] OPEN-BA-CUTOVER C1 — ADR-0008 (duyệt 2026-12-25): bên công bố library/ là tham số (--publisher, --root), mặc định bizcity-platform tới C5.
//   Q-OBA-1 (chủ chọn 2026-12-25): open-ba ký bằng CÙNG khoá riêng, key_id riêng gắn publisher_repo_slug open-ba. Mục khoá cũ giữ nguyên
//   ⇒ không site nào báo WRONG_PUBLISHER khi chuyển; đổi lại lộ khoá riêng là mất cả hai bên cùng lúc (ADR-0008 §Hệ quả).
export const LIB_DEFAULT_PUBLISHER = 'hoanganh8389/bizcity-platform';
export const LIB_PUBLISHERS = {
  'hoanganh8389/bizcity-platform': { repoSlug: 'hoanganh8389/bizcity-platform', repoId: 1469851272, keyId: 'bizcity-library-2026' },
  'hoanganh8389/open-ba': { repoSlug: 'hoanganh8389/open-ba', repoId: 1506691737, keyId: 'open-ba-library-2026' },
};
export function libPublisher(slug = LIB_DEFAULT_PUBLISHER) {
  const p = LIB_PUBLISHERS[slug];
  if (!p) throw new Error(`bên công bố ${slug} không có trong LIB_PUBLISHERS (${Object.keys(LIB_PUBLISHERS).join(', ')})`);
  return p;
}
/** Thế hệ kế tiếp: lớn hơn thế hệ cũ của chính bên công bố VÀ mọi manifest bên kia đưa vào (ADR-0008 quyết định 5: một bộ đếm chung khi song song). */
export function nextGeneration(old, others = []) {
  return Math.max(old?.generation ?? 0, ...others.map((m) => m?.generation ?? 0)) + 1;
}
const LIB_PUBLISHER = libPublisher();
// [2026-12-11 09:42 PM Johnny Chu - Chu Hoàng Anh] Q-LCL-12 — khoá xuất bản thật (Q-LCL-12). Chỉ phần CÔNG KHAI ở đây; plugin nhúng cùng khoá (TOL_Config::BUILTIN_TRUSTED_KEYS).
const LIB_PUBLIC_KEY = 'rsDPfLDGWAUVc4Y6gbo3rP3yoMIfdZ3MVtkKEykhaIg=';
export const LIB_TRUSTED = { schema_version: 'bizcity_library_trusted_keys@1', keys: Object.values(LIB_PUBLISHERS).map((p) => ({ key_id: p.keyId, alg: 'ed25519', public_key: LIB_PUBLIC_KEY, status: 'active', publisher_repo_slug: p.repoSlug })) };
const libKeyPath = () => process.env.BIZCITY_LIBRARY_KEY || join(homedir(), '.bizcity-keys', 'library-signing-2026.pem');
/** Ký manifest library/ nếu máy có khoá riêng (ngoài repo). Trả manifest đã ký, hoặc null khi không có khoá. Ký xong phải kiểm ra VERIFIED bằng khoá công khai. */
function autoSignLib(m, pub = LIB_PUBLISHER) {
  const p = resolve(libKeyPath());
  if (!existsSync(p)) return null;
  if (!relative(ROOT, p).startsWith('..') && !isAbsolute(relative(ROOT, p))) throw new Error('khoá riêng nằm trong repo — từ chối');
  const s = signManifest(unsigned(m), createPrivateKey(readFileSync(p)), pub.keyId);
  const st = signatureState(s, LIB_TRUSTED);
  if (st !== 'VERIFIED') throw new Error(`ký xong nhưng kiểm bằng khoá công khai ra ${st} — khoá riêng không khớp ${pub.keyId}`);
  return s;
}
// [2026-12-11 06:37 PM Johnny Chu - Chu Hoàng Anh] LCL-C05 — thêm khuôn của library/_agent/ (góc nhìn agent, đồng nghĩa, đánh giá tra cứu, ứng viên)
const LIB_TEMPLATES = ['bizcity_library_activity@1', 'bizcity_library_agent@1', 'bizcity_library_candidates@1', 'bizcity_library_index@1', 'bizcity_library_repos@1', 'bizcity_library_search_eval@1', 'bizcity_library_synonyms@1', 'bizcity_library_uses@1', 'bizcity_symbol_changes@1', 'bizcity_symbol_inventory@1'];
export function libFiles(root = ROOT) {
  const out = [];
  const walk = (rel) => { for (const d of readdirSync(join(root, rel), { withFileTypes: true })) { const r = `${rel}/${d.name}`; if (d.isDirectory()) walk(r); else if (r !== LIB_MANIFEST) out.push(r); } };
  walk('library');
  return out.sort();
}
/** SC-LA-5: library/manifest.json đúng khuôn, phủ ĐÚNG tập tệp library/, cỡ + băm khớp đĩa và khớp blob ở source_sha (nếu clone có commit đó). */
export function checkLibManifest(root = ROOT, pub = LIB_PUBLISHER) {
  const p = join(root, LIB_MANIFEST);
  if (!existsSync(p)) return { errors: ['thiếu library/manifest.json — chạy: node tools/library-activity.mjs publish-library --write'], notes: [] };
  const m = JSON.parse(readFileSync(p, 'utf8')); const errors = []; const notes = [];
  for (const x of checkManifest(m)) errors.push(`${x.rule}: ${x.message}`);
  if (errors.length) return { errors, notes };
  if (m.repo_slug !== pub.repoSlug || m.repo_id !== pub.repoId || m.publisher?.repo_slug !== pub.repoSlug || m.snapshot !== 'merged') errors.push(`manifest phải là merged của ${pub.repoSlug}, do chính ${pub.repoSlug} công bố`);
  const want = libFiles(root); const got = m.files.map((f) => f.path);
  if (canon(want) !== canon(got)) errors.push(`tập tệp lệch (thêm: ${want.filter((x) => !got.includes(x)).join(', ') || '—'}; bớt: ${got.filter((x) => !want.includes(x)).join(', ') || '—'})`);
  for (const x of checkFiles(m, root)) errors.push(`${x.rule}: ${x.message}`);
  if (errors.length) { errors.push('chạy: node tools/library-activity.mjs publish-library --write (sau khi commit dữ liệu)'); return { errors, notes }; }
  if (spawnSync('git', ['cat-file', '-e', `${m.source_sha}^{commit}`], { cwd: root }).status !== 0) notes.push(`clone không có commit ${m.source_sha.slice(0, 8)} (shallow?) — bỏ qua so blob`);
  else for (const f of m.files) {
    const b = spawnSync('git', ['show', `${m.source_sha}:${f.path}`], { cwd: root, maxBuffer: 64 * 1024 * 1024 });
    if (b.status !== 0 || sha256(b.stdout) !== f.sha256) errors.push(`${f.path}: blob ở source_sha ${m.source_sha.slice(0, 8)} khác manifest (bên đọc ghim theo commit này)`);
  }
  return { errors, notes, manifest: m };
}
const fail = (m) => { console.error(m); return 2; };

export function main(argv = process.argv.slice(2)) {
  const o = args(argv);
  if (o['self-test']) {
    const bad = runVectors();
    const survived = RULES.filter((r) => !runVectors(dropRule(r)).length).map((r) => `bỏ ${r}`);
    for (const b of bad) console.error(`  ✘ ${b}`);
    for (const s of survived) console.error(`  ✘ đột biến sống: ${s} (thiếu vector bắt luật này)`);
    console.log(`SC-LA-1 library-activity --self-test: ${VECTORS.cases.length} vector, ${RULES.length} đột biến — ${!bad.length && !survived.length ? 'ĐẠT' : 'KHÔNG ĐẠT'}`);
    const rt = selfTestRoundTrip();
    for (const b of rt) console.error(`  ✘ ${b}`);
    console.log(`SC-LA-2 manifest dựng / ký / kiểm / tệp trên đĩa: ${rt.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    const pb = selfTestPublishers(); // [2026-12-25 08:06 PM Johnny Chu - Chu Hoàng Anh] OPEN-BA-CUTOVER C1
    for (const b of pb) console.error(`  ✘ ${b}`);
    console.log(`SC-LA-7 bên công bố khác Platform (ADR-0008, ${Object.keys(LIB_PUBLISHERS).length} bên): ${pb.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    const c2 = selfTestC02();
    for (const b of c2) console.error(`  ✘ ${b}`);
    console.log(`SC-LA-3 chuẩn hoá GitHub (${GH.cases.length} ca) + fixture xuất bản đã ký + replay: ${c2.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    return bad.length || survived.length || rt.length || c2.length || pb.length ? 1 : 0;
  }
  const cmd = o._[0];
  // [2026-12-25 08:05 PM Johnny Chu - Chu Hoàng Anh] OPEN-BA-CUTOVER C1 — publish-library / check-library chạy được cho bên công bố khác: --publisher <owner/repo> --root <bản sao repo đó>
  let PUB; try { PUB = libPublisher(o.publisher ?? LIB_DEFAULT_PUBLISHER); } catch (e) { return fail(e.message); }
  const LROOT = o.root ? resolve(o.root) : ROOT;
  if (o.root && !existsSync(join(LROOT, 'library'))) return fail(`--root ${o.root}: không có thư mục library/`);
  if (cmd === 'check') {
    if (o._.length < 2) return fail('dùng: check <tệp>…');
    let n = 0;
    for (const f of o._.slice(1)) {
      let list;
      try { list = parseEvents(readFileSync(f)); } catch (e) { console.error(`✘ ${f}: ${e.message}`); n++; continue; }
      const r = checkBatch(list);
      for (const x of [...r.errors, ...r.conflicts]) console.error(`  ✘ ${f}[${x.index}] ${x.rule}: ${x.message}`);
      n += r.errors.length + r.conflicts.length;
      console.log(`${f}: ${r.events} sự kiện, ${r.unique} khác nhau, ${r.duplicates} trùng (bỏ), ${r.conflicts.length} xung đột`);
    }
    console.log(n ? `KHÔNG ĐẠT (${n} lỗi)` : 'ĐẠT');
    return n ? 1 : 0;
  }
  if (cmd === 'manifest') {
    for (const k of ['repo-slug', 'repo-id', 'source-sha', 'snapshot', 'generation']) if (!o[k]) return fail(`thiếu --${k}`);
    if (!o.files?.length) return fail('thiếu --files');
    const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
    const m = buildManifest({ dir: ROOT, repoSlug: o['repo-slug'], repoId: Number(o['repo-id']), sourceSha: o['source-sha'], snapshot: o.snapshot, release: o.release ?? null, generation: Number(o.generation), files: o.files.map((f) => relative(ROOT, resolve(f)).replace(/\\/g, '/')), evidence: o.evidence ?? [], publisherSha: head, publisherSlug: PUB.repoSlug });
    const errs = checkManifest(m);
    for (const x of errs) console.error(`  ✘ ${x.rule}: ${x.message}`);
    if (errs.length) return 1;
    const text = `${JSON.stringify(m, null, 2)}\n`;
    if (o.out) writeFileSync(o.out, text); else process.stdout.write(text);
    console.error('manifest dựng xong — CHƯA KÝ (UNSIGNED). Ký bằng `sign` với khoá nằm ngoài repo.');
    return 0;
  }
  if (cmd === 'sign') {
    if (!o.manifest || !o.key || !o['key-id']) return fail('dùng: sign --manifest f --key <pem> --key-id <id>');
    const kp = resolve(o.key);
    if (!relative(ROOT, kp).startsWith('..') && !isAbsolute(relative(ROOT, kp))) return fail('khoá riêng nằm trong repo — từ chối (khoá phải ở ngoài, không commit)');
    const m = readJson(o.manifest);
    const errs = checkManifest(unsigned(m));
    if (errs.length) { for (const x of errs) console.error(`  ✘ ${x.rule}: ${x.message}`); return 1; }
    const s = signManifest(unsigned(m), createPrivateKey(readFileSync(kp)), o['key-id']);
    writeFileSync(o.out ?? o.manifest, `${JSON.stringify(s, null, 2)}\n`);
    console.log(`đã ký bằng khoá ${o['key-id']} — kiểm lại bằng \`verify --keys\` với khoá công khai tin cậy`);
    return 0;
  }
  if (cmd === 'verify') {
    if (!o.manifest) return fail('dùng: verify --manifest f [--dir d] [--keys k] [--allow-unsigned]');
    const m = readJson(o.manifest);
    const errs = checkManifest(m);
    if (o.dir && !errs.length) errs.push(...checkFiles(m, o.dir));
    let keys = null;
    if (o.keys) { keys = readJson(o.keys); const ke = validate(SCHEMA, SCHEMA.$defs.trustedKeys, keys); if (ke.length) return fail(`tệp khoá sai khuôn: ${ke[0]}`); }
    const state = errs.length ? 'QUARANTINED' : signatureState(m, keys);
    for (const x of errs) console.error(`  ✘ ${x.rule}: ${x.message}`);
    console.log(`manifest ${m.repo_slug ?? '?'} @ ${m.source_sha ?? '?'} thế hệ ${m.generation ?? '?'}: ${state}${o.dir ? '' : ' (chưa so tệp trên đĩa — thêm --dir)'}`);
    if (state === 'UNSIGNED') console.log('  UNSIGNED: băm chỉ chứng minh tệp nguyên vẹn so với manifest, KHÔNG chứng minh nguồn.');
    return state === 'VERIFIED' || (state === 'UNSIGNED' && o['allow-unsigned']) ? 0 : 1;
  }
  // [2026-12-11 01:20 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — bên phát + sổ chỉ thêm library/_activity/<repo>.jsonl + projection.json (replay, npm test so lại).
  const ACT = join(LROOT, 'library/_activity');
  const commitTime = (dir, sha) => { if (!dir || !sha) return undefined; const r = spawnSync('git', ['-C', dir, 'show', '-s', '--format=%cI', sha], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : undefined; };
  const keyOfSlug = (repos, slug) => Object.entries(repos.repos).find(([, r]) => r.repo_slug === slug)?.[0];
  const emit = (events, repos) => {
    if (!o.append) { for (const e of events) console.log(JSON.stringify(e)); return 0; }
    let added = 0; let dup = 0;
    for (const e of events) {
      const name = keyOfSlug(repos, e.repo_slug); const f = join(ACT, `${name}.jsonl`);
      const cur = existsSync(f) ? parseEvents(readFileSync(f)) : [];
      const same = cur.find((x) => x.event_id === e.event_id);
      if (same && same.payload_hash !== e.payload_hash) { console.error(`✘ R-LA-10 xung đột với sổ: ${e.upstream_key} — không ghi`); return 1; }
      if (same) { dup++; continue; }
      mkdirSync(ACT, { recursive: true }); appendFileSync(f, `${JSON.stringify(e)}\n`); added++;
    }
    console.error(`sổ library/_activity/: thêm ${added}, đã có ${dup}`);
    return 0;
  };
  if (cmd === 'from-changes') {
    const repos = loadRepos(); const out = [];
    for (const f of o._.slice(1)) {
      const c = JSON.parse(readFileSync(f, 'utf8')); const entry = repos.repos[c.repo];
      if (!entry) return fail(`repo ${c.repo} chưa có trong library/repos.json`);
      out.push(...fromChanges(c, entry, { occurredAt: commitTime(o.repo, c.to.head_sha) }));
    }
    return emit(out, repos);
  }
  if (cmd === 'releases') {
    const repos = loadRepos(); const name = o._[1]; const entry = repos.repos[name];
    const idx = JSON.parse(readFileSync(join(ROOT, 'library/index.json'), 'utf8')).repos[name];
    if (!entry || !idx) return fail('dùng: releases <repo> [--repo <dir> để lấy giờ commit] [--append]');
    return emit(idx.releases.map((r) => fromChanges({ repo: name, from: { release: null, head_sha: 'unknown' }, to: { release: r.release, head_sha: r.head_sha }, generated_at: r.generated_at, changes: [] }, entry, { occurredAt: commitTime(o.repo, r.head_sha) })).flat(), repos);
  }
  if (cmd === 'from-uses') {
    if (!o.new) return fail('dùng: from-uses --new <uses.json> [--old <uses.json>] [--repo <dir repo dùng>] [--append]');
    const repos = loadRepos(); const next = JSON.parse(readFileSync(o.new, 'utf8')); const entry = repos.repos[next.consumer];
    if (!entry) return fail(`repo dùng ${next.consumer} chưa có trong library/repos.json`);
    const t = commitTime(o.repo, next.head_sha);
    const { events, removed } = fromUses(o.old ? JSON.parse(readFileSync(o.old, 'utf8')) : null, t ? { ...next, generated_at: utc(t) } : next, entry);
    if (removed) console.error(`${removed} cạnh đã bỏ so với bản trước (chưa có loại sự kiện — chỉ đếm)`);
    return emit(events, repos);
  }
  if (cmd === 'from-github') {
    if (!o._[1]) return fail('dùng: from-github <payload.json> --event pull_request|pull_request_review [--via api] [--received-at t] [--append]');
    const r = fromGithub(JSON.parse(readFileSync(o._[1], 'utf8')), { event: o.event, via: o.via ?? 'webhook', repos: loadRepos(), receivedAt: o['received-at'] });
    if (r.rejected) { console.error(`✘ ${r.rejected}`); return 1; }
    if (r.ignored) { console.log(`bỏ qua: ${r.ignored}`); return 0; }
    return emit([r.event], loadRepos());
  }
  const libEvents = () => (existsSync(ACT) ? readdirSync(ACT).filter((f) => f.endsWith('.jsonl')).sort() : []).map((f) => ({ f, list: parseEvents(readFileSync(join(ACT, f))) }));
  const projFile = join(ACT, 'projection.json');
  const projSummary = (pr) => ({ schema: pr.schema, counts: pr.counts, hash: pr.hash });
  if (cmd === 'replay') {
    const files = o._.slice(1);
    const all = files.length ? files.flatMap((f) => parseEvents(readFileSync(f))) : libEvents().flatMap((x) => x.list);
    const pr = project(all);
    if (o.json) console.log(JSON.stringify(pr, null, 2));
    else console.log(`replay ${all.length} sự kiện: áp ${pr.counts.applied} · trùng ${pr.counts.duplicates} · xung đột ${pr.counts.conflicts} · sai ${pr.counts.invalid} · rút lại ${pr.counts.retracted} — ${pr.hash}`);
    if (o.write && !files.length) { writeFileSync(projFile, `${JSON.stringify(projSummary(pr), null, 2)}\n`); console.log('đã ghi library/_activity/projection.json'); }
    return 0;
  }
  if (cmd === 'publish-library') {
    const dirty = spawnSync('git', ['status', '--porcelain', '--', 'library'], { cwd: LROOT, encoding: 'utf8' }).stdout.split('\n').filter((l) => l.trim() && !l.endsWith(LIB_MANIFEST));
    if (dirty.length) return fail(`library/ có thay đổi chưa commit (${dirty.length}) — commit dữ liệu trước: bên đọc tải tệp ghim theo commit nền`);
    const old = existsSync(join(LROOT, LIB_MANIFEST)) ? readJson(join(LROOT, LIB_MANIFEST)) : null;
    let others; try { others = (o.after ?? []).map((f) => readJson(f)); } catch (e) { return fail(`--after: ${e.message}`); }
    if (old && !checkLibManifest(LROOT, PUB).errors.length) {
      if (old.signature || !o.write) { console.log(`library/manifest.json đã khớp (thế hệ ${old.generation}${old.signature ? ', đã ký' : ', CHƯA KÝ'}) — không đổi`); return 0; }
      const s = autoSignLib(old, PUB);
      if (!s) { console.error(`library/manifest.json thế hệ ${old.generation} CHƯA KÝ và máy này không có khoá (${libKeyPath()}) — bizcity.vn giữ thế hệ đã ký trước`); return 0; }
      writeFileSync(join(LROOT, LIB_MANIFEST), `${JSON.stringify(s, null, 2)}\n`); console.log(`đã ký thế hệ ${old.generation} bằng ${PUB.keyId} — commit tệp này`); return 0;
    }
    const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: LROOT, encoding: 'utf8' }).stdout.trim();
    const m = buildManifest({ dir: LROOT, repoSlug: PUB.repoSlug, repoId: PUB.repoId, sourceSha: head, snapshot: 'merged', generation: nextGeneration(old, others), files: libFiles(LROOT), publisherSha: head, publisherSlug: PUB.repoSlug, templates: LIB_TEMPLATES });
    const errs = checkManifest(m);
    if (errs.length) { for (const x of errs) console.error(`  ✘ ${x.rule}: ${x.message}`); return 1; }
    console.log(`manifest ${PUB.repoSlug} thế hệ ${m.generation} @ ${head.slice(0, 8)}: ${m.files.length} tệp, ${m.files.reduce((a, f) => a + f.size, 0)} byte — UNSIGNED (ký: Q-LCL-12)`);
    if (o.write) {
      const s = autoSignLib(m, PUB);
      writeFileSync(join(LROOT, LIB_MANIFEST), `${JSON.stringify(s ?? m, null, 2)}\n`);
      console.log(`đã ghi ${LIB_MANIFEST}${s ? ` — ĐÃ KÝ bằng ${PUB.keyId}` : ''} — commit tệp này`);
      if (!s) console.error(`  ! CHƯA KÝ: máy này không có khoá (${libKeyPath()}). bizcity.vn chỉ nhận thế hệ đã ký ⇒ nhờ chủ dự án chạy lại publish-library --write trên máy có khoá trước khi merge.`);
    } else console.log('(chạy thử — thêm --write để ghi)');
    return 0;
  }
  if (cmd === 'check-library') {
    let n = 0; let bad = 0; const repos = loadRepos(join(LROOT, 'library/repos.json'));
    for (const { f, list } of libEvents()) {
      const r = checkBatch(list); n += list.length;
      for (const x of [...r.errors, ...r.conflicts]) { console.error(`  ✘ library/_activity/${f}[${x.index}] ${x.rule}: ${x.message}`); bad++; }
      if (r.duplicates) { console.error(`  ✘ library/_activity/${f}: ${r.duplicates} bản trùng (sổ phải đã khử trùng)`); bad++; }
      for (const e of list) if (`${keyOfSlug(repos, e.repo_slug)}.jsonl` !== f) { console.error(`  ✘ library/_activity/${f}: sự kiện của ${e.repo_slug} nằm sai tệp`); bad++; break; }
    }
    const pr = projSummary(project(libEvents().flatMap((x) => x.list)));
    const cur = existsSync(projFile) ? JSON.parse(readFileSync(projFile, 'utf8')) : null;
    if (n && canon(cur) !== canon(pr)) { console.error('  ✘ library/_activity/projection.json lệch sổ — chạy: node tools/library-activity.mjs replay --write'); bad++; }
    console.log(`SC-LA-4 sổ hoạt động library/_activity/: ${n} sự kiện, projection ${pr.hash.slice(0, 19)}… — ${bad ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    const lm = checkLibManifest(LROOT, PUB);
    for (const x of lm.errors) console.error(`  ✘ ${x}`);
    for (const x of lm.notes) console.log(`  · ${x}`);
    if (lm.manifest?.signature) { const st = signatureState(lm.manifest, LIB_TRUSTED); if (st !== 'VERIFIED') lm.errors.push(`chữ ký manifest: ${st} (khoá công khai ${PUB.keyId}) — chạy lại publish-library --write trên máy có khoá`); }
    else if (lm.manifest) console.log(`  ! SC-LA-6 cảnh báo: library/manifest.json thế hệ ${lm.manifest.generation} CHƯA KÝ — bizcity.vn (production) giữ thế hệ đã ký trước; ký: publish-library --write trên máy có khoá (Q-LCL-12)`);
    console.log(`SC-LA-5 manifest library/ (bên đọc: tracking-open-library)${lm.manifest ? `: thế hệ ${lm.manifest.generation} @ ${lm.manifest.source_sha.slice(0, 8)}, ${lm.manifest.files.length} tệp, ${lm.manifest.signature ? 'đã ký' : 'chưa ký'}` : ''} — ${lm.errors.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    return bad || lm.errors.length ? 1 : 0;
  }
  return fail('lệnh: --self-test | check | manifest | sign | verify | from-changes | releases | from-uses | from-github | replay | check-library | publish-library (xem đầu tệp)');
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/library-activity.mjs')) process.exitCode = main(process.argv.slice(2));
