#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-07 Johnny Chu - Chu Hoàng Anh] VR-01 — bộ kiểm bizcity_verification_run@1 (BIZCITY-VERIFICATION-RUN-v1.md). Không phụ thuộc gói ngoài (R-PLAT-5), không gọi mạng.
//   node tools/verification-run-check.mjs --self-test          # SC-VR-1: mọi vector cho đúng kết quả VÀ đúng luật; đột biến bộ kiểm phải bị vector bắt
//   node tools/verification-run-check.mjs --file <manifest>    # kiểm một manifest thật; thoát 0 hợp lệ / 1 không hợp lệ / 2 dùng sai
//   node tools/verification-run-check.mjs --group <tệp>        # SC-VR-3: { parent, children } — lượt cha và các lượt con
//   … --json                                                   # in { valid, errors: [{ rule, message }] }
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, validate } from './lib/json-schema.mjs';

const DIR = join(ROOT, 'schema/verification-run');
export const SCHEMA = JSON.parse(readFileSync(join(DIR, 'verification-run.schema.json'), 'utf8'));
const VECTORS = JSON.parse(readFileSync(join(DIR, 'vectors/verification-run.vectors.json'), 'utf8'));

/** R-VR-9: dấu hiệu bí mật / đường dẫn máy trong chuỗi được phép công bố. */
export const LEAKS = [
  [/[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/i, 'DSN / URL có mật khẩu'],
  [/\b[A-Z0-9_]*(TOKEN|SECRET|PASSWORD|PASSWD|API_KEY|PRIVATE_KEY|ACCESS_KEY)[A-Z0-9_]*=\S/i, 'gán bí mật'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\./, 'JWT'],
  [/(^|[\s"'=(])[A-Za-z]:[\\/]/, 'đường dẫn máy Windows'],
  [/(^|[\s"'=(])\/(home|Users|root|var\/folders|tmp)\//, 'đường dẫn máy POSIX'],
];

/** Chuỗi được kiểm R-VR-9: lệnh, lý do, bộ lọc phạm vi, môi trường, tên phạm vi. */
function publishedStrings(run) {
  const out = [];
  for (const s of run.recipe?.command ?? []) out.push(['recipe.command', s]);
  if (run.reason?.message) out.push(['reason.message', run.reason.message]);
  if (run.scope?.filter) out.push(['scope.filter', run.scope.filter]);
  if (run.scope?.name) out.push(['scope.name', run.scope.name]);
  for (const [k, v] of Object.entries(run.environment ?? {})) if (typeof v === 'string') out.push([`environment.${k}`, v]);
  return out;
}

/** Luật ngoài schema. Trả [{ rule, message }]. Chỉ chạy khi schema đạt (tránh báo dây chuyền trên dữ liệu sai hình). */
export function semanticErrors(run) {
  const errs = [];
  const add = (rule, message) => errs.push({ rule, message });
  if (run.started_at && run.finished_at && Date.parse(run.finished_at) < Date.parse(run.started_at)) add('R-VR-6', 'finished_at trước started_at');
  const c = run.counts;
  if (c) {
    const sum = c.passed + c.failed + c.skipped + (c.todo ?? 0) + (c.cancelled ?? 0);
    if (sum !== c.total) add('R-VR-7', `passed + failed + skipped + todo + cancelled = ${sum} ≠ total ${c.total}`);
  }
  if (run.started_at) {
    const d = run.started_at; const ms = (/\.(\d{1,3})Z$/.exec(d)?.[1] ?? '').padEnd(3, '0');
    const stamp = `${d.slice(0, 4)}${d.slice(5, 7)}${d.slice(8, 10)}T${d.slice(11, 13)}${d.slice(14, 16)}${d.slice(17, 19)}${ms}Z`;
    if (!run.run_id.startsWith(stamp)) add('R-VR-8', `run_id không bắt đầu bằng giờ started_at (${stamp})`);
  }
  for (const [where, s] of publishedStrings(run)) for (const [re, what] of LEAKS) if (re.test(s)) add('R-VR-9', `${where}: ${what}`);
  for (const k of ['parent_run_id', 'retry_of', 'comparison_run_id', 'supersedes']) if (run.relations?.[k] === run.run_id) add('R-VR-10', `relations.${k} trỏ chính lượt này`);
  const paths = (run.artifacts ?? []).map((a) => a.path);
  if (new Set(paths).size !== paths.length) add('R-VR-11', 'hai artifact trùng đường dẫn');
  return errs;
}

/** Kiểm một manifest: schema trước, rồi luật ngữ nghĩa. Lỗi schema của hai khối có điều kiện được gắn mã R-VR-3 / R-VR-4. */
export function checkRun(run) {
  const errs = [];
  const raw = validate(SCHEMA, SCHEMA, run);
  if (raw.length) {
    const passProof = validate(SCHEMA, SCHEMA.$defs.passNeedsProof, run).length > 0;
    const failReason = validate(SCHEMA, SCHEMA.$defs.failNeedsReason, run).length > 0;
    const shape = validate(SCHEMA, { ...SCHEMA.$defs.run, allOf: [] }, run);
    for (const m of shape) errs.push({ rule: 'schema', message: m });
    if (passProof) errs.push({ rule: 'R-VR-3', message: 'PASS thiếu bằng chứng: cần provenance machine, commit, finished_at, duration_ms, exit_code 0, counts.failed 0' });
    if (failReason) errs.push({ rule: 'R-VR-4', message: 'trạng thái không PASS phải có reason { code }' });
    if (shape.length) return errs;
  }
  return [...errs, ...semanticErrors(run)];
}

// [2026-12-13 02:55 PM Johnny Chu - Chu Hoàng Anh] VR-02 — luật của một NHÓM lượt cha / con (R-VR-12…15): chỉ dựa trên manifest, không định nghĩa thêm trường
const LEVEL_KEYS = ['total', 'passed', 'failed', 'skipped', 'todo', 'cancelled'];

function linkErrors(parent, children) {
  const errs = [];
  if (!children.length) errs.push({ rule: 'R-VR-12', message: 'nhóm không có lượt con' });
  if (new Set(children.map((c) => c.run_id)).size !== children.length) errs.push({ rule: 'R-VR-12', message: 'hai lượt con trùng run_id' });
  for (const c of children) if (c.relations?.parent_run_id !== parent.run_id) errs.push({ rule: 'R-VR-12', message: `lượt con ${c.run_id} không trỏ về lượt cha` });
  return errs;
}

function sumErrors(parent, children) {
  const all = [parent, ...children];
  if (all.some((r) => !r.counts) || new Set(all.map((r) => r.counts.level)).size !== 1) return [];
  return LEVEL_KEYS.filter((k) => children.reduce((a, c) => a + (c.counts[k] ?? 0), 0) !== (parent.counts[k] ?? 0))
    .map((k) => ({ rule: 'R-VR-15', message: `tổng counts.${k} của lượt con khác lượt cha` }));
}

function passErrors(parent, children) {
  if (parent.status !== 'PASS') return [];
  const errs = [];
  for (const c of children) {
    if (c.status !== 'PASS') errs.push({ rule: 'R-VR-13', message: `cha PASS nhưng lượt con ${c.run_id} là ${c.status}` });
    const differs = ['commit', 'lock_digest'].filter((k) => (c.source?.[k] ?? null) !== (parent.source?.[k] ?? null));
    if (differs.length) errs.push({ rule: 'R-VR-14', message: `lượt con ${c.run_id} khác ${differs.join(', ')} với lượt cha` });
  }
  return [...errs, ...sumErrors(parent, children)];
}

/** Kiểm một nhóm { parent, children }: từng manifest trước, rồi luật liên lượt. */
export function checkGroup(group) {
  const parent = group?.parent; const children = group?.children;
  if (!parent || !Array.isArray(children)) return [{ rule: 'schema', message: 'cần { parent, children: [] }' }];
  const own = [parent, ...children].flatMap((r) => checkRun(r));
  return own.length ? own : [...linkErrors(parent, children), ...passErrors(parent, children)];
}

/** JSON Merge Patch (RFC 7386). */
export function mergePatch(target, patch) {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) return structuredClone(patch);
  const out = target && typeof target === 'object' && !Array.isArray(target) ? structuredClone(target) : {};
  for (const [k, v] of Object.entries(patch)) { if (v === null) delete out[k]; else out[k] = mergePatch(out[k], v); }
  return out;
}

/** Chạy mọi vector với một hàm kiểm. Trả danh sách ca sai (kết quả sai hoặc sai luật). */
export function runVectors(check, vectors = VECTORS) {
  const bad = [];
  for (const v of vectors.cases) {
    const run = mergePatch(vectors.bases[v.base], v.patch);
    const errs = check(run);
    if (v.valid && errs.length) bad.push(`${v.name}: phải hợp lệ, bị báo ${errs.map((e) => `${e.rule} ${e.message}`).join('; ')}`);
    else if (!v.valid && !errs.length) bad.push(`${v.name}: phải bị chặn (${v.rule}), lại hợp lệ`);
    else if (!v.valid && !errs.some((e) => e.rule === v.rule)) bad.push(`${v.name}: bị chặn nhưng sai luật — cần ${v.rule}, có ${[...new Set(errs.map((e) => e.rule))].join(', ')}`);
  }
  return bad;
}

/** Đột biến bộ kiểm: mỗi đột biến tắt một luật; vector phải phát hiện (ít nhất một ca sai). */
const MUTANTS = {
  'bỏ R-VR-3 (PASS giả)': (r) => checkRun(r).filter((e) => e.rule !== 'R-VR-3'),
  'bỏ R-VR-4': (r) => checkRun(r).filter((e) => e.rule !== 'R-VR-4'),
  'bỏ R-VR-6': (r) => checkRun(r).filter((e) => e.rule !== 'R-VR-6'),
  'bỏ R-VR-7': (r) => checkRun(r).filter((e) => e.rule !== 'R-VR-7'),
  'bỏ R-VR-8': (r) => checkRun(r).filter((e) => e.rule !== 'R-VR-8'),
  'bỏ lọc bí mật R-VR-9': (r) => checkRun(r).filter((e) => e.rule !== 'R-VR-9'),
  'bỏ R-VR-10': (r) => checkRun(r).filter((e) => e.rule !== 'R-VR-10'),
  'bỏ R-VR-11': (r) => checkRun(r).filter((e) => e.rule !== 'R-VR-11'),
  'chỉ kiểm schema': (r) => checkRun(r).filter((e) => e.rule === 'schema'),
};

const GROUPS = JSON.parse(readFileSync(join(DIR, 'vectors/verification-run-group.vectors.json'), 'utf8'));
const GROUP_MUTANTS = Object.fromEntries(['R-VR-12', 'R-VR-13', 'R-VR-14', 'R-VR-15'].map((rule) => [`bỏ ${rule}`, (g) => checkGroup(g).filter((e) => e.rule !== rule)]));

function readJson(file, what) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.error(`không đọc được ${what}: ${e.message}`); return undefined; }
}

function selfTest() {
  const bad = [...runVectors(checkRun), ...runVectors(checkGroup, GROUPS)];
  const n = VECTORS.cases.length + GROUPS.cases.length;
  for (const b of bad) console.log(`  ✗ ${b}`);
  const survived = [...Object.entries(MUTANTS).filter(([, m]) => runVectors(m).length === 0), ...Object.entries(GROUP_MUTANTS).filter(([, m]) => runVectors(m, GROUPS).length === 0)].map(([k]) => k);
  for (const s of survived) console.log(`  ✗ đột biến sống sót: ${s}`);
  const ok = !bad.length && !survived.length;
  console.log(`SC-VR-1 verification-run-check --self-test: ${n} vector (${GROUPS.cases.length} vector nhóm), ${Object.keys(MUTANTS).length + Object.keys(GROUP_MUTANTS).length} đột biến — ${ok ? 'ĐẠT' : 'KHÔNG ĐẠT'}`);
  return ok ? 0 : 1;
}

function main(argv) {
  const json = argv.includes('--json');
  if (argv.includes('--self-test')) return selfTest();
  const group = argv.includes('--group');
  const fi = argv.indexOf(group ? '--group' : '--file');
  if (fi < 0 || !argv[fi + 1]) { console.error('Dùng: node tools/verification-run-check.mjs --self-test | --file <manifest.json> | --group <nhóm.json> [--json]'); return 2; }
  const data = readJson(argv[fi + 1], group ? 'nhóm' : 'manifest');
  if (data === undefined) return 2;
  const errs = group ? checkGroup(data) : checkRun(data);
  if (json) console.log(JSON.stringify({ valid: !errs.length, errors: errs }));
  else { for (const e of errs) console.log(`  ✗ ${e.rule}: ${e.message}`); console.log(`verification-run-check: ${errs.length ? 'KHÔNG HỢP LỆ' : 'HỢP LỆ'}`); }
  return errs.length ? 1 : 0;
}

// [2026-12-16 01:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b — chỉ chạy CLI khi là tệp chính; argv[1] vắng (node -e, import từ REPL) không còn làm sập khi nạp
const isMain = Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) process.exit(main(process.argv.slice(2)));
