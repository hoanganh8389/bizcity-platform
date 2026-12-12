#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-12 07:01 PM Johnny Chu - Chu Hoàng Anh] MAT-10h — giả lập danh sách repo cộng đồng, mặc định 50 (không mạng, không ghi tệp).
//   node tools/community-scale.mjs [--sizes 50,1000] [--emit <n> <tệp>]    # --emit ghi tệp giả lập để đo phía plugin
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { SCHEMA, admit, checkFile, merge, reuse } from './community-repos.mjs';

const at = '2026-12-12T10:00:00Z';
const meta = (i) => ({ id: i, full_name: `chu-repo-${i}/ung-dung-${i}`, private: false, fork: false, description: 'Ứng dụng quản lý kho và bán hàng cho cửa hàng nhỏ, xây trên OpenSilk. '.repeat(2), license: { spdx_id: 'MIT' }, language: 'TypeScript', topics: ['opensilk', 'business-apps', 'inventory', 'pos', 'crm'], stargazers_count: 3, forks_count: 1, pushed_at: at });
const file = (n) => {
  const seen = Array.from({ length: n }, (_, k) => { const m = meta(k + 1); return { repo_id: m.id, row: admit(m, { schema_version: 'bizcity_open_agent@1', repo: m.full_name, agents: [], share: { public: true, since: at } }, 'a'.repeat(40), at), reached: true }; });
  return { schema_version: SCHEMA, notice: 'giả lập', topic: 'opensilk', repos: merge([], seen, at) };
};
const time = (fn) => { const t = performance.now(); const v = fn(); return [v, Math.round(performance.now() - t)]; };

const emit = process.argv.indexOf('--emit');
if (emit > 0) { writeFileSync(process.argv[emit + 2], `${JSON.stringify(file(Number(process.argv[emit + 1])), null, 1)}\n`); }
else {
  console.log('repo | dựng ms | đọc lại ms | gộp + kiểm ms | tệp KiB | lượt API lần đầu | lượt API khi không đổi | giờ cho lần đầu (5.000 lượt/giờ)');
  const i = process.argv.indexOf('--sizes');
  for (const n of (i < 0 ? '50' : process.argv[i + 1]).split(',').map(Number)) {
    const [f, build] = time(() => file(n));
    const [, again] = time(() => f.repos.map((r) => reuse(r, meta(r.repo_id), at)));
    const [, check] = time(() => { merge(f.repos, [], at); if (checkFile(f).length) throw new Error('tệp giả lập sai'); });
    const search = Math.min(10, Math.ceil(n / 100));
    console.log([n, build, again, check, Math.round(Buffer.byteLength(JSON.stringify(f, null, 1)) / 1024), search + 3 * n, search + n, (Math.ceil(((search + 3 * n) / 5000) * 10) / 10)].join(' | '));
  }
}
