#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-12 06:24 PM Johnny Chu - Chu Hoàng Anh] MAT-10a — bộ kiểm bizcity_agent_receipt@1 + bizcity_open_agent@1 (PHASE-007 · 22, đề xuất chờ duyệt). Một tệp, chỉ thư viện chuẩn Node, không gọi mạng:
//   repo open-agent chép NGUYÊN BYTE tệp này (như plugin chép schema library-activity); sửa ở đây rồi chép lại.
//   Biên nhận: agent ký "tôi đã làm phần việc có nội dung này". Chữ ký đúng chỉ chứng minh người giữ khoá nói vậy — KHÔNG chứng minh ai viết từng dòng, cũng không chứng minh mã đúng.
//   node tools/agent-receipt.mjs check <biên nhận.json> [--config .bizcity/open-agent.json] [--repo <owner/tên>] [--git <thư mục> --base <sha> --head <sha>]
//   node tools/agent-receipt.mjs --self-test                                                          # SC-OAR-0
import { createHash, createPublicKey, verify } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

export const RECEIPT = 'bizcity_agent_receipt@1';
export const CONFIG = 'bizcity_open_agent@1';
export const RECEIPT_DIR = '.bizcity/receipts/';
export const DECISIONS = ['REUSE', 'ADAPT', 'OPTIMIZE', 'NEW', 'KNOWLEDGE'];
const MAX_BYTES = 8192; // như R-LA-8
const RE = {
  agent: /^oa_[0-9a-f]{32}$/, rcpt: /^oar_[0-9a-f]{32}$/, key: /^[A-Za-z0-9+/]{43}=$/, sig: /^[A-Za-z0-9+/]{86}==$/, sha: /^[0-9a-f]{40}$/, digest: /^sha256:[0-9a-f]{64}$/,
  run: /^[A-Za-z0-9-]{8,64}$/, slug: /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/, time: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/, asset: /^[@A-Za-z0-9_./-]{1,200}#[A-Za-z0-9_$]{1,120}$/,
  cap: /^[a-z][a-z0-9-]*(\.[a-z0-9-]+){0,3}$/, policy: /^[a-z0-9_]+@\d+(\.\d+){0,2}$/, handle: /^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/,
};
/** Chữ không được lên kho công khai: email, bí mật quen mặt, đường dẫn máy, ký tự điều khiển / đảo chiều, thẻ HTML, URL. */
const UNSAFE = /[^\s@]+@[^\s@]+\.[a-z]{2,}|-----BEGIN|\b(?:sk-|ghp_|gho_|github_pat_|xox[bap]-)|eyJ[\w-]+\.|postgres(?:ql)?:\/\/|[A-Za-z]:\\|\/(?:home|Users|root)\/|https?:|[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩�]|<[a-z!/]/i;
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v));
const hex = (s) => createHash('sha256').update(s).digest('hex');
/** Mã agent suy từ khoá công khai: tự chứng thực, không cần máy chủ cấp, hai máy không thể trùng ngẫu nhiên. */
export const agentId = (publicKey) => `oa_${hex(Buffer.from(publicKey, 'base64')).slice(0, 32)}`;
/** Phần được ký: mọi trường trừ receipt_id và signature.value. */
export const signedBytes = (r) => { const { receipt_id, signature, ...body } = r; void receipt_id; return Buffer.from(canon({ ...body, signature: { alg: signature?.alg, public_key: signature?.public_key } })); };
export const receiptId = (r) => `oar_${hex(signedBytes(r)).slice(0, 32)}`;

const keys = (o, must, may = []) => o && typeof o === 'object' && !Array.isArray(o) && must.every((k) => k in o) && Object.keys(o).every((k) => must.includes(k) || may.includes(k));
const list = (v, max, ok) => Array.isArray(v) && v.length <= max && v.every(ok) && new Set(v.map((x) => JSON.stringify(x))).size === v.length;
const str = (v, max) => typeof v === 'string' && v.length > 0 && [...v].length <= max && !UNSAFE.test(v);

