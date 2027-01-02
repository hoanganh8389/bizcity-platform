// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2027-01-01 06:19 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK-LANES — tự kiểm việc cha / con của intake (open-backend PHASE-009 · 64, L-401): repo giả lập, chủ yếu CA ÂM —
//   việc con không đóng, cha đóng mà bỏ sót con, mồ côi, lệch tổ tiên, biên nhận đóng sai ref / sai bản công cụ, test chưa chạy / hỏng, lỗi không có trong sổ,
//   hai agent mở cùng một lỗi, biên nhận cũ (không có trường lane) vẫn nguyên. Chạy: node tools/silk.mjs lanes --self-test
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { intakeStart, receiptPath } from './silk-intake-record.mjs';
import { closePath, intakeClose, lanes, LANES_SCHEMA } from './silk-lanes.mjs';
import { gate, mergeLaneStatus } from './silk-gate.mjs';

const PIN = 'a'.repeat(40);
const LEDGER = '# Sổ\n\n| Mã | Loại | Triệu chứng | Nguyên nhân | Đã làm | Cách phòng | Trạng thái |\n|---|---|---|---|---|---|---|\n| L-7 | QT · P0 | x | y | z | w | mở |\n';

function lab(root, origin = 'https://github.com/o/app.git') {
  const repo = join(root, 'app');
  mkdirSync(repo, { recursive: true });
  const run = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  run('init', '-q', '-b', 'main'); run('config', 'user.email', 't@example.invalid'); run('config', 'user.name', 't'); run('config', 'core.autocrlf', 'false');
  run('remote', 'add', 'origin', origin);
  const put = (f, t) => { mkdirSync(dirname(join(repo, f)), { recursive: true }); writeFileSync(join(repo, f), t); };
  const commit = (m) => { run('add', '-A'); run('commit', '-q', '--allow-empty', '-m', m); return run('rev-parse', 'HEAD'); };
  put('README.md', 'x\n'); put('src/a.ts', 'export const a = 1;\n'); put('docs/LOI-DA-GAP.md', LEDGER);
  commit('base'); run('branch', 'base');
  const start = (task, o = {}) => { const r = intakeStart(repo, { task, ref: `NT-${task}`, target: 'main', query: 'chuyển hàng', decision: 'NO-OP', ...o }); commit(`intake: ${task}`); return r; };
  const code = (tag) => { put('src/a.ts', `export const a = ${JSON.stringify(tag)};\n`); return commit(`code ${tag}`); };
  const close = (task, o = {}) => { const r = intakeClose(repo, { task, outcome: 'DONE', tests: [{ command: 'node --test', exit: 0 }], platform_commit: PIN, ...o }); commit(`close: ${task}`); return r; };
  return { repo, run, put, commit, start, code, close };
}

