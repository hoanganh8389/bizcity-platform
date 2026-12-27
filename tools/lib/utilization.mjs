// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-13 02:36 AM Johnny Chu - Chu Hoàng Anh] BAS-10 — Framework Utilization: khai thác năng lực lõi ĐÃ CÓ ở bản ghim, đọc từ CAPABILITY-MAP + lượt chạy + package.json.
//   Đây là một phép đọc, không phải điểm Trust: luôn công bố tử / mẫu / lý do loại / số chưa phân loại. Không gọi mạng, không chạy mã của repo được đo.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { diskIo, slotStatus } from './khung.mjs';

const RUN_ID = /\b\d{8}T\d{9}Z-[0-9a-f]{16}\b/g;
// [2026-12-27 10:30 PM Johnny Chu - Chu Hoàng Anh] OBM-G5 — repo lõi đổi tên open-silk → open-backend (chủ 2026-12-27): ghim lõi nhận cả open-core (cũ), open-silk, open-backend; một khuôn dùng chung.
/** URL tệp phát hành lõi: `github.com/hoanganh8389/<open-silk|open-core|open-backend>/releases/download/` (cùng một repo, GitHub chuyển hướng tên cũ). */
export const CORE_RELEASE_RE = /github\.com\/hoanganh8389\/(?:open-silk|open-core|open-backend)\/releases\/download\//;
const PIN = /github\.com\/hoanganh8389\/(?:open-silk|open-core|open-backend)\/releases\/download\/v([^/"]+)\//g;

/** Khoá năng lực để đếm một lần: "(khoa-kebab)" ở cuối tên thắng, không có thì tên đã chuẩn hoá. */
export function capabilityKey(name) {
  const m = /\(([a-z0-9]+(?:[-.][a-z0-9]+)*)\)\s*$/.exec(name); if (m) return m[1];
  return name.toLowerCase().normalize('NFC').replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();
}
/** Các hàng của bảng map: [{ key, name, pin, idx, dec, why, runs }]. Không thấy bảng ⇒ null. */
export function mapRows(md) {
  const lines = md.split(/\r?\n/); const h = lines.findIndex((l) => /^\|\s*Năng lực\s*\|/.test(l)); if (h < 0) return null;
  const cells = (l) => l.split('|').slice(1, -1).map((c) => c.trim()); const head = cells(lines[h]); const at = (n) => head.findIndex((c) => c.startsWith(n));
  const col = { pin: at('Bản ghim'), idx: at('Chỉ mục'), dec: at('Quyết định'), why: at('Lý do'), run: at('Bằng chứng') };
  const out = [];
  for (let i = h + 2; i < lines.length && lines[i].startsWith('|'); i++) {
    const c = cells(lines[i]); if (!c[0] || c[0].startsWith('<vd:')) continue; const g = (k) => (col[k] >= 0 ? c[col[k]] ?? '' : '');
    out.push({ key: capabilityKey(c[0]), name: c[0], pin: g('pin'), idx: g('idx'), dec: g('dec'), why: g('why'), runs: g('run').match(RUN_ID) ?? [], line: i + 1 });
  }
  return out;
}
/** Vì sao một lượt chạy KHÔNG chứng minh được; chứng minh được ⇒ null. `ctx.pin` = bản lõi thật ở package.json. */
export function runProblem(run, ctx) {
  if (!run) return 'không thấy tệp lượt chạy';
  const errs = ctx.checkRun(run); if (errs.length) return `lượt chạy sai khuôn (${errs[0].rule})`;
  if (run.status !== 'PASS') return `lượt chạy ${run.status}`;
  if (run.source?.dirty !== false) return 'lượt chạy trên cây chưa commit';
  if (run.source?.core_version !== ctx.pin) return `lượt chạy ở lõi ${run.source?.core_version ?? '?'}, đang ghim ${ctx.pin}`;
  if (!ctx.isAncestor(run.source.commit)) return 'commit của lượt chạy không nằm trong lịch sử nhánh này';
  return null;
}
/**
 * Hàm thuần. D = năng lực phù hợp và có sẵn ở bản ghim; R = phần của D dùng lại có lượt chạy chứng minh.
 * Hàng "tự viết" (A / B / C) mà chỉ mục báo OK nghĩa là lõi có ⇒ vẫn nằm trong D, không vào R.
 */
export function utilization(rows, ctx) {
  const groups = new Map(); for (const r of rows) groups.set(r.key, [...(groups.get(r.key) ?? []), r]);
  const reused = [], unproven = [], notReused = [], notInCore = [], business = [], excluded = [], unclassified = [], duplicates = [];
  for (const [key, rs] of groups) {
    if (rs.length > 1) duplicates.push({ key, lines: rs.map((r) => r.line) });
    const kinds = new Set(rs.map((r) => (/^NOT_APPLICABLE\b/.test(r.dec) ? 'NA' : (/^(REUSE|ADAPT|A|B|C)\b/.exec(r.dec)?.[1] ?? '?'))));
    const r = rs[0]; const open = rs.some((x) => /\b(BLOCKED|UNKNOWN)\b/.test(`${x.dec} ${x.why} ${x.idx}`));
    if (kinds.has('?') || open) { unclassified.push({ key, why: open ? 'BLOCKED / UNKNOWN' : 'chưa quyết' }); continue; }
    const uses = kinds.has('REUSE') || kinds.has('ADAPT');
    if (kinds.size > 1 && !(kinds.size === 2 && kinds.has('REUSE') && kinds.has('ADAPT'))) { unclassified.push({ key, why: `các hàng cùng khoá quyết khác nhau (${[...kinds].join(', ')})` }); continue; }
    if (kinds.has('NA')) { if (rs.every((x) => x.why)) excluded.push({ key, why: r.why }); else unclassified.push({ key, why: 'NOT_APPLICABLE không có lý do' }); continue; }
    if (uses) {
      const stale = rs.find((x) => x.pin !== ctx.pin); const runs = [...new Set(rs.flatMap((x) => x.runs))];
      const why = !ctx.pin ? 'không đọc được một bản lõi duy nhất ở package.json' : stale ? `map ghi bản ${stale.pin || '(trống)'}, package.json ghim ${ctx.pin}` : !runs.length ? 'chưa có run_id' : null;
      const tries = why ? [] : runs.map((id) => [id, runProblem(ctx.run(id), ctx)]); const ok = tries.find(([, p]) => p === null);
      if (ok) reused.push({ key, run_id: ok[0] }); else unproven.push({ key, why: why ?? tries.map(([id, p]) => `${id}: ${p}`).join('; ') });
      continue;
    }
    if (rs.some((x) => /^OK\b/.test(x.idx))) { notReused.push({ key, decision: r.dec, why: r.why }); continue; }
    (kinds.has('C') ? business : notInCore).push({ key, decision: r.dec, why: r.why });
  }
  const d = reused.length + unproven.length + notReused.length;
  return { pin: ctx.pin, numerator: reused.length, denominator: d, percent: d ? Math.round((1000 * reused.length) / d) / 10 : null, complete: unclassified.length === 0, rows: rows.length, reused, unproven, not_reused: notReused, not_in_core: notInCore, business, excluded, unclassified, duplicates };
}

/** Bản lõi ghim ở các package.json (gốc, apps/, modules/, packages/): đúng một bản ⇒ bản đó, nhiều bản ⇒ null + danh sách. */
export function corePins(dir) {
  const files = [join(dir, 'package.json')]; for (const s of ['apps', 'modules', 'packages']) if (existsSync(join(dir, s))) for (const d of readdirSync(join(dir, s))) files.push(join(dir, s, d, 'package.json'));
  const v = new Set(); for (const f of files) if (existsSync(f)) for (const m of readFileSync(f, 'utf8').matchAll(PIN)) v.add(m[1]);
  return [...v].sort();
}
const git = (dir, args) => { try { return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
export function measureRepo(dir, checkRun) {
  const io = diskIo(dir); const pins = corePins(dir); const { slots } = slotStatus(io); const head = git(dir, ['rev-parse', 'HEAD']);
  const base = { head, pins, slots: Object.fromEntries(slots.map((s) => [s.slot, s.status])) };
  if (!pins.length) return { ...base, status: 'out_of_scope', why: 'không ghim gói @bizcity/* từ bản phát hành open-silk' };
  const map = slots.find((s) => s.slot === 'CAPABILITY-MAP'); const rows = map.paths.length && map.status !== 'missing' ? mapRows(io.read(map.paths[0])) : null;
  if (!rows) return { ...base, status: 'not_measured', why: 'chưa có docs/CAPABILITY-MAP.md đọc được' };
  const ctx = {
    pin: pins.length === 1 ? pins[0] : null, checkRun,
    run: (id) => { const f = join(dir, 'evidence/runs', `${id}.json`); try { const r = JSON.parse(readFileSync(f, 'utf8')); return r.run_id === id ? r : null; } catch { return null; } },
    isAncestor: (sha) => /^[0-9a-f]{40}$/.test(sha ?? '') && git(dir, ['merge-base', '--is-ancestor', sha, 'HEAD']) !== null,
  };
  return { ...base, status: 'measured', map: map.paths[0], ...utilization(rows, ctx) };
}

const pct = (r) => (r.status !== 'measured' ? (r.status === 'out_of_scope' ? 'N/A' : 'chưa đo') : r.denominator ? `${r.numerator} / ${r.denominator} (${r.percent} %)` : 'N/A (mẫu 0)');
export function matrixMarkdown(list) {
  const L = ['| Repo | HEAD | Lõi ghim | Khuôn (ô có / 7) | Dùng lại có bằng chứng / có sẵn phù hợp | Chưa chứng minh | Có ở lõi mà tự viết | Chưa có ở lõi | Nghiệp vụ C | Loại (có lý do) | Chưa phân loại |', '|---|---|---|---|---|---|---|---|---|---|---|'];
  const n = (r, k) => (r.status === 'measured' ? r[k].length : '—');
  for (const r of list) L.push(`| ${r.repo} | ${r.head ? `\`${r.head.slice(0, 8)}\`` : '—'} | ${r.pins.join(', ') || '—'} | ${r.status === 'out_of_scope' ? 'N/A' : Object.values(r.slots).filter((s) => s !== 'missing').length} | ${pct(r)} | ${n(r, 'unproven')} | ${n(r, 'not_reused')} | ${n(r, 'not_in_core')} | ${n(r, 'business')} | ${n(r, 'excluded')} | ${n(r, 'unclassified')} |`);
  return L.join('\n');
}
export function describe(r) {
  const L = [`Khai thác năng lực lõi — ${r.repo}: ${pct(r)}${r.status !== 'measured' ? ` — ${r.why}` : `, lõi ${r.pin ?? r.pins.join(' + ')}, ${r.map}${r.complete ? '' : ' — CHƯA ĐỦ: còn mục chưa phân loại'}`}`];
  if (r.status !== 'measured') return L.join('\n');
  const sec = (t, xs, f) => { if (xs.length) { L.push(`  ${t} (${xs.length})`); for (const x of xs) L.push(`    ${x.key}${f(x)}`); } };
  const why = (x) => (x.why ? ` — ${x.why}` : '');
  sec('dùng lại, có bằng chứng', r.reused, (x) => ` — ${x.run_id}`); sec('dùng lại, CHƯA chứng minh', r.unproven, why); sec('lõi có mà app tự viết', r.not_reused, (x) => ` — ${x.decision}${why(x)}`);
  sec('phù hợp nhưng chưa có ở lõi (A / B)', r.not_in_core, why); sec('nghiệp vụ của app (C)', r.business, why); sec('loại khỏi mẫu số', r.excluded, why); sec('chưa phân loại', r.unclassified, why); sec('nhiều hàng cùng khoá, đếm một lần', r.duplicates, (x) => ` — dòng ${x.lines.join(', ')}`);
  return L.join('\n');
}

/** Tự kiểm: một map đúng, rồi mỗi cách "làm đẹp số" phải không nâng được tỷ lệ. */
export function selfTest() {
  const bad = []; const ID = '20261213T010203004Z-00112233445566aa'; const V = '0.8.0-beta.22'; const SHA = 'a'.repeat(40);
  const run = { run_id: ID, status: 'PASS', source: { commit: SHA, dirty: false, core_version: V } };
  const ctx = (o = {}) => ({ pin: V, checkRun: () => [], run: (id) => (id === ID ? { ...run, ...o.run } : null), isAncestor: (s) => s === SHA, ...o.ctx });
  const H = '| Năng lực | Yêu cầu | Câu tra VI / EN | Bản ghim | Chỉ mục | Tìm thấy | Quyết định | Lý do | PR | Bằng chứng (run_id) |\n|---|---|---|---|---|---|---|---|---|---|\n';
  const row = (o = {}) => { const r = { n: 'chống lặp (idempotency)', v: V, i: 'OK', d: 'REUSE', w: 'đủ', e: ID, ...o }; return `| ${r.n} | | q | ${r.v} | ${r.i} | f | ${r.d} | ${r.w} | | ${r.e} |\n`; };
  const u = (md, o) => utilization(mapRows(H + md), ctx(o)); const two = row() + row({ n: 'chứng từ (documents)' });
  const C = [
    ['hai năng lực có bằng chứng', two, {}, '2/2'],
    ['thiếu run_id', two + row({ n: 'x', e: '' }), {}, '2/3'],
    ['run_id không có tệp', row({ e: '20261213T010203004Z-ffffffffffffffff' }), {}, '0/1'],
    ['lượt chạy FAIL', row(), { run: { status: 'FAIL' } }, '0/1'],
    ['lượt chạy SKIPPED', row(), { run: { status: 'SKIPPED' } }, '0/1'],
    ['cây bẩn', row(), { run: { source: { ...run.source, dirty: true } } }, '0/1'],
    ['lượt chạy ở bản lõi cũ', row(), { run: { source: { ...run.source, core_version: '0.8.0-beta.20' } } }, '0/1'],
    ['commit lạ', row(), { run: { source: { ...run.source, commit: 'b'.repeat(40) } } }, '0/1'],
    ['lượt chạy sai khuôn', row(), { ctx: { checkRun: () => [{ rule: 'R-VR-3' }] } }, '0/1'],
    ['map ghi bản ghim cũ', row({ v: '0.8.0-beta.20' }), {}, '0/1'],
    ['repo ghim nhiều bản lõi', row(), { ctx: { pin: null } }, '0/1'],
    ['cùng khoá hai hàng đếm một lần', row() + row(), {}, '1/1'],
    ['lõi có mà ghi C', two + row({ n: 'y', d: 'C', e: '' }), {}, '2/3'],
    ['lõi có mà ghi B', two + row({ n: 'y', d: 'B', e: '' }), {}, '2/3'],
    ['nghiệp vụ C thật không vào mẫu', two + row({ n: 'y', d: 'C', i: '—', e: '' }), {}, '2/2'],
    ['chưa có ở lõi không vào mẫu', two + row({ n: 'y', d: 'A', i: 'NOT_FOUND', e: '' }), {}, '2/2'],
    ['chỉ có nghiệp vụ C ⇒ N/A', row({ d: 'C', i: '—', e: '' }), {}, '0/0'],
  ];
  for (const [name, md, o, want] of C) { const r = u(md, o); const got = `${r.numerator}/${r.denominator}`; if (got !== want) bad.push(`"${name}": cần ${want}, được ${got}`); }
  if (u(row({ d: 'C', i: '—' })).percent !== null) bad.push('mẫu số 0 phải là N/A, không phải 0 % hay 100 %');
  for (const [name, md] of [['chưa quyết', row({ d: 'chưa quyết' })], ['BLOCKED', row({ w: 'BLOCKED chờ duyệt' })], ['NOT_APPLICABLE không lý do', row({ d: 'NOT_APPLICABLE', w: '' })], ['cùng khoá quyết khác nhau', row() + row({ d: 'C' })]]) { const r = u(md); if (r.complete || r.numerator) bad.push(`"${name}": phải là chưa phân loại và không vào tử số`); }
  if (u(row({ d: 'NOT_APPLICABLE', w: 'app không giữ kho' })).excluded.length !== 1) bad.push('NOT_APPLICABLE có lý do phải được công bố ở mục loại');
  if (mapRows('# không có bảng') !== null) bad.push('map không có bảng phải là null');
  // [2026-12-27 10:30 PM Johnny Chu - Chu Hoàng Anh] OBM-G5 — open-silk, open-backend, open-core cùng được nhận; repo lạ thì không
  const rel = (r) => `https://github.com/${r}/releases/download/v0.9.17/bizcity-platform-0.9.17.tgz`;
  for (const r of ['hoanganh8389/open-silk', 'hoanganh8389/open-backend', 'hoanganh8389/open-core']) if (!CORE_RELEASE_RE.test(rel(r)) || [...rel(r).matchAll(PIN)].map((m) => m[1]).join() !== '0.9.17') bad.push(`ghim lõi ${r} phải được nhận`);
  for (const r of ['someone/open-backend', 'hoanganh8389/open-backend-fork', 'hoanganh8389/open-silky']) if (CORE_RELEASE_RE.test(rel(r)) || [...rel(r).matchAll(PIN)].length) bad.push(`repo lạ ${r} không được nhận là ghim lõi`);
  return { bad, counts: `${C.length + 13} ca khai thác` };
}
