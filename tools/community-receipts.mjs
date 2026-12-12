#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-12 10:03 PM Johnny Chu - Chu Hoàng Anh] MAT-10d — biên nhận công việc của repo ĐÃ ĐỒNG Ý vào thư viện (PHASE-007 · 22 §2). Tệp riêng, KHÔNG vào sổ sự kiện / xếp hạng (lời tự khai, như library/_runtime).
//   identity: CLAIMED (repo nhận khoá) · DECLARED · REVOKED. work: MATCHES khi nội dung đã ký khớp diff base_sha...commit thêm biên nhận; DIFFERS; UNKNOWN (quá 300 tệp).
//   Chỉ lấy trường đã ràng khuôn: KHÔNG lấy reason / discovery (chữ tự do của người lạ). Repo không còn được liệt kê ⇒ bỏ biên nhận; không đọc được ⇒ giữ bản cũ.
//   node tools/community-receipts.mjs refresh [--write] | check | --self-test        # SC-CRC-0 / SC-CRC-1
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT } from './lib/json-schema.mjs';
import { RECEIPT_DIR, checkReceipt, configApplies, digestOf } from './agent-receipt.mjs';

export const SCHEMA = 'bizcity_community_receipts@1';
const FILE = join(ROOT, 'library/_community/receipts.json');
const REPOS = join(ROOT, 'library/_community/repos.json');
const MAX_PER_REPO = 200;
const FIELDS = ['receipt_id', 'repo_id', 'repo', 'agent', 'commit', 'created_at', 'identity', 'work', 'files', 'decisions', 'pr'];
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));

/** Trả lời "compare" của GitHub ⇒ chuỗi "git diff --raw -z --no-renames" để băm đúng như máy người ký; null khi GitHub cắt danh sách. */
export function diffRaw(files) {
  if (!Array.isArray(files) || files.length >= 300) return null;
  const rows = []; const zero = '0'.repeat(40); const row = (sha, s, path) => rows.push(`:100644 100644 ${zero} ${sha} ${s}`, path);
  for (const f of files) {
    if (f.status === 'removed') row(zero, 'D', f.filename);
    else if (f.status === 'renamed') { row(zero, 'D', f.previous_filename); row(f.sha, 'A', f.filename); }
    else row(f.sha, f.status === 'added' || f.status === 'copied' ? 'A' : f.status === 'changed' ? 'T' : 'M', f.filename);
  }
  return rows.join('\0');
}
/** Một biên nhận đã đọc ⇒ dòng công bố, hoặc null khi không hợp lệ. */
export function entry(r, { repoId, slug, config, commit, files, pr }) {
  if (!commit || !/^[0-9a-f]{40}$/.test(commit)) return null;
  const raw = diffRaw(files); const x = checkReceipt(r, { repo: slug, config, filesDigest: raw === null ? null : digestOf(raw).digest });
  if (x.identity === 'INVALID') return null;
  return { receipt_id: r.receipt_id, repo_id: repoId, repo: slug, agent: r.agent, commit, created_at: r.created_at, identity: x.identity, work: x.work, files: r.work.files,
    decisions: r.decisions.map((d) => ({ capability: d.capability, decision: d.decision, assets: d.assets ?? [] })), pr: pr && Number.isInteger(pr.number) && pr.merged_at ? { number: pr.number, merged_at: pr.merged_at } : null };
}
/** Nhận khoá / thu hồi đổi theo cấu hình hiện tại mà không cần đọc lại biên nhận. */
export function identityNow(row, slug, config) {
  const known = configApplies(config, slug) ? config.agents.find((a) => a.id === row.agent) : null;
  return { ...row, repo: slug, identity: !known ? 'DECLARED' : known.status === 'active' ? 'CLAIMED' : 'REVOKED' };
}
export const sorted = (rows) => [...rows].sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.receipt_id < b.receipt_id ? -1 : 1));
export function checkFile(d, listed) {
  const e = []; if (d.schema_version !== SCHEMA) e.push('schema_version'); const ids = new Set();
  for (const r of d.receipts ?? []) {
    const at = `biên nhận ${r.receipt_id}`;
    if (Object.keys(r).sort().join() !== [...FIELDS].sort().join()) { e.push(`${at}: thiếu hoặc thừa trường`); continue; }
    if (!/^oar_[0-9a-f]{32}$/.test(r.receipt_id) || ids.has(r.receipt_id)) e.push(`${at}: mã sai hoặc trùng`); ids.add(r.receipt_id);
    if (!/^oa_[0-9a-f]{32}$/.test(r.agent) || !['CLAIMED', 'DECLARED', 'REVOKED'].includes(r.identity) || !['MATCHES', 'DIFFERS', 'UNKNOWN'].includes(r.work)) e.push(`${at}: giá trị lạ`);
    if (listed && !listed.has(r.repo_id)) e.push(`${at}: repo không được liệt kê`);
  }
  return e;
}

