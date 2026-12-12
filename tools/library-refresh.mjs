#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-13 12:10 AM Johnny Chu - Chu Hoàng Anh] LCL — một lệnh làm mới thư viện từ việc người đóng góp đã merge: thẻ @bizcity-use, repo đồng ý, biên nhận. Hẹn giờ được.
//   node tools/library-refresh.mjs --open-silk <dir>              # chạy thử: in việc sẽ làm, không ghi
//   node tools/library-refresh.mjs --open-silk <dir> --apply      # nhánh mới, ghi, ký, npm test, mở PR
//   thêm --merge: gộp PR khi mọi bước đạt (chỉ dùng khi chủ cho chạy không người trông)
// Cần: bản sao sạch của bizcity-platform (chạy trong đó), git credential GitHub, khoá ký ở máy (không có khoá ⇒ dừng).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './lib/json-schema.mjs';

const argv = process.argv.slice(2); const val = (k) => { const i = argv.indexOf(`--${k}`); return i < 0 ? null : argv[i + 1]; };
const apply = argv.includes('--apply'); const silk = val('open-silk');
if (!silk) { console.error('thiếu --open-silk <dir>'); process.exit(2); }
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 << 20, ...opts });
const node = (...a) => { const out = run(process.execPath, a); process.stdout.write(out.split('\n').slice(-3).join('\n')); return out; };
const git = (...a) => run('git', a).trim();
const token = /password=(.*)/.exec(run('git', ['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', stdio: ['pipe', 'pipe', 'ignore'] }))?.[1]?.trim();
if (token) process.env.GITHUB_TOKEN = token;

run('git', ['-C', silk, 'fetch', '-q', 'origin']);
if (!apply) { node('tools/library-use.mjs', 'collect', '--repo', silk); node('tools/community-repos.mjs', 'refresh'); console.log('\n(chạy thử — thêm --apply)'); process.exit(0); }
if (git('status', '--porcelain')) { console.error('cây mã không sạch: dừng'); process.exit(1); }
if (!existsSync(process.env.BIZCITY_LIBRARY_KEY ?? join(homedir(), '.bizcity-keys/library-signing-2026.pem'))) { console.error('máy này không có khoá ký: dừng'); process.exit(1); }
git('fetch', '-q', 'origin'); const branch = `library/refresh-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}`; git('checkout', '-q', '-b', branch, 'origin/main');
node('tools/library-use.mjs', 'collect', '--repo', silk, '--write');
if (val('benchmarks')) { run('git', ['-C', val('benchmarks'), 'fetch', '-q', 'origin']); node('tools/library-silkbench.mjs', '--repo', val('benchmarks'), '--write'); }
node('tools/community-repos.mjs', 'refresh', '--write'); node('tools/community-receipts.mjs', 'refresh', '--write');
node('tools/library-agent.mjs', 'build', '--write'); node('tools/library-impact.mjs', 'build', '--write');
// chỉ đổi giờ quan sát / giờ đẩy mã thì không đáng một thế hệ mới
const real = git('diff', '-U0', '--', 'library').split('\n').filter((l) => /^[+-](?![+-])/.test(l) && !/"(observed_at|pushed_at)"/.test(l));
if (!real.length) { git('checkout', '-q', '--', 'library'); git('checkout', '-q', '--detach', 'origin/main'); git('branch', '-q', '-D', branch); console.log('\nkhông có gì mới'); process.exit(0); }
git('add', '-A', 'library'); git('commit', '-q', '-m', 'library: làm mới từ việc đã merge');
node('tools/library-activity.mjs', 'publish-library', '--write'); git('add', '-A', 'library'); git('commit', '-q', '-m', 'library: thế hệ mới');
run('npm', ['test'], { shell: process.platform === 'win32' }); node('tools/standard-check.mjs');
git('push', '-q', '-u', 'origin', branch);
const api = async (method, path, body) => { const r = await fetch(`https://api.github.com/repos/hoanganh8389/bizcity-platform${path}`, { method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'library-refresh' }, body: body && JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${j.message ?? ''}`); return j; };
const pr = await api('POST', '/pulls', { head: branch, base: 'main', title: 'library: làm mới từ việc đã merge', body: 'Sinh bởi `tools/library-refresh.mjs`: thẻ @bizcity-use, repo đồng ý, biên nhận. `npm test` và `standard-check` đạt.' });
console.log(`PR #${pr.number} ${pr.html_url}`);
if (argv.includes('--merge')) { await new Promise((r) => setTimeout(r, 8000)); const m = await api('PUT', `/pulls/${pr.number}/merge`, {}); console.log(`đã gộp: ${m.merged}`); }
git('checkout', '-q', '--detach', 'origin/main');
