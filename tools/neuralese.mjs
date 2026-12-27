#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-15 05:34 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08b — một cửa Open Neuralese cho tài sản DẠNG TỆP (open_neuralese@1).
//   node tools/neuralese.mjs project <tệp> --repo <dir> [--level card|essence|context] [--budget N]
//       .silk.md ⇒ projectSilk (business-silk); thêm --as workflow ⇒ khung nhìn mục ## Luồng (ON-08d) · JSON có "schema": bizcity_verification_run@1 ⇒ evidence · bizcity_failure_map@1 ⇒ failure-knowledge
//   node tools/neuralese.mjs --self-test
//   Symbol (function / contract): node tools/library-agent.mjs project <id> --release <bản>. Sợi theo id: node tools/silk.mjs project <id> --repo <dir>.
// Thoát: 0 OK · 1 INVALID / UNSUPPORTED / NOT_FOUND · 2 dùng sai · 3 BUDGET_TOO_SMALL. Chỉ đọc tệp được chỉ, không gọi mạng.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { projectSilk, projectWorkflow } from './lib/silk-neuralese.mjs';
import { assetsSelfTest, projectFile } from './lib/neuralese-assets.mjs';
import { canonicalSlug } from './lib/repo-alias.mjs'; // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4

const git = (dir, a) => { try { return execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const repoSlug = (dir) => { const u = git(dir, ['remote', 'get-url', 'origin']); const m = /github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(u); return m ? canonicalSlug(m[1]) : null; }; // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — remote open-backend ⇒ khoá chuẩn

export function main(argv = process.argv.slice(2)) {
  const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
  if (argv.includes('--self-test')) {
    const bad = []; assetsSelfTest((name, ok) => { if (!ok) bad.push(name); });
    for (const b of bad) console.error(`  ✘ ${b}`);
    console.log(`neuralese --self-test — ${bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); return bad.length ? 1 : 0;
  }
  if (argv[0] !== 'project' || !argv[1]) { console.error('dùng: neuralese.mjs project <tệp> --repo <dir> [--level card|essence|context] [--budget N] | --self-test'); return 2; }
  const dir = resolve(opt('--repo', '.'));
  const file = isAbsolute(argv[1]) ? argv[1] : join(dir, argv[1]);
  if (!existsSync(file)) { console.log(JSON.stringify({ status: 'NOT_FOUND', file: argv[1] })); return 1; }
  const path = relative(dir, file).replace(/\\/g, '/');
  if (path.startsWith('..')) { console.error('tệp phải nằm trong --repo'); return 2; }
  const text = readFileSync(file, 'utf8');
  const docCommit = git(dir, ['log', '-1', '--format=%H', '--', path]) || null;
  const o = { repo: repoSlug(dir), path, docCommit, level: opt('--level', 'essence'), budget: opt('--budget', null) };
  // [2026-12-15 05:55 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08d — --as workflow: khung nhìn mục Luồng của sợi
  const as = opt('--as', null);
  if (as && !(as === 'workflow' && path.endsWith('.silk.md'))) { console.error('--as chỉ nhận workflow, và chỉ cho tệp .silk.md'); return 2; }
  const r = path.endsWith('.silk.md') ? (as === 'workflow' ? projectWorkflow(text, o) : projectSilk(text, o)) : projectFile(text, o);
  if (!r) { console.log(JSON.stringify({ status: 'UNSUPPORTED', file: path, hint: 'chưa có adapter cho loại tệp này (ON-08)' })); return 1; }
  console.log(JSON.stringify(r, null, 2));
  return r.status === 'OK' ? 0 : r.status === 'BUDGET_TOO_SMALL' ? 3 : 1;
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/neuralese.mjs')) process.exitCode = main();