/** Lỗi khuôn của một biên nhận; [] = đúng. Trường lạ bị từ chối (không có chỗ cho tên model, câu lệnh thô, email). */
export function shapeErrors(r) {
  const e = []; const want = (ok, m) => { if (!ok) e.push(m); };
  if (!keys(r, ['schema_version', 'receipt_id', 'agent', 'run_id', 'repo', 'work', 'discovery', 'decisions', 'evidence', 'policy', 'created_at', 'signature'])) return ['thiếu trường hoặc có trường lạ'];
  want(r.schema_version === RECEIPT, 'schema_version'); want(RE.rcpt.test(r.receipt_id), 'receipt_id'); want(RE.agent.test(r.agent), 'agent'); want(RE.run.test(r.run_id), 'run_id');
  want(RE.slug.test(r.repo), 'repo'); want(RE.time.test(r.created_at), 'created_at'); want(RE.policy.test(r.policy), 'policy');
  want(keys(r.work, ['base_sha', 'files', 'files_digest']) && RE.sha.test(r.work.base_sha) && Number.isInteger(r.work.files) && r.work.files > 0 && RE.digest.test(r.work.files_digest), 'work');
  want(list(r.discovery, 20, (x) => typeof x === 'string' && x.length <= 900 && x.startsWith('thu-vien ') && !UNSAFE.test(x.replace(/@bizcity\//g, ''))), 'discovery');
  want(list(r.decisions, 20, (d) => keys(d, ['capability', 'decision'], ['assets', 'reason']) && RE.cap.test(d.capability) && DECISIONS.includes(d.decision)
    && (d.assets === undefined || list(d.assets, 20, (a) => RE.asset.test(a))) && (d.reason === undefined || str(d.reason, 200))
    && (!['REUSE', 'ADAPT', 'OPTIMIZE'].includes(d.decision) || (d.assets?.length ?? 0) > 0)), 'decisions');
  want(list(r.evidence, 20, (x) => RE.run.test(x)), 'evidence');
  want(keys(r.signature, ['alg', 'public_key', 'value']) && r.signature.alg === 'ed25519' && RE.key.test(r.signature.public_key) && RE.sig.test(r.signature.value), 'signature');
  want(canon(r).length <= MAX_BYTES, 'quá lớn');
  return e;
}
function signatureOk(r) {
  try {
    const der = Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(r.signature.public_key, 'base64')]);
    return verify(null, signedBytes(r), createPublicKey({ key: der, format: 'der', type: 'spki' }), Buffer.from(r.signature.value, 'base64'));
  } catch { return false; }
}

/** Lỗi khuôn của .bizcity/open-agent.json. */
export function configErrors(c) {
  const e = []; const want = (ok, m) => { if (!ok) e.push(m); };
  if (!keys(c, ['schema_version', 'repo', 'agents', 'share'])) return ['thiếu trường hoặc có trường lạ'];
  want(c.schema_version === CONFIG, 'schema_version'); want(RE.slug.test(c.repo), 'repo');
  want(list(c.agents, 50, (a) => keys(a, ['id', 'public_key', 'status'], ['handle', 'replaces']) && RE.key.test(a.public_key) && a.id === agentId(a.public_key) && ['active', 'revoked'].includes(a.status)
    && (a.handle === undefined || RE.handle.test(a.handle)) && (a.replaces === undefined || RE.agent.test(a.replaces))), 'agents');
  want(new Set((c.agents ?? []).map?.((a) => a.id) ?? []).size === (c.agents?.length ?? 0), 'agent trùng');
  want(c.share === null || (keys(c.share, ['public', 'since']) && typeof c.share.public === 'boolean' && RE.time.test(c.share.since)), 'share');
  return e;
}
/** Cấu hình có thuộc repo này không. Bản fork chép tệp theo nhưng slug khác ⇒ bỏ qua cả phần nhận agent lẫn phần chia sẻ. */
export const configApplies = (c, repo) => !!c && configErrors(c).length === 0 && c.repo.toLowerCase() === String(repo).toLowerCase();

/**
 * Kết luận về một biên nhận.
 * identity: INVALID (khuôn / mã / chữ ký sai) · DECLARED (chữ ký đúng, repo chưa nhận khoá này) · CLAIMED (khoá nằm trong cấu hình còn hiệu lực của đúng repo) · REVOKED
 * work: MATCHES · DIFFERS · UNKNOWN (không có git để so)
 */
export function checkReceipt(r, { repo = null, config = null, filesDigest = null } = {}) {
  const shape = shapeErrors(r); const bad = (why) => ({ identity: 'INVALID', work: 'UNKNOWN', errors: why });
  if (shape.length) return bad(shape);
  if (r.agent !== agentId(r.signature.public_key)) return bad(['agent không suy ra từ khoá công khai']);
  if (r.receipt_id !== receiptId(r)) return bad(['receipt_id không khớp nội dung']);
  if (!signatureOk(r)) return bad(['chữ ký sai']);
  if (repo && r.repo.toLowerCase() !== repo.toLowerCase()) return bad([`biên nhận của repo ${r.repo}`]);
  const known = configApplies(config, r.repo) ? config.agents.find((a) => a.id === r.agent) : null;
  return { identity: !known ? 'DECLARED' : known.status === 'active' ? 'CLAIMED' : 'REVOKED', work: filesDigest === null ? 'UNKNOWN' : filesDigest === r.work.files_digest ? 'MATCHES' : 'DIFFERS', errors: [] };
}

/** Băm nội dung phần việc: [trạng thái, đường dẫn, blob mới] của mọi tệp đổi, trừ thư mục biên nhận. Không đổi khi rebase / squash mà nội dung giữ nguyên. */
export function digestOf(raw) {
  const p = raw.split('\0').filter(Boolean); const rows = [];
  for (let i = 0; i + 1 < p.length; i += 2) { const m = /^:\d+ \d+ [0-9a-f]+ ([0-9a-f]+) ([A-Z])/.exec(p[i]); if (m && !p[i + 1].startsWith(RECEIPT_DIR)) rows.push([m[2], p[i + 1], m[1]]); }
  rows.sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  return { files: rows.length, digest: `sha256:${hex(canon(rows))}` };
}
export const workDigest = (cwd, base, head = 'HEAD') => digestOf(execFileSync('git', ['diff', '--raw', '--no-renames', '--abbrev=40', '-z', `${base}...${head}`], { cwd, encoding: 'utf8', maxBuffer: 256 << 20 }));

// ── tự kiểm + lệnh ──
export const runVectors = (V, impl = { checkReceipt, configErrors, configApplies, digestOf }) => V.cases.map((c) => {
  const merge = (a, p) => (p && typeof p === 'object' && !Array.isArray(p) ? Object.entries(p).reduce((o, [k, v]) => { if (v === null && k !== 'share') delete o[k]; else o[k] = merge(o[k], v); return o; }, { ...(a ?? {}) }) : p);
  let got;
  if (c.check === 'config') got = impl.configErrors(merge(V.config, c.patch ?? {})).length ? 'INVALID' : 'VALID';
  else if (c.check === 'applies') got = String(impl.configApplies(merge(V.config, c.patch ?? {}), c.repo));
  else if (c.check === 'digest') got = impl.digestOf(c.raw.join('\0')).digest === impl.digestOf(c.same_as.join('\0')).digest ? 'SAME' : 'OTHER';
  else { const x = impl.checkReceipt(merge(V.receipts[c.receipt ?? 'good'], c.patch ?? {}), { repo: c.repo ?? null, config: c.config === false ? null : merge(V.config, c.config ?? {}), filesDigest: c.files_digest ?? null }); got = `${x.identity}/${x.work}`; }
  return got === c.expect ? null : `${c.name}: cần ${c.expect}, ra ${got}`;
}).filter(Boolean);

async function main(argv) {
  const val = (k) => { const i = argv.indexOf(`--${k}`); return i < 0 ? null : argv[i + 1]; };
  if (argv[0] === '--self-test') {
    const f = new URL('../schema/open-agent/open-agent.vectors.json', import.meta.url); if (!existsSync(f)) { console.error('thiếu schema/open-agent/open-agent.vectors.json'); return 2; }
    const V = JSON.parse(readFileSync(f, 'utf8')); const bad = runVectors(V); const real = { checkReceipt, configErrors, configApplies, digestOf };
    const M = {
      'không kiểm chữ ký / khuôn': { ...real, checkReceipt: (r, o) => { const x = checkReceipt(r, o); return x.identity === 'INVALID' ? { ...x, identity: 'DECLARED' } : x; } },
      'khoá thu hồi vẫn nhận': { ...real, checkReceipt: (r, o) => { const x = checkReceipt(r, o); return x.identity === 'REVOKED' ? { ...x, identity: 'CLAIMED' } : x; } },
      'bản fork thừa hưởng cấu hình': { ...real, configApplies: (c) => configErrors(c).length === 0 },
      'nội dung đổi vẫn khớp': { ...real, checkReceipt: (r, o) => { const x = checkReceipt(r, o); return x.work === 'DIFFERS' ? { ...x, work: 'MATCHES' } : x; } },
      'không kiểm cấu hình': { ...real, configErrors: () => [] },
    };
    const alive = Object.entries(M).filter(([, m]) => !runVectors(V, m).length).map(([k]) => k);
    for (const x of [...bad, ...alive.map((k) => `đột biến sống sót: ${k}`)]) console.error(`  ✘ ${x}`);
    console.log(`SC-OAR-0 agent-receipt --self-test: ${V.cases.length} vector, ${Object.keys(M).length} đột biến — ${bad.length || alive.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); return bad.length || alive.length ? 1 : 0;
  }
  if (argv[0] === 'check' && argv[1]) {
    const r = JSON.parse(readFileSync(argv[1], 'utf8')); const cfg = val('config'); let d = null;
    if (val('git') && val('base')) d = workDigest(val('git'), val('base'), val('head') ?? 'HEAD').digest;
    const x = checkReceipt(r, { repo: val('repo'), config: cfg && existsSync(cfg) ? JSON.parse(readFileSync(cfg, 'utf8')) : null, filesDigest: d });
    console.log(JSON.stringify({ receipt: r.receipt_id, agent: r.agent, ...x }, null, 1)); return x.identity === 'INVALID' || x.identity === 'REVOKED' || x.work === 'DIFFERS' ? 1 : 0;
  }
  console.error('lệnh: check <biên nhận.json> … | --self-test (xem đầu tệp)'); return 2;
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/agent-receipt.mjs')) process.exitCode = await main(process.argv.slice(2));