/** `want(name, ok)` như các bộ tự kiểm khác của silk.mjs. */
export function lanesSelfTest(want) {
  const root = mkdtempSync(join(tmpdir(), 'silk-lanes-'));
  const codes = (r) => r.problems.map((p) => p.code);
  try {
    // 0. [2027-01-01 06:35 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK-LANES — gộp trạng thái: trạng thái lạ ⇒ UNKNOWN (không RANK[-1] = undefined)
    want('LN-28 gộp trạng thái: lane lạ ⇒ UNKNOWN; lane thắng COVERED; NO_TASKS / PASS giữ trạng thái cổng; INVALID của cổng vẫn thắng',
      mergeLaneStatus('COVERED', 'WEIRD') === 'UNKNOWN' && mergeLaneStatus('NOT_BUSINESS', undefined) === 'UNKNOWN' && mergeLaneStatus('COVERED', 'MISSING') === 'MISSING'
      && mergeLaneStatus('COVERED', 'PASS') === 'COVERED' && mergeLaneStatus('MISSING', 'NO_TASKS') === 'MISSING' && mergeLaneStatus('INVALID', 'UNKNOWN') === 'INVALID' && mergeLaneStatus('WEIRD', 'PASS') === 'UNKNOWN');
    // [2027-01-01 07:05 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK-LANES — khối AGENTS dùng chung dạy agent con dùng cơ chế (không cần prompt tay): start --parent, close, lanes, dòng Silk nằm trong commit
    {
      const tpl = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'templates', 'loi-truoc', 'AGENTS-khoi.md'), 'utf8');
      want('LN-29 khối AGENTS dạy việc cha / con: intake.start --parent, intake.close (kèm --test có mã thoát, --failure mã sổ), silk.lanes trước khi mở PR, dòng Silk trong commit',
        /intake\.start[^\n]*--parent/.test(tpl) && /intake\.close[^\n]*--test/.test(tpl) && /intake\.close[^\n]*--failure/.test(tpl) && /silk\.lanes/.test(tpl) && /DECISION_NOT_IN_GIT|trong commit/.test(tpl)
        // phạm vi: chỉ áp khi có việc con; PR một agent không có luật chặn mới
        && /Chỉ khi việc được chia cho agent con/.test(tpl) && /PR một agent không có thêm bước hay luật chặn/.test(tpl) && /mở PR có việc con \(biên nhận intake mang `--parent`\)/.test(tpl));
    }
    // 1. Biên nhận cũ (không có trường lane, không có con) giữ nguyên từng byte và không bị đòi biên nhận đóng
    {
      const L = lab(join(root, 'old'));
      L.start('OLD-1'); L.code('old');
      const raw = readFileSync(join(L.repo, receiptPath('OLD-1')), 'utf8');
      const r = lanes(L.repo, { base: 'base' });
      want('LN-01 biên nhận cũ không có khoá lane; lanes ĐẠT, không đòi đóng', !/"lane"/.test(raw) && r.status === 'PASS' && r.schema_version === LANES_SCHEMA && r.tasks.length === 1);
      want('LN-02 biên nhận cũ + gate: không đổi trạng thái gate (không có tín hiệu ⇒ NOT_BUSINESS)', gate(L.repo, { base: 'base' }).status === 'NOT_BUSINESS');
    }
    // 2. Cha + hai con (một con có cháu): mọi việc đóng ⇒ ĐẠT, tổ tiên đúng, cha tự ghi danh sách con
    {
      const L = lab(join(root, 'tree'));
      L.start('P', { lane: 'OB-L5', owner: 'gh:parent' });
      L.start('P.a', { parent: 'P', lane: 'A' }); L.code('a');
      L.start('P.a.1', { parent: 'P.a', lane: 'A' }); L.code('a1');
      L.close('P.a.1', { failures: [{ ref: 'o/app:L-7', disposition: 'linked' }] });
      L.close('P.a', { assets: [{ id: 'retail.line-money', decision: 'REUSE' }] });
      L.start('P.b', { parent: 'P', lane: 'B' }); L.code('b'); L.close('P.b', { outcome: 'NO-OP', reason: 'chỉ đổi tên biến, luật giữ nguyên' });
      const pc = L.close('P');
      const rec = JSON.parse(readFileSync(join(L.repo, receiptPath('P.a.1')), 'utf8'));
      const r = lanes(L.repo, { base: 'base', platform_commit: PIN });
      want('LN-03 con mang cha + tổ tiên đầy đủ', rec.lane.parent_task_id === 'P.a' && rec.lane.ancestry.join('>') === 'P>P.a');
      want('LN-04 cha đóng ghi đủ con trực tiếp', pc.receipt.children.join() === 'P.a,P.b');
      want('LN-05 cây đủ, mọi việc đóng ⇒ ĐẠT; đếm con và con đã đóng', r.status === 'PASS' && r.counts.tasks === 4 && r.counts.children === 3 && r.counts.children_closed === 3);
      // SG04: tiến trình mới (không có trí nhớ) dựng lại quyết định / lỗi / test từ biên nhận trong Git
      const again = lanes(L.repo, { base: 'base' });
      const a1 = again.tasks.find((t) => t.task_id === 'P.a.1');
      want('LN-06 dựng lại từ Git: quyết định, lỗi, test của việc cháu', a1.close.failures[0].ref === 'o/app:L-7' && a1.close.tests[0].exit === 0 && again.tasks.find((t) => t.task_id === 'P.a').close.assets[0].id === 'retail.line-money');
      // Nhánh con chưa đóng: việc con mới sau khi cha đã đóng ⇒ cha bỏ sót
      L.start('P.c', { parent: 'P', lane: 'C' }); L.code('c');
      const r2 = lanes(L.repo, { base: 'base' });
      want('LN-07 con không có biên nhận đóng ⇒ MISSING (CHILD_OPEN)', r2.status === 'MISSING' && codes(r2).includes('CHILD_OPEN'));
      want('LN-08 con sinh sau khi cha đóng ⇒ cha bỏ sót (PARENT_MISSED_CHILD)', codes(r2).includes('PARENT_MISSED_CHILD'));
      const g = gate(L.repo, { base: 'base', body: 'Silk: NO-OP — chỉ đổi tên biến, luật giữ nguyên' });
      want('LN-09 gate: mô tả PR hợp lệ không che được con thiếu biên nhận ⇒ MISSING, không COVERED', g.status === 'MISSING' && g.lanes?.status === 'MISSING');
    }
    // 3. Mồ côi, lệch tổ tiên, cha không có
    {
      const L = lab(join(root, 'orphan'));
      let refused = false;
      try { intakeStart(L.repo, { task: 'X.1', ref: 'NT', target: 'main', query: 'q', decision: 'NO-OP', parent: 'X' }); } catch { refused = true; }
      want('LN-10 start với cha chưa có biên nhận ⇒ từ chối', refused);
      L.start('R', { lane: 'R' }); L.start('R.1', { parent: 'R' });
      const f = join(L.repo, receiptPath('R.1')); const j = JSON.parse(readFileSync(f, 'utf8'));
      j.lane.ancestry = ['Q', 'R']; writeFileSync(f, JSON.stringify(j, null, 2) + '\n'); L.commit('sửa tay tổ tiên');
      L.put(receiptPath('Z.1'), JSON.stringify({ ...j, task_id: 'Z.1', lane: { parent_task_id: 'Z', ancestry: ['Z'] } }, null, 2) + '\n'); L.commit('mồ côi');
      const r = lanes(L.repo, { base: 'base' });
      want('LN-11 tổ tiên sửa tay ⇒ INVALID (ANCESTRY_MISMATCH)', r.status === 'INVALID' && codes(r).includes('ANCESTRY_MISMATCH'));
      want('LN-12 cha không tồn tại ⇒ INVALID (ORPHAN)', codes(r).includes('ORPHAN'));
      L.put(closePath('NOPE'), JSON.stringify({ schema_version: 'bizcity_task_close@1', task_id: 'NOPE', outcome: 'DONE' }) + '\n'); L.commit('đóng không có mở');
      want('LN-13 biên nhận đóng không có biên nhận mở ⇒ INVALID (CLOSE_WITHOUT_START)', codes(lanes(L.repo, { base: 'base' })).includes('CLOSE_WITHOUT_START'));
    }
    // 4. Bằng chứng giả / cũ (SG09)
    {
      const L = lab(join(root, 'fake'));
      L.start('F', { lane: 'F' }); L.code('f');
      let bad = 0;
      for (const o of [{ tests: [{ command: 'node --test' }] }, { outcome: 'NO-OP', reason: 'x' }, { failures: [{ ref: 'L-7', disposition: 'linked' }] }, { failures: [{ ref: 'o/app:L-7', disposition: 'fixed-ish' }] }, { outcome: 'MAYBE' }]) {
        try { intakeClose(L.repo, { task: 'F', ...o }); } catch { bad += 1; }
      }
      want('LN-14 đóng với test không có mã thoát / NO-OP không lý do / mã lỗi sai khuôn / trạng thái lạ ⇒ từ chối', bad === 5);
      L.close('F', { tests: [{ command: 'node --test', exit: 1 }] });
      want('LN-15 DONE mà test thoát 1 ⇒ INVALID (TEST_FAILED)', codes(lanes(L.repo, { base: 'base' })).includes('TEST_FAILED'));
      L.close('F', { platform_commit: 'b'.repeat(40) });
      want('LN-16 biên nhận ghi bản công cụ khác ghim ⇒ INVALID (TOOL_PIN_MISMATCH)', codes(lanes(L.repo, { base: 'base', platform_commit: PIN })).includes('TOOL_PIN_MISMATCH'));
      L.close('F', { platform_commit: 'unknown' });
      const u = lanes(L.repo, { base: 'base', platform_commit: PIN });
      want('LN-17 biên nhận không biết bản công cụ khi cổng đòi ghim ⇒ UNKNOWN, không ĐẠT', u.status === 'UNKNOWN' && codes(u).includes('TOOL_PIN_UNKNOWN'));
      L.close('F');
      const cf = join(L.repo, closePath('F')); const c = JSON.parse(readFileSync(cf, 'utf8'));
      c.head_sha = 'c'.repeat(40); writeFileSync(cf, JSON.stringify(c, null, 2) + '\n'); L.commit('ref giả');
      want('LN-18 biên nhận đóng trỏ commit không thuộc lịch sử ⇒ INVALID (CLOSE_WRONG_REF)', codes(lanes(L.repo, { base: 'base' })).includes('CLOSE_WRONG_REF'));
      L.close('F', { failures: [{ ref: 'o/app:L-99', disposition: 'linked' }] });
      want('LN-19 lỗi không có trong sổ của repo ⇒ INVALID (FAILURE_NOT_IN_LEDGER)', codes(lanes(L.repo, { base: 'base' })).includes('FAILURE_NOT_IN_LEDGER'));
      L.close('F', { failures: [{ ref: 'o/other:L-3', disposition: 'linked' }] });
      const x = lanes(L.repo, { base: 'base' });
      want('LN-20 lỗi ở repo khác không có bản để đọc ⇒ UNKNOWN (FAILURE_UNRESOLVED)', x.status === 'UNKNOWN' && codes(x).includes('FAILURE_UNRESOLVED'));
      const other = join(root, 'other'); mkdirSync(other, { recursive: true }); writeFileSync(join(other, 'LOI-DA-GAP.md'), LEDGER.replace('L-7', 'L-3'));
      mkdirSync(join(other, 'docs'), { recursive: true }); writeFileSync(join(other, 'docs', 'LOI-DA-GAP.md'), LEDGER.replace('L-7', 'L-3'));
      want('LN-21 có bản repo kia (--with) ⇒ giải được', lanes(L.repo, { base: 'base', with: { 'o/other': other } }).status === 'PASS');
      L.close('F', { outcome: 'BLOCKED', reason: 'chờ chủ duyệt đường nghiệp vụ' });
      const bl = lanes(L.repo, { base: 'base' });
      want('LN-22 việc đóng ở trạng thái BLOCKED ⇒ UNKNOWN (TASK_BLOCKED), không ĐẠT', bl.status === 'UNKNOWN' && codes(bl).includes('TASK_BLOCKED'));
    }
    // 5. Hai agent ghi song song (SG13): tệp riêng mỗi việc, gộp nhánh không mất gì; cùng lỗi mở hai lần chỉ đếm một; cùng CREATE một sợi ⇒ INVALID
    {
      const L = lab(join(root, 'par'));
      L.start('M', { lane: 'M' });
      L.run('checkout', '-q', '-b', 'one'); L.start('M.1', { parent: 'M' }); L.close('M.1', { failures: [{ ref: 'o/app:L-7', disposition: 'opened' }], assets: [{ id: 'retail.x', decision: 'CREATE' }] });
      L.run('checkout', '-q', 'main'); L.run('checkout', '-q', '-b', 'two'); L.start('M.2', { parent: 'M' }); L.close('M.2', { failures: [{ ref: 'o/app:L-7', disposition: 'opened' }], assets: [{ id: 'retail.x', decision: 'CREATE' }] });
      L.run('checkout', '-q', 'main'); L.run('merge', '-q', '--no-edit', 'one'); L.run('merge', '-q', '--no-edit', 'two');
      L.close('M');
      const r = lanes(L.repo, { base: 'base' });
      want('LN-23 hai nhánh ghi song song ⇒ cả hai việc con còn (không mất biên nhận nào)', r.tasks.filter((t) => t.task_id.startsWith('M.')).length === 2);
      want('LN-24 cùng một lỗi hai agent cùng "opened" ⇒ đếm một lỗi duy nhất, nêu DUPLICATE_FAILURE_OPEN', r.counts.failures_unique === 1 && r.warnings.some((w) => w.code === 'DUPLICATE_FAILURE_OPEN'));
      want('LN-25 hai việc cùng CREATE một sợi ⇒ INVALID (DUPLICATE_CREATE)', codes(r).includes('DUPLICATE_CREATE'));
    }
    // 6. Phạm vi: --require-close đòi đóng cả việc gốc kiểu cũ (dùng ở phạm vi phát hành / thí điểm)
    {
      const L = lab(join(root, 'strict'));
      L.start('S'); L.code('s');
      const r = lanes(L.repo, { base: 'base', require_close: true });
      want('LN-26 --require-close: việc gốc chưa đóng ⇒ MISSING', r.status === 'MISSING' && codes(r).includes('CHILD_OPEN'));
      const none = lanes(L.repo, { base: 'HEAD' });
      want('LN-27 không có việc nào trong phạm vi ⇒ NO_TASKS (không tự thành ĐẠT)', none.status === 'NO_TASKS');
    }
    // 7. [2027-01-02 07:41 PM Johnny Chu - Chu Hoàng Anh] OB-L5 L-409 — tên repo mới (open-backend) trong mã lỗi là cùng repo với khoá chuẩn (open-silk):
    //    đọc đúng sổ của chính repo, đếm một lỗi cho hai tên, --with nhận tên nào cũng được
    {
      const L = lab(join(root, 'alias'), 'https://github.com/hoanganh8389/open-backend.git');
      L.start('A', { lane: 'A' });
      L.start('A.1', { parent: 'A' }); L.close('A.1', { failures: [{ ref: 'hoanganh8389/open-backend:L-7', disposition: 'opened' }] });
      L.start('A.2', { parent: 'A' }); L.close('A.2', { failures: [{ ref: 'hoanganh8389/open-silk:L-7', disposition: 'opened' }] });
      L.close('A');
      const r = lanes(L.repo, { base: 'base' });
      want('LN-30 mã lỗi ghi tên mới open-backend của chính repo ⇒ đọc sổ của repo, không UNKNOWN (FAILURE_UNRESOLVED)', r.status === 'PASS' && !codes(r).includes('FAILURE_UNRESOLVED'));
      want('LN-31 open-backend:L-7 và open-silk:L-7 là một lỗi ⇒ đếm một, nêu DUPLICATE_FAILURE_OPEN', r.counts.failures_unique === 1 && r.warnings.some((w) => w.code === 'DUPLICATE_FAILURE_OPEN'));
      L.close('A.1', { failures: [{ ref: 'hoanganh8389/open-backend:L-99', disposition: 'linked' }] });
      want('LN-32 tên mới, mã không có trong sổ ⇒ INVALID (FAILURE_NOT_IN_LEDGER), không UNKNOWN', codes(lanes(L.repo, { base: 'base' })).includes('FAILURE_NOT_IN_LEDGER'));
      const ob = lab(join(root, 'alias-other'));
      const other = join(root, 'alias-ledger'); mkdirSync(join(other, 'docs'), { recursive: true }); writeFileSync(join(other, 'docs', 'LOI-DA-GAP.md'), LEDGER.replace('L-7', 'L-3'));
      ob.start('B'); ob.close('B', { failures: [{ ref: 'hoanganh8389/open-backend:L-3', disposition: 'linked' }] });
      want('LN-33 repo khác: --with khai bằng khoá chuẩn vẫn giải được mã ghi tên mới', lanes(ob.repo, { base: 'base', with: { 'hoanganh8389/open-silk': other } }).status === 'PASS');
    }
  } finally { rmSync(root, { recursive: true, force: true }); }
}
