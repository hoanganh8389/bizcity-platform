#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-11-25 01:48 PM Johnny Chu - Chu Hoàng Anh] STD-9 — bảng việc sinh tự động cho repo bất kỳ (R-STD-DLV-6, bizcity_delivery@1 §3), bản chung của
//   open-ketoan scripts/bang-viec.mjs. Đọc docs/phases/PHASE-*/ (README: ô "Trạng thái"; *CHECKLIST*.md: dòng bảng `| <mã> | … | <ký hiệu> |`)
//   và docs/chuong-trinh/*/ *CHECKLIST*.md. Ký hiệu: ☐ [ ] chưa làm · 🟡 ◐ đang / có mã · ✅ ☑ [x] xong · ⛔ bị chặn · ⏸ 💤 hoãn · ❌ huỷ · ➡ đã chuyển.
//
//   node tools/bang-viec.mjs --repo <thư mục>            # in bảng
//   node tools/bang-viec.mjs --repo <thư mục> --write    # ghi docs/phases/BANG-VIEC.md + bang-viec.json
// [2026-12-10 05:43 PM Johnny Chu - Chu Hoàng Anh] STD-DLV-1.1 — sửa giờ dấu dưới (không sửa dấu cũ): ghi 09:00 PM, giờ thật 05:17 PM (commit 4e903a4)
// [2026-12-10 09:00 PM Johnny Chu - Chu Hoàng Anh] STD-DLV-1.1 — chế độ B (R-STD-DLV-6c…6e): repo có docs/phases/bang-viec.config.json ⇒ bảng theo giữ chỗ
//   (checklist + CLAIMS.md, bảy cột, tất định — không ngày sinh), lõi ở tools/lib/task-board.mjs. Không có tệp cấu hình ⇒ chế độ A như cũ.
//   node tools/bang-viec.mjs --repo <thư mục> --check    # chế độ B: thoát 1 nếu tệp sinh lệch nguồn hoặc nguồn sai khuôn
//   node tools/bang-viec.mjs --self-test                 # chạy hai bộ mẫu ở tools/fixtures/bang-viec/

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBoard, loadConfig, parseAllChecklists, parseClaims, renderJson, renderMd, viecProblems } from './lib/task-board.mjs';

/** Trạng thái ghi ở repo điều phối (vd chương trình OKT: "→ open-setup") — không đếm lại ở đây, chỉ trỏ sang. */
const ELSEWHERE = /→\s*\[?\s*(open-setup|bizcity-open-setup|open-ketoan|bizcity-platform)/u; // [2026-11-25 06:20 PM Johnny Chu - Chu Hoàng Anh] ORDER-3 — thêm bizcity-platform: việc LD-* (phase xuyên repo PHASE-001) ở repo app trỏ về đây
const GROUPS = [
  ['Bị chặn', /⛔/u], ['Huỷ', /❌/u], ['Đã chuyển', /➡/u], ['Hoãn', /⏸|💤/u],
  ['Đang làm / có mã', /🟡|◐/u], ['Xong', /✅|☑|\[x\]/iu], ['Chưa làm', /☐|\[ \]/u],
];
const ORDER = ['Đang làm / có mã', 'Bị chặn', 'Chưa làm', 'Hoãn', 'Xong', 'Huỷ', 'Đã chuyển', 'Theo dõi ở repo khác'];
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
const groupOf = (cell) => GROUPS.find(([, re]) => re.test(cell))?.[0] ?? null;
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s).replace(/\|/g, '\\|');

function phaseDirs(dir) {
  const out = [];
  for (const base of ['docs/phases', 'docs/chuong-trinh']) {
    const b = join(dir, base);
    if (!isDir(b)) continue;
    for (const f of readdirSync(b)) if (isDir(join(b, f)) && (base.endsWith('chuong-trinh') || /^PHASE-/.test(f))) out.push(join(b, f));
  }
  return out;
}

