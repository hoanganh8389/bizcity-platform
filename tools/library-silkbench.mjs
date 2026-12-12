#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-13 12:46 AM Johnny Chu - Chu Hoàng Anh] LCL — trạng thái SilkBench cho trang benchmark: đếm lượt từ opensilk-benchmarks. Token / chi phí CHỈ công bố khi một nhánh có ≥ 5 lượt đạt (luật của repo đó).
//   node tools/library-silkbench.mjs --repo <dir opensilk-benchmarks> [--ref origin/main] [--write]   # library/_impact/silkbench.json
//   node tools/library-silkbench.mjs --self-test                                                      # SC-SB-0
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/json-schema.mjs';

export const SCHEMA = 'bizcity_silkbench_status@1';
export const NEEDED = 5;
const NAME = /^[A-Za-z0-9][A-Za-z0-9-]{0,59}$/;
const median = (l) => { const s = [...l].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export function summarize(runs) {
  const g = new Map();
  for (const r of runs) {
    const arm = r.experiment?.treatment ?? r.arm; if (!NAME.test(r.task ?? '') || !NAME.test(arm ?? '')) continue;
    const k = `${r.task}\n${arm}`; const x = g.get(k) ?? { task: r.task, arm, runs: 0, passed: [] }; x.runs++; if (r.acceptance?.passed === true) x.passed.push(r); g.set(k, x);
  }
  return [...g.values()].sort((a, b) => a.task.localeCompare(b.task) || a.arm.localeCompare(b.arm)).map((x) => ({ task: x.task, arm: x.arm, runs: x.runs, passed: x.passed.length,
    ...(x.passed.length >= NEEDED ? { median_tokens: Math.round(median(x.passed.map((r) => r.tokens.total_tokens))), median_usd: Math.round(median(x.passed.map((r) => r.cost.ai)) * 1000) / 1000 } : {}) }));
}
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', maxBuffer: 64 << 20 });
function selfTest() {
  const mk = (i, ok = true) => ({ task: 't', arm: 'a', experiment: { treatment: 'LI-0' }, acceptance: { passed: ok }, tokens: { total_tokens: i * 100 }, cost: { ai: i / 10 } });
  const bad = []; const eq = (n, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(`${n}: ${JSON.stringify(a)}`); };
  eq('dưới 5 lượt đạt ⇒ không có số', Object.keys(summarize([1, 2, 3, 4].map((i) => mk(i)))[0]).sort(), ['arm', 'passed', 'runs', 'task']);
  eq('lượt hỏng không tính vào 5', summarize([mk(1), mk(2), mk(3), mk(4), mk(5, false)])[0].median_tokens, undefined);
  eq('đủ 5 ⇒ trung vị', [summarize([1, 2, 3, 4, 50].map((i) => mk(i)))[0].median_tokens, summarize([1, 2, 3, 4, 50].map((i) => mk(i)))[0].median_usd], [300, 0.3]);
  eq('tên lạ bị bỏ', summarize([{ ...mk(1), task: '<x>' }]), []);
  for (const x of bad) console.error(`  ✘ ${x}`); console.log(`SC-SB-0 library-silkbench --self-test — ${bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); return bad.length ? 1 : 0;
}
const argv = process.argv.slice(2); const val = (k, dflt) => { const i = argv.indexOf(`--${k}`); return i < 0 ? dflt : argv[i + 1]; };
if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/library-silkbench.mjs')) {
  if (argv[0] === '--self-test') process.exitCode = selfTest();
  else if (val('repo')) {
    const repo = val('repo'); const ref = val('ref', 'origin/main'); const sha = git(repo, 'rev-parse', ref).trim();
    const files = git(repo, 'ls-tree', '-r', '--name-only', ref, 'results').split('\n').filter((f) => f.endsWith('.json') && !f.endsWith('schema.json'));
    const tasks = summarize(files.map((f) => JSON.parse(git(repo, 'show', `${ref}:${f}`))));
    const out = { schema_version: SCHEMA, repo: 'hoanganh8389/opensilk-benchmarks', source_sha: sha, needed_passing_runs: NEEDED, results: tasks };
    console.log(tasks.map((t) => `${t.task} ${t.arm}: ${t.passed}/${t.runs}`).join('\n'));
    if (argv.includes('--write')) { writeFileSync(join(ROOT, 'library/_impact/silkbench.json'), `${JSON.stringify(out, null, 1)}\n`); console.log('đã ghi library/_impact/silkbench.json'); }
  } else { console.error('lệnh: --repo <dir> [--write] | --self-test'); process.exitCode = 2; }
}