async function refresh({ write }) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'community-receipts', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) };
  const api = async (p) => { const r = await fetch(`https://api.github.com${p}`, { headers }); return { status: r.status, body: r.ok ? await r.json() : null }; };
  const content = async (id, path) => { const f = await api(`/repositories/${id}/contents/${path}`); if (!f.body?.content || f.body.size > 65_536) return null; try { return JSON.parse(Buffer.from(f.body.content, 'base64').toString('utf8')); } catch { return null; } };
  const old = existsSync(FILE) ? read(FILE).receipts : []; const repos = read(REPOS).repos.filter((r) => r.state !== 'withdrawn'); const out = []; let refused = 0;
  for (const repo of repos) {
    const id = repo.repo_id; const had = old.filter((r) => r.repo_id === id);
    const dir = repo.state === 'listed' ? await api(`/repositories/${id}/contents/${RECEIPT_DIR.slice(0, -1)}`) : { status: 0, body: null };
    if (!Array.isArray(dir.body)) { if (dir.status !== 404) out.push(...had); continue; }
    const config = await content(id, '.bizcity/open-agent.json');
    const known = new Map(had.map((r) => [r.receipt_id, r]));
    for (const f of dir.body.filter((x) => /^oar_[0-9a-f]{32}\.json$/.test(x.name)).slice(0, MAX_PER_REPO)) {
      const rid = f.name.slice(0, -5); if (known.has(rid)) { out.push(identityNow(known.get(rid), repo.slug, config)); continue; }
      const r = await content(id, RECEIPT_DIR + f.name); const log = await api(`/repositories/${id}/commits?path=${RECEIPT_DIR}${f.name}&per_page=100`); const commit = log.body?.at(-1)?.sha ?? null;
      if (!r || r.receipt_id !== rid || !commit || !/^[0-9a-f]{40}$/.test(r.work?.base_sha ?? '')) { refused++; continue; }
      const cmp = await api(`/repositories/${id}/compare/${r.work.base_sha}...${commit}`);
      const files = cmp.body?.files?.filter((x) => !x.filename.startsWith(RECEIPT_DIR)) ?? null; const pulls = await api(`/repositories/${id}/commits/${commit}/pulls`);
      const row = entry(r, { repoId: id, slug: repo.slug, config, commit, files, pr: pulls.body?.find((x) => x.merged_at) });
      if (row) out.push(row); else refused++;
    }
  }
  const data = { schema_version: SCHEMA, notice: 'Lời khai có chữ ký của agent trong repo đã đồng ý. Không phải chứng nhận ai viết mã hay mã đúng; không vào xếp hạng, không vào góc nhìn agent.', receipts: sorted(out) };
  const bad = checkFile(data, new Set(repos.map((r) => r.repo_id))); if (bad.length) { bad.forEach((x) => console.error(`  ✘ ${x}`)); return 1; }
  const n = (k, v) => data.receipts.filter((r) => r[k] === v).length;
  console.log(`biên nhận: ${data.receipts.length} (nhận khoá ${n('identity', 'CLAIMED')}, nội dung khớp ${n('work', 'MATCHES')}, khác ${n('work', 'DIFFERS')}), bị từ chối ${refused}`);
  if (write) { mkdirSync(dirname(FILE), { recursive: true }); writeFileSync(FILE, `${JSON.stringify(data, null, 1)}\n`); console.log('đã ghi library/_community/receipts.json'); } else console.log('(chạy thử — thêm --write)');
  return 0;
}

