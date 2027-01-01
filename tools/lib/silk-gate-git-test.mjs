// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2027-01-01 06:36 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK-GIT — tự kiểm (open-backend PHASE-009 · 64, L-403): PR squash được đếm như PR (không rơi vào "đẩy thẳng"),
//   quyết định Silk chỉ có ở mô tả PR (không nằm trong Git) được gắn mã DECISION_NOT_IN_GIT — vẫn COVERED, không đổi trạng thái (chạy bóng đếm được).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { gate, intake, shadow } from './silk-gate.mjs';

export function gateGitSelfTest(want) {
  const dir = mkdtempSync(join(tmpdir(), 'silk-gate-git-'));
  const run = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const put = (f, t) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t); };
  try {
    run('init', '-q', '-b', 'main'); run('config', 'user.email', 't@example.invalid'); run('config', 'user.name', 't'); run('config', 'core.autocrlf', 'false');
    put('README.md', 'x\n'); run('add', '-A'); run('commit', '-qm', 'base'); run('branch', 'base');
    // PR squash: một commit trên main, tiêu đề kết thúc "(#n)"
    put('modules/x/domain/rules.ts', '1\n'); run('add', '-A'); run('commit', '-qm', 'feat: luật mới (#5)\n\nSilk: NO-OP — chỉ đổi tên hàm, luật giữ nguyên');
    put('modules/x/domain/rules.ts', '2\n'); run('add', '-A'); run('commit', '-qm', 'feat: luật khác (#6)');
    put('modules/y/domain/r.ts', 'x\n'); run('add', '-A'); run('commit', '-qm', 'đẩy thẳng');
    const k = intake(dir, { ref: 'main' });
    want('GG-01 PR squash (tiêu đề "(#n)") được đếm như PR', k.squash === 2 && k.merges === 2 && k.business === 2);
    want('GG-02 squash có dòng Silk trong commit ⇒ COVERED; không có ⇒ vào danh sách thiếu', k.covered === 1 && k.missing.length === 1 && /#6/.test(k.missing[0].subject));
    want('GG-03 squash không bị đếm lại ở "đẩy thẳng"; commit đẩy thẳng thật vẫn báo riêng', k.outside_pr.business_commits === 1);
    run('checkout', '-q', '-b', 'f', 'base'); put('modules/x/domain/rules.ts', '3\n'); run('add', '-A'); run('commit', '-qm', 'feat: x');
    const body = 'Silk: NO-OP — chỉ đổi tên hàm, luật giữ nguyên';
    const g1 = gate(dir, { base: 'base', head: 'f', body });
    want('GG-04 quyết định chỉ ở mô tả PR ⇒ COVERED + DECISION_NOT_IN_GIT', g1.status === 'COVERED' && g1.codes.includes('DECISION_NOT_IN_GIT'));
    run('commit', '-q', '--allow-empty', '-m', 'x\n\n' + body);
    const g2 = gate(dir, { base: 'base', head: 'f', body });
    want('GG-05 quyết định có trong commit ⇒ không gắn DECISION_NOT_IN_GIT', g2.status === 'COVERED' && !g2.codes.includes('DECISION_NOT_IN_GIT'));
    run('checkout', '-q', '-b', 'g', 'base'); put('web/a.css', 'x'); run('add', '-A'); run('commit', '-qm', 'style');
    want('GG-06 không chạm nghiệp vụ ⇒ không gắn mã', !gate(dir, { base: 'base', head: 'g', body }).codes.includes('DECISION_NOT_IN_GIT'));
    const sh = shadow(dir, [{ number: 9, title: 'feat: x', body, headRefName: 'f', baseRefOid: run('rev-parse', 'base'), headRefOid: run('rev-parse', 'f~1') }]);
    want('GG-07 chạy bóng đếm DECISION_NOT_IN_GIT trong by_code', sh.by_code.DECISION_NOT_IN_GIT === 1);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
