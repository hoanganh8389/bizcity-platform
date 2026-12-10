#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-10 05:54 PM Johnny Chu - Chu Hoàng Anh] STD-1 — bản chung cột "Tiến độ" của bảng phase (open-ketoan scripts/tien-do-phase.mjs, PHASE-046 S046-9h-2b, Q046-20 = b).
//   Mọi đường, khuôn, lệnh chấm ở cấu hình của repo (docs/phases/tien-do.config.json) — không chữ nghiệp vụ ở đây.
/**
 * Cột Tiến độ của bảng phase = trung bình tiến độ các việc lộ trình mà README của phase khai ở dòng đánh dấu; tiến độ từng việc
 * đọc ở bảng điểm (JSON) do lệnh chấm của repo ghi. Phase không khai việc nào ⇒ ô trống mặc định (vd "—").
 *
 *   node tools/tien-do-phase.mjs --repo <thư mục>            # chạy lệnh chấm, in bảng cũ → mới, không ghi
 *   node tools/tien-do-phase.mjs --repo <thư mục> --write    # ghi cột
 *   node tools/tien-do-phase.mjs --repo <thư mục> --no-run   # dùng bảng điểm đang có, không chạy lệnh chấm
 *   node tools/tien-do-phase.mjs --self-test
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CONFIG_FILE = 'docs/phases/tien-do.config.json';

/** Nạp cấu hình: biên dịch regex, kiểm khoá bắt buộc. */
export function loadConfig(c) {
  for (const k of ['readme', 'phasesDir', 'phaseDir', 'marker', 'taskId', 'row', 'cells', 'column', 'scoreboard']) if (c?.[k] == null) throw new Error(`${CONFIG_FILE} thiếu khoá "${k}"`);
  return {
    ...c,
    phaseDirRe: new RegExp(c.phaseDir),
    markerRe: new RegExp(c.marker, 'm'),
    taskIdRe: new RegExp(c.taskId, 'g'),
    rowRe: new RegExp(c.row),
    phaseReadme: c.phaseReadme ?? 'README.md',
    cellSep: c.cellSep ?? ' | ',
    empty: c.empty ?? '—',
    roadmapKey: c.roadmapKey ?? 'roadmap',
    run: c.run ?? [],
  };
}

/** Tiến độ theo phase: { dir → "NN%" | empty }. `phases`: [{ dir, text }] (text = README của phase); `progress`: Map id → số. */
export function phasePercents(phases, progress, cfg) {
  const pct = new Map();
  for (const { dir, text } of phases) {
    const line = cfg.markerRe.exec(text)?.[1] ?? '';
    const ids = [...line.matchAll(cfg.taskIdRe)].map((m) => m[0]).filter((id) => progress.has(id));
    pct.set(dir, ids.length ? `${Math.round(ids.reduce((s, id) => s + progress.get(id), 0) / ids.length)}%` : cfg.empty);
  }
  return pct;
}

/** Thay cột Tiến độ trong bảng. Trả { out, changes: [[dir, cũ, mới]], warnings }. Không đổi dòng nào khác, giữ nguyên xuống dòng. */
export function computeColumn(readme, pct, cfg) {
  const changes = [];
  const warnings = [];
  const out = readme.split('\n').map((l) => {
    const dir = l.match(cfg.rowRe)?.[1];
    if (!dir || !pct.has(dir)) return l;
    const cells = l.split(cfg.cellSep);
    if (cells.length !== cfg.cells) { warnings.push(`bỏ qua (không đủ ${cfg.cells} cột): ${dir}`); return l; }
    const want = pct.get(dir);
    if (cells[cfg.column].trim() === want) return l;
    changes.push([dir, cells[cfg.column].trim(), want]);
    cells[cfg.column] = want;
    return cells.join(cfg.cellSep);
  }).join('\n');
  return { out, changes, warnings };
}