function selfTest() {
  const V = read(join(ROOT, 'schema/open-agent/open-agent.vectors.json')); const good = V.receipts.good; const cfg = V.config;
  const bad = []; const eq = (n, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(`${n}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
  const z = '0'.repeat(40); const sha = 'b'.repeat(40);
  const local = `:100644 100644 ${z} ${sha} M\0a.js\0:100644 000000 ${z} ${z} D\0b.js\0:000000 100644 ${z} ${sha} A\0c.js\0`;
  const gh = [{ filename: 'c.js', status: 'added', sha }, { filename: 'a.js', status: 'modified', sha }, { filename: 'b.js', status: 'removed', sha }];
  eq('diff của GitHub băm như git', digestOf(diffRaw(gh)).digest, digestOf(local).digest);
  eq('đổi tên = xoá + thêm', digestOf(diffRaw([{ filename: 'c.js', previous_filename: 'b.js', status: 'renamed', sha }])).files, 2);
  eq('GitHub cắt danh sách ⇒ không kết luận', diffRaw(Array.from({ length: 300 }, () => gh[0])), null);
  const ctx = { repoId: 1, slug: good.repo, config: cfg, commit: sha, files: gh, pr: { number: 3, merged_at: '2026-12-12T00:00:00Z', title: 'x' } };
  const row = entry(good, ctx); eq('biên nhận đúng ⇒ có dòng, nội dung khác bị nói rõ', [row?.work, row?.pr], ['DIFFERS', { number: 3, merged_at: '2026-12-12T00:00:00Z' }]);
  eq('không mang chữ tự do', /reason|discovery/.test(JSON.stringify(row)), false);
  eq('chữ ký sai ⇒ bỏ', entry({ ...good, run_id: 'khac-luot-chay' }, ctx), null); eq('repo khác ⇒ bỏ', entry(good, { ...ctx, slug: 'khac/repo' }), null); eq('không rõ commit ⇒ bỏ', entry(good, { ...ctx, commit: null }), null);
  eq('thu hồi khoá đổi ngay', identityNow(row, good.repo, { ...cfg, agents: cfg.agents.map((a) => ({ ...a, status: 'revoked' })) }).identity, cfg.agents.some((a) => a.id === good.agent) ? 'REVOKED' : 'DECLARED');
  eq('bỏ nhận ⇒ tự khai', identityNow(row, good.repo, { ...cfg, agents: [] }).identity, 'DECLARED');
  const f = (rows, listed) => checkFile({ schema_version: SCHEMA, receipts: rows }, listed).length;
  eq('tệp đúng', f([row], new Set([1])), 0); eq('trùng bị bắt', f([row, row]) > 0, true); eq('chữ thừa bị bắt', f([{ ...row, reason: 'x' }]) > 0, true); eq('repo ngoài danh sách bị bắt', f([row], new Set([2])) > 0, true);
  for (const x of bad) console.error(`  ✘ ${x}`); console.log(`SC-CRC-0 community-receipts --self-test — ${bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); return bad.length ? 1 : 0;
}

async function main(argv) {
  if (argv[0] === '--self-test') return selfTest(); if (argv[0] === 'refresh') return refresh({ write: argv.includes('--write') });
  if (argv[0] === 'check') { const e = existsSync(FILE) ? checkFile(read(FILE), new Set(read(REPOS).repos.filter((r) => r.state !== 'withdrawn').map((r) => r.repo_id))) : []; e.forEach((x) => console.error(`  ✘ ${x}`)); console.log(`SC-CRC-1 library/_community/receipts.json — ${e.length ? 'KHÔNG ĐẠT' : existsSync(FILE) ? 'ĐẠT' : 'ĐẠT (chưa có tệp)'}`); return e.length ? 1 : 0; }
  console.error('lệnh: refresh [--write] | check | --self-test (xem đầu tệp)'); return 2;
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/community-receipts.mjs')) process.exitCode = await main(process.argv.slice(2));
