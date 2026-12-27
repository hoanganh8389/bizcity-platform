#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-15 09:18 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 — công bố loại `contract` của Open Neuralese cho Open Library (Q-ON-6).
//   node tools/neuralese-publish.mjs contracts --repo <owner/repo> --dir <thư mục clone> [--ref origin/main] [--out library/_neuralese/contracts-<tên>.json]
//       Đọc MỌI `*.schema.json` ở commit của --ref (qua git, không đọc cây làm việc), chiếu bằng contractItem rồi ghi open_neuralese_contracts@1.
//       Schema sai khuôn bị BỎ và báo (không bịa, không công bố nửa vời khi tệp kết quả không qua checkContracts). Thư viện chỉ chép lời khai
//       của repo nguồn: trust.verification = null. Ghi tất định (chạy hai lần giống từng byte).
// [2026-12-15 10:48 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 — thêm evidence và failure (Q-ON-6 bước 2–3), cùng bộ dựng:
//   node tools/neuralese-publish.mjs evidence --repo <owner/repo> --dir <clone> [--ref] [--out library/_neuralese/evidence-<tên>.json]
//       phiếu bizcity_verification_run@1 trong ledger/ qua checkRun; giữ ${EVIDENCE_KEEP} phiếu mới nhất mỗi (kind, scope.name); không chép phiếu, context trỏ blob ghim.
//   node tools/neuralese-publish.mjs failure --repo <owner/repo> --dir <clone> [--ref] [--out library/_neuralese/failure-<tên>.json]
//       *.failure-map.json qua schema failure-map; BỎ tệp dưới fixtures/ hay test/ (dữ liệu thử, không phải tri thức). 0 mục ⇒ không ghi tệp.
// Thoát: 0 OK · 1 lỗi dữ liệu · 2 dùng sai.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { ASSET_KINDS, assetItem, checkAssetFile, pickSources } from './lib/neuralese-assets.mjs';
import { canonicalSlug } from './lib/repo-alias.mjs'; // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4

const git = (dir, a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', maxBuffer: 64 << 20 });

/** Dựng tệp từ danh sách {path, text} ở commit sha. Trả { ok, file, skipped } hoặc { ok:false, errors }. */
export function buildAssets(kind, repo, sha, sources) {
  const items = [], skipped = [], ids = new Map();
  for (const { path, text } of sources) {
    const r = assetItem(kind, text.replace(/\r\n/g, '\n'), { repo, sha, path });
    if (!r.ok) { skipped.push(`${path}: ${r.errors.join('; ')}`); continue; }
    if (ids.has(r.item.id)) return { ok: false, errors: [`mã ${r.item.id} trùng giữa ${ids.get(r.item.id)} và ${path}`] };
    ids.set(r.item.id, path); items.push(r.item);
  }
  items.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const file = { schema_version: ASSET_KINDS[kind].schema, repo, source_sha: sha, items };
  const bad = checkAssetFile(kind, file);
  return bad.length ? { ok: false, errors: bad } : { ok: true, file, skipped };
}
export const buildContracts = (repo, sha, sources) => buildAssets('contract', repo, sha, sources);
export function main(argv = process.argv.slice(2)) {
  const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
  const repo = canonicalSlug(opt('--repo', '')), dir = opt('--dir', ''); // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — --repo …/open-backend ghi vào tệp *-open-silk.json, không tệp thứ hai
  const KIND = { contracts: 'contract', evidence: 'evidence', failure: 'failure' }[argv[0]];
  if (!KIND || !/^[\w.-]+\/[\w.-]+$/.test(repo) || !dir) { console.error('dùng: neuralese-publish.mjs contracts|evidence|failure --repo <owner/repo> --dir <thư mục clone> [--ref origin/main] [--out <tệp>]'); return 2; }
  const ref = opt('--ref', 'origin/main'); const d = resolve(dir);
  let sha; try { sha = git(d, ['rev-parse', `${ref}^{commit}`]).trim(); } catch { console.error(`không đọc được ${ref} trong ${d}`); return 2; }
  const want = (p) => !/(^|\/)node_modules\//.test(p) && (KIND === 'contract' ? p.endsWith('.schema.json') : KIND === 'failure' ? p.endsWith('.failure-map.json') : p.startsWith('ledger/') && p.endsWith('.json'));
  const paths = git(d, ['ls-tree', '-r', '--name-only', sha]).split('\n').filter(want).sort();
  const r = buildAssets(KIND, repo, sha, pickSources(KIND, paths.map((path) => ({ path, text: git(d, ['show', `${sha}:${path}`]) }))));
  if (!r.ok) { for (const e of r.errors) console.error(`  ✘ ${e}`); return 1; }
  if (!r.file.items.length) { console.log(`0 mục ${KIND} @ ${sha.slice(0, 7)} — không ghi tệp${r.skipped.length ? `; bỏ qua ${r.skipped.length}:\n  - ${r.skipped.join('\n  - ')}` : ''}`); return 0; }
  const out = resolve(opt('--out', `library/_neuralese/${argv[0]}-${repo.split('/')[1].toLowerCase()}.json`));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(r.file, null, 2) + '\n');
  console.log(`đã ghi ${out}: ${r.file.items.length} mục ${KIND} @ ${sha.slice(0, 7)}${r.skipped.length ? `; bỏ qua ${r.skipped.length}:\n  - ${r.skipped.join('\n  - ')}` : ''}`);
  return 0;
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/neuralese-publish.mjs')) process.exitCode = main();