/** Đọc đĩa của repo (không chạy lệnh chấm). */
export function readRepo(dir, cfg) {
  const sb = join(dir, cfg.scoreboard);
  if (!existsSync(sb)) throw new Error(`Không có bảng điểm ${cfg.scoreboard}`);
  const roadmap = JSON.parse(readFileSync(sb, 'utf8'))[cfg.roadmapKey];
  if (!roadmap?.items) throw new Error(`Bảng điểm không có phần "${cfg.roadmapKey}.items"`);
  const root = join(dir, cfg.phasesDir);
  const phases = readdirSync(root).filter((x) => cfg.phaseDirRe.test(x) && existsSync(join(root, x, cfg.phaseReadme)))
    .map((d) => ({ dir: d, text: readFileSync(join(root, d, cfg.phaseReadme), 'utf8') }));
  return { roadmap, phases, readme: readFileSync(join(dir, cfg.readme), 'utf8') };
}

function selfTest() {
  const fx = join(dirname(fileURLToPath(import.meta.url)), 'fixtures/tien-do-phase');
  const cfg = loadConfig(JSON.parse(readFileSync(join(fx, CONFIG_FILE), 'utf8')));
  const { roadmap, phases, readme } = readRepo(fx, cfg);
  const r = computeColumn(readme, phasePercents(phases, new Map(roadmap.items.map((i) => [i.id, i.progress])), cfg), cfg);
  const fails = [];
  if (r.out !== readFileSync(join(fx, 'expect-README.md'), 'utf8')) fails.push('README sau khi tính khác tệp mong đợi');
  if (JSON.stringify(r.changes) !== JSON.stringify([['PHASE-001-MOT', '10%', '67%'], ['PHASE-003-BA', '5%', '—']])) fails.push(`thay đổi: ${JSON.stringify(r.changes)}`);
  if (r.warnings.length !== 1) fails.push(`cảnh báo: ${JSON.stringify(r.warnings)}`);
  if (computeColumn(r.out, phasePercents(phases, new Map(roadmap.items.map((i) => [i.id, i.progress])), cfg), cfg).changes.length) fails.push('chạy lần hai vẫn đổi');
  let threw = false; try { loadConfig({}); } catch { threw = true; }
  if (!threw) fails.push('cấu hình thiếu khoá phải ném lỗi');
  if (fails.length) { for (const f of fails) console.log(`✘ ${f}`); process.exit(1); }
  console.log('✔ tien-do-phase --self-test: cột đúng, phase không khai việc ra ô trống, dòng sai số cột được bỏ qua, chạy lại không đổi');
  process.exit(0);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) selfTest();
  const i = args.indexOf('--repo');
  if (i < 0 || !args[i + 1]) { console.error('Cần --repo <thư mục>'); process.exit(2); }
  const dir = resolve(args[i + 1]);
  if (!existsSync(join(dir, CONFIG_FILE))) { console.error(`Repo chưa có ${CONFIG_FILE} — không có cột Tiến độ để tính.`); process.exit(2); }
  const cfg = loadConfig(JSON.parse(readFileSync(join(dir, CONFIG_FILE), 'utf8')));
  let run = null;
  if (!args.includes('--no-run') && cfg.run.length) run = spawnSync(process.execPath, cfg.run.map((x, k) => (k === 0 ? join(dir, x) : x)), { cwd: dir, encoding: 'utf8' });
  let data;
  try { data = readRepo(dir, cfg); } catch (e) {
    console.error(`${e.message}${run ? '\n' + (run.stderr || run.stdout).slice(-2000) : ''}`);
    process.exit(2);
  }
  const progress = new Map(data.roadmap.items.map((x) => [x.id, x.progress]));
  const r = computeColumn(data.readme, phasePercents(data.phases, progress, cfg), cfg);
  for (const w of r.warnings) console.warn(w);
  console.log(`Lộ trình: ${data.roadmap.overall}% · đang ở Phase ${data.roadmap.currentPhase}`);
  if (!r.changes.length) console.log('Cột Tiến độ đã khớp.');
  else {
    for (const [d, a, b] of r.changes) console.log(`  ${d.padEnd(48)} ${a.padStart(5)} → ${b}`);
    if (args.includes('--write')) {
      writeFileSync(join(dir, cfg.readme), r.out);
      console.log(`Đã ghi ${r.changes.length} dòng. Xem lại cột Trạng thái của các dòng trên cho khớp số mới.`);
    } else console.log('Chưa ghi — chạy lại với --write.');
  }
}
