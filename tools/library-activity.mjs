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
// Thoát: 0 ĐẠT · 1 KHÔNG ĐẠT · 2 dùng sai.
import { spawnSync } from 'node:child_process';
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign as edSign, verify as edVerify } from 'node:crypto';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { ROOT, validate } from './lib/json-schema.mjs';
import { canon } from './code-quality-check.mjs';
import { LEAKS } from './verification-run-check.mjs';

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

export function buildManifest({ dir, repoSlug, repoId, sourceSha, snapshot, release = null, generation, files, evidence = [], publisherSha, generatedAt = new Date().toISOString().replace(/\.\d+Z$/, 'Z') }) {
  const list = [...new Set(files)].sort().map((path) => { const b = readFileSync(join(dir, path)); return { path, size: b.length, sha256: sha256(b) }; });
  return {
    schema_version: 'bizcity_library_manifest@1',
    template_versions: ['bizcity_library_index@1', 'bizcity_symbol_changes@1', 'bizcity_symbol_inventory@1'],
    repo_id: repoId, repo_slug: repoSlug, snapshot, release, source_sha: sourceSha,
    publisher: { repo_slug: 'hoanganh8389/bizcity-platform', sha: publisherSha, tool: TOOL, tool_version: TOOL_VERSION },
    generation, scope_hash: scopeHashOf(list), files: list,
    evidence_refs: evidence.map((s) => { const i = s.indexOf(':'); return { type: s.slice(0, i), value: s.slice(i + 1) }; }),
    generated_at: generatedAt,
  };
}

export function signManifest(m, privateKey, keyId) {
  const value = edSign(null, signingBytes(m), privateKey).toString('base64');
  return { ...m, signature: { alg: 'ed25519', key_id: keyId, value } };
}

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

// ── CLI ────────────────────────────────────────────────────────────────────────────────────────
function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2);
    if (['self-test', 'allow-unsigned'].includes(k)) { o[k] = true; continue; }
    const vals = [];
    while (i + 1 < argv.length && !argv[i + 1].startsWith('--')) vals.push(argv[++i]);
    o[k] = ['files', 'evidence'].includes(k) ? vals : vals[0];
  }
  return o;
}
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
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
    return bad.length || survived.length || rt.length ? 1 : 0;
  }
  const cmd = o._[0];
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
    const m = buildManifest({ dir: ROOT, repoSlug: o['repo-slug'], repoId: Number(o['repo-id']), sourceSha: o['source-sha'], snapshot: o.snapshot, release: o.release ?? null, generation: Number(o.generation), files: o.files.map((f) => relative(ROOT, resolve(f)).replace(/\\/g, '/')), evidence: o.evidence ?? [], publisherSha: head });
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
  return fail('lệnh: --self-test | check | manifest | sign | verify (xem đầu tệp)');
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/library-activity.mjs')) process.exitCode = main(process.argv.slice(2));
