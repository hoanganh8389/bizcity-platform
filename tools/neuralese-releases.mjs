#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-15 08:00 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-10 — công bố loại `framework` của Open Neuralese cho Open Library.
//   node tools/neuralese-releases.mjs publish --repo <owner/repo> [--out library/_neuralese/frameworks-<tên>.json] [--from <thư mục>]
//       Lấy release-manifest.json của MỌI bản phát hành ỔN ĐỊNH (không phải prerelease) bằng `gh`, hoặc đọc từ --from (tệp <tag>.json), chiếu từng bản
//       bằng frameworkItem rồi ghi open_neuralese_frameworks@1. Thư viện chỉ chép lời khai của repo nguồn: không tải .tgz, không kiểm sha256 gói
//       (đó là việc của open-silk tools/ban-phat-hanh.mjs), trust.verification = null.
//   node tools/neuralese-releases.mjs --self-test
// Thoát: 0 OK · 1 lỗi dữ liệu · 2 dùng sai. Cần `gh` đã đăng nhập khi không có --from.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { checkFrameworks, FRAMEWORKS_SCHEMA, frameworkItem } from './lib/neuralese-assets.mjs';
import { canonicalSlug } from './lib/repo-alias.mjs'; // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4

const semver = (v) => v.split('.').map(Number);
const newer = (a, b) => { const x = semver(a.version), y = semver(b.version); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };

/** Dựng tệp từ danh sách {tag, text}. Tất định: sắp bản mới trước; bản lỗi ⇒ dừng (không công bố nửa vời). */
export function buildFrameworks(repo, releases) {
  const items = [], errors = [];
  for (const { tag, text } of releases) {
    const r = frameworkItem(text, { repo, tag });
    if (r.ok) items.push(r.item); else errors.push(`${tag}: ${r.errors.join('; ')}`);
  }
  if (errors.length) return { ok: false, errors };
  items.sort(newer);
  const out = { schema_version: FRAMEWORKS_SCHEMA, repo, items };
  const bad = checkFrameworks(out);
  return bad.length ? { ok: false, errors: bad } : { ok: true, file: out };
}

function fromGh(repo) {
  const gh = (a) => execFileSync('gh', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const tags = JSON.parse(gh(['release', 'list', '-R', repo, '--limit', '200', '--json', 'tagName,isPrerelease'])).filter((r) => !r.isPrerelease).map((r) => r.tagName);
  const dir = mkdtempSync(join(tmpdir(), 'neuralese-rel-'));
  const out = [], skipped = [];
  try {
    for (const tag of tags) {
      try { gh(['release', 'download', tag, '-R', repo, '-p', 'release-manifest.json', '-D', dir, '--clobber']); out.push({ tag, text: readFileSync(join(dir, 'release-manifest.json'), 'utf8') }); rmSync(join(dir, 'release-manifest.json')); }
      catch { skipped.push(tag); }
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  return { releases: out, skipped };
}

export function main(argv = process.argv.slice(2)) {
  const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
  if (argv.includes('--self-test')) return 0;
  if (argv[0] !== 'publish' || !/^[\w.-]+\/[\w.-]+$/.test(opt('--repo', ''))) { console.error('dùng: neuralese-releases.mjs publish --repo <owner/repo> [--out <tệp>] [--from <thư mục có <tag>.json>]'); return 2; }
  const repo = canonicalSlug(opt('--repo')); // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — frameworks-open-silk.json dù gọi bằng open-backend
  let releases, skipped = [];
  const from = opt('--from', null);
  if (from) releases = readdirSync(resolve(from)).filter((f) => /^v\d.*\.json$/.test(f)).map((f) => ({ tag: f.replace(/\.json$/, ''), text: readFileSync(join(resolve(from), f), 'utf8') }));
  else ({ releases, skipped } = fromGh(repo));
  const r = buildFrameworks(repo, releases);
  if (!r.ok) { for (const e of r.errors) console.error(`  ✘ ${e}`); return 1; }
  const out = resolve(opt('--out', `library/_neuralese/frameworks-${repo.split('/')[1].toLowerCase()}.json`));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(r.file, null, 2) + '\n');
  console.log(`đã ghi ${out}: ${r.file.items.length} bản ổn định (${r.file.items.map((i) => i.version).join(', ')})${skipped.length ? `; bỏ qua ${skipped.join(', ')} (không có release-manifest.json)` : ''}`);
  return 0;
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/neuralese-releases.mjs')) process.exitCode = main();