export function collect(dir) {
  const phases = [];
  for (const pd of phaseDirs(dir)) {
    const name = basename(pd);
    const readme = existsSync(join(pd, 'README.md')) ? readFileSync(join(pd, 'README.md'), 'utf8') : '';
    const st = /Trạng thái:?\*{0,2}:?\s*([☐◐☑✅🟡⛔⏸💤❌])/u.exec(readme)?.[1] ?? null;
    const items = [];
    for (const f of readdirSync(pd).filter((x) => /CHECKLIST/i.test(x) && x.endsWith('.md'))) {
      const lines = readFileSync(join(pd, f), 'utf8').split(/\r?\n/);
      lines.forEach((l, i) => {
        const m = /^\|\s*([A-Z][A-Z0-9]*-[A-Z0-9][A-Z0-9-]*)\s*\|(.*)\|\s*$/u.exec(l);
        if (!m) return;
        const cells = m[2].split('|').map((c) => c.trim());
        const away = cells.find((c) => ELSEWHERE.test(c));
        const g = away ? 'Theo dõi ở repo khác' : [...cells].reverse().map(groupOf).find(Boolean);
        if (!g) return;
        items.push({ id: m[1], group: g, text: (cells.find((c) => c.length > 12) ?? cells[0] ?? '').replace(/`/g, ''), file: relative(dir, join(pd, f)).replace(/\\/g, '/'), line: i + 1 });
      });
    }
    phases.push({ name, path: relative(dir, pd).replace(/\\/g, '/'), status: st ? groupOf(st) : null, items });
  }
  return phases;
}

function render(dir, phases) {
  const all = phases.flatMap((p) => p.items.map((it) => ({ ...it, phase: p.name })));
  const count = (arr, g) => arr.filter((x) => x.group === g).length;
  const L = [];
  L.push('# Bảng việc', '');
  L.push('<!-- Tệp sinh tự động bởi bizcity-platform tools/bang-viec.mjs (R-STD-DLV-6) — không sửa tay; đổi trạng thái ở checklist / README của phase rồi sinh lại. -->', '');
  L.push(`> **Tệp sinh tự động — không sửa tay.** Sinh lại: \`node ../bizcity-platform/tools/bang-viec.mjs --repo . --write\` · ngày sinh ${new Date().toISOString().slice(0, 10)}`, '');
  L.push('| Cột | Số việc |', '|---|---|');
  for (const g of ORDER) L.push(`| ${g} | ${count(all, g)} |`);
  L.push(`| **Tổng** | **${all.length}** |`, '');
  const away = all.filter((x) => x.group === 'Theo dõi ở repo khác').length;
  if (away) L.push(`> ${away} việc ghi trạng thái ở **repo điều phối** (một nguồn trạng thái — ví dụ chương trình OKT ở [bizcity-open-setup](https://github.com/hoanganh8389/bizcity-open-setup/blob/main/docs/chuong-trinh/OKT/40-CHECKLIST.md)); bảng này chỉ trỏ sang, không đếm lại.`, '');
  L.push('## Theo phase', '', '| Phase | Trạng thái phase | Xong | Đang / có mã | Bị chặn | Chưa làm | Tổng |', '|---|---|---|---|---|---|---|');
  for (const p of phases) L.push(`| [${p.name}](${p.path.replace(/^docs\/phases\//, '')}/) | ${p.status ?? '—'} | ${count(p.items, 'Xong')} | ${count(p.items, 'Đang làm / có mã')} | ${count(p.items, 'Bị chặn')} | ${count(p.items, 'Chưa làm')} | ${p.items.length} |`);
  for (const g of ['Đang làm / có mã', 'Bị chặn', 'Chưa làm']) {
    const rows = all.filter((x) => x.group === g);
    if (!rows.length) continue;
    L.push('', `## ${g} (${rows.length})`, '', '| Mã | Phase | Việc |', '|---|---|---|');
    for (const r of rows.slice(0, 80)) L.push(`| [${r.id}](${r.file.replace(/^docs\/phases\//, '')}#L${r.line}) | ${r.phase} | ${clip(r.text, 140)} |`);
    if (rows.length > 80) L.push(`| … | | còn ${rows.length - 80} việc — xem checklist của phase |`);
  }
  return L.join('\n') + '\n';
}

export const CONFIG_FILE = 'docs/phases/bang-viec.config.json';

/** Chế độ B: dựng hai tệp sinh từ checklist + CLAIMS.md của repo. Hàm thuần trên đĩa (chỉ đọc). */
export function modeB(dir, cfgJson) {
  const cfg = loadConfig(cfgJson);
  const read = (rel) => { try { return readFileSync(join(dir, rel), 'utf8').replace(/\r\n/g, '\n'); } catch { return null; } };
  const root = cfgJson.phasesDir ?? 'docs/phases';
  const files = (isDir(join(dir, root)) ? readdirSync(join(dir, root), { withFileTypes: true }) : [])
    .filter((d) => d.isDirectory())
    .flatMap((d) => readdirSync(join(dir, root, d.name)).filter((f) => f.endsWith('.md')).map((f) => `${root}/${d.name}/${f}`))
    .filter((f) => cfg.checklist.test(f) || cfg.readme.test(f))
    .sort()
    .map((f) => ({ path: f, text: read(f) }));
  const { items, problems } = parseAllChecklists(files, cfg);
  const claims = parseClaims(read(cfg.claims.file) ?? '', cfg);
  const board = buildBoard(items, claims.rows, cfg);
  const out = { [cfg.out.md]: renderMd(board, cfg), [cfg.out.json]: renderJson(board) };
  const issues = [
    ...problems.map((x) => `${x.file}:${x.line}  ${x.message}`),
    ...claims.problems.map((x) => `${cfg.claims.file}:${x.line ?? ''}  ${x.message}`),
    ...viecProblems(claims.rows, items).map((x) => `${cfg.claims.file}:${x.line}  ${x.message}`),
  ];
  const stale = Object.entries(out).filter(([rel, text]) => read(rel) !== text).map(([rel]) => rel);
  return { cfg, board, out, issues, stale, checklists: files.filter((f) => cfg.checklist.test(f.path)).length, claimRows: claims.rows.length };
}

function runModeB(dir, args) {
  const r = modeB(dir, JSON.parse(readFileSync(join(dir, CONFIG_FILE), 'utf8')));
  const cmd = r.cfg.text.cmd ?? 'node ../bizcity-platform/tools/bang-viec.mjs --repo . --write';
  console.log(`Bảng việc: ${r.board.items.length} việc trong ${r.checklists} checklist · ${r.board.items.filter((x) => x.modules.length).length} việc có phân hệ · ${r.claimRows} dòng giữ chỗ`);
  for (const c of r.board.columns) console.log(`  ${c.label.padEnd(16)} ${String(c.count).padStart(4)}`);
  if (r.issues.length) {
    console.log(`\n${r.issues.length} lỗi khuôn — sửa ở nguồn:`);
    for (const x of r.issues) console.log(`  ✘ ${x}`);
  }
  if (args.includes('--write')) {
    for (const [rel, text] of Object.entries(r.out)) writeFileSync(join(dir, rel), text);
    console.log(`\nĐã ghi ${Object.keys(r.out).join(', ')}.`);
  } else if (args.includes('--check')) {
    if (r.stale.length) { console.log(`\n✘ lệch nguồn: ${r.stale.join(', ')} — chạy ${cmd} rồi commit`); process.exit(1); }
    console.log('\n✔ tệp sinh khớp nguồn');
  } else console.log('\n(không ghi; --write để ghi, --check để kiểm)');
  if (r.issues.length && (args.includes('--check') || args.includes('--write'))) process.exitCode = 1;
}

function selfTest() {
  const fx = join(dirname(fileURLToPath(import.meta.url)), 'fixtures/bang-viec');
  const fails = [];
  const ok = (cond, msg) => { if (!cond) fails.push(msg); };
  // Chế độ B: hai tệp sinh khớp từng byte với tệp mong đợi; sinh hai lần ra cùng kết quả; lỗi khuôn được báo.
  const b = join(fx, 'mode-b');
  const cfgJson = JSON.parse(readFileSync(join(b, CONFIG_FILE), 'utf8'));
  const r1 = modeB(b, cfgJson);
  const r2 = modeB(b, cfgJson);
  ok(r1.stale.length === 0, `chế độ B: lệch tệp mong đợi ${r1.stale.join(', ')}`);
  ok(JSON.stringify(r1.out) === JSON.stringify(r2.out), 'chế độ B: hai lần sinh khác nhau');
  const want = JSON.parse(readFileSync(join(b, 'expect-issues.json'), 'utf8'));
  ok(JSON.stringify(r1.issues) === JSON.stringify(want), `chế độ B: lỗi khuôn khác mong đợi: ${JSON.stringify(r1.issues)}`);
  let threw = false;
  try { loadConfig({}); } catch { threw = true; }
  ok(threw, 'chế độ B: cấu hình thiếu khoá phải ném lỗi');
  // Chế độ A: không có tệp cấu hình ⇒ đọc như cũ.
  const a = join(fx, 'mode-a');
  ok(!existsSync(join(a, CONFIG_FILE)), 'chế độ A: bộ mẫu không được có tệp cấu hình');
  const ph = collect(a);
  const its = ph.flatMap((x) => x.items);
  ok(ph.length === 1 && its.length === 3, `chế độ A: cần 1 phase 3 việc, có ${ph.length} / ${its.length}`);
  ok(its.map((x) => x.group).join(',') === 'Xong,Đang làm / có mã,Chưa làm', `chế độ A: nhóm ${its.map((x) => x.group)}`);
  if (fails.length) { for (const f of fails) console.log(`✘ ${f}`); process.exit(1); }
  console.log('✔ bang-viec --self-test: chế độ A, chế độ B (khớp byte, tất định, lỗi khuôn)');
  process.exit(0);
}

// Nhập làm thư viện (test, công cụ khác) thì không chạy phần dòng lệnh.
const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
const args = process.argv.slice(2);
if (args.includes('--self-test')) selfTest();
const i = args.indexOf('--repo');
if (i < 0 || !args[i + 1]) { console.error('Cần --repo <thư mục>'); process.exit(2); }
const dir = resolve(args[i + 1]);
if (existsSync(join(dir, CONFIG_FILE))) { runModeB(dir, args); } else {
const phases = collect(dir);
if (!phases.length) { console.log('Không có docs/phases/PHASE-* hay docs/chuong-trinh/* — không cần bảng việc.'); process.exit(0); }
const md = render(dir, phases);
if (args.includes('--write')) {
  const cur = join(dir, 'docs/phases/BANG-VIEC.md');
  if (existsSync(cur) && !readFileSync(cur, 'utf8').includes('bizcity-platform tools/bang-viec.mjs') && !args.includes('--force')) {
    console.log('docs/phases/BANG-VIEC.md do công cụ riêng của repo sinh — giữ nguyên (thêm --force nếu chủ repo muốn dùng bản chung)');
    process.exit(0);
  }
  writeFileSync(cur, md);
  writeFileSync(join(dir, 'docs/phases/bang-viec.json'), JSON.stringify({ schema: 'bizcity_task_board@1', generated: new Date().toISOString(), phases }, null, 2) + '\n');
  const n = phases.reduce((a, p) => a + p.items.length, 0);
  console.log(`đã ghi docs/phases/BANG-VIEC.md (${phases.length} phase, ${n} việc)`);
} else process.stdout.write(md);
}
}
