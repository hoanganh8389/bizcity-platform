#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-11 07:32 PM Johnny Chu - Chu Hoàng Anh] LCL-C07 — số đếm runtime tự nguyện bizcity_library_runtime@1 (chuẩn LIBRARY-ACTIVITY 0.4.0 §3c, R-LA-19…22; Q-LCL-15 / Q-LCL-16).
//   Tệp tổng hợp library/_runtime/<repo dùng>/<YYYY-MM>.json vào qua PR có người duyệt; bộ kiểm này từ chối CẢ TỆP khi sai một điều (R-LA-20).
//   summary.json (bizcity_library_runtime_summary@1, thuật toán bol_runtime@1) dựng tất định từ tệp đã kiểm, kèm sha256 nguồn — plugin chỉ đọc tệp này.
//   Tự khai (declared), không bao giờ verified; không ngoại suy (sampled giữ đúng số báo); giữ mãi — sửa = PR thay tệp (R-LA-22).
//   node tools/library-runtime.mjs check [<tệp>…]   # không đối số: mọi tệp library/_runtime/ + summary khớp nguồn (SC-LR-1, npm test)
//   node tools/library-runtime.mjs build [--write]  # library/_runtime/summary.json
//   node tools/library-runtime.mjs --self-test      # SC-LR-0: vector + đột biến bộ kiểm
// Thoát: 0 ĐẠT · 1 KHÔNG ĐẠT · 2 dùng sai. Chỉ thư viện chuẩn Node, không gọi mạng.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT } from './lib/json-schema.mjs';

export const SCHEMA = 'bizcity_library_runtime@1';
export const SUMMARY = 'bizcity_library_runtime_summary@1';
export const ALGO = 'bol_runtime@1';
const LIB = join(ROOT, 'library');
const DIR = '_runtime';
export const ENVS = ['production', 'staging', 'dev', 'test'];
export const MAX_CALLS = 1e12;
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sha256 = (b) => `sha256:${createHash('sha256').update(b).digest('hex')}`;
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const ASSET_RE = /^[@A-Za-z0-9_./-]{1,200}#[A-Za-z0-9_$]{1,120}$/;
const REL_RE = /^[0-9A-Za-z][0-9A-Za-z.+-]{0,39}$/;
const SLUG_RE = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/;
const TZ_RE = /^[A-Za-z_]{1,30}(\/[A-Za-z0-9_+-]{1,30}){0,2}$|^UTC$/;
const TEXT_RE = /^[^\u0000-\u001F\u007F<>]{0,200}$/;
// R-LA-19: chữ tự do không được mang danh tính / đường dẫn
const LEAK = [[/[^\s@]+@[^\s@]+\.[a-z]{2,}/i, 'email'], [/[a-z][a-z0-9+.-]*:\/\//i, 'URL'], [/(^|[\s"'=(])[A-Za-z]:[\\/]/, 'đường dẫn Windows'], [/(^|[\s"'=(])\/(home|Users|root|var|tmp|srv|opt)\//, 'đường dẫn POSIX']];

/** Kiểm khuôn đóng: mọi khoá phải đúng tập cho phép. */
function keys(x, want, where, err) { if (!isObj(x)) return err('R-LA-19', `${where}: phải là object`), false; for (const k of Object.keys(x)) if (!want.includes(k)) err('R-LA-19', `${where}: trường lạ "${k}"`); for (const k of want) if (!(k in x)) err('R-LA-19', `${where}: thiếu "${k}"`); return true; }
function text(s, where, err) { if (typeof s !== 'string' || !TEXT_RE.test(s)) return err('R-LA-19', `${where}: chữ ≤ 200, không ký tự điều khiển / < >`); for (const [re, what] of LEAK) if (re.test(s)) err('R-LA-20', `${where}: chứa ${what}`); }
const daysIn = (p) => { const [y, m] = p.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

/**
 * Kiểm một tệp. ctx: { repos: {name: {repo_id, repo_slug}}, has(asset_id, release) ⇒ bool, path? ('<repo>/<YYYY-MM>.json' tương đối _runtime/) }.
 * off: tập mã kiểm bị tắt (chỉ để thử đột biến). Trả [{ rule, message }].
 */
export function checkRuntime(f, ctx, off = new Set()) {
  const errors = []; const err = (rule, message) => errors.push({ rule, message });
  if (!keys(f, ['schema_version', 'consumer', 'period', 'tz', 'environment', 'sampling', 'coverage', 'collector', 'days'], 'tệp', err)) return errors;
  if (f.schema_version !== SCHEMA) err('R-LA-19', `schema_version phải là ${SCHEMA}`);
  let consumer = null;
  if (keys(f.consumer, ['repo_slug', 'repo_id'], 'consumer', err)) {
    if (typeof f.consumer.repo_slug !== 'string' || !SLUG_RE.test(f.consumer.repo_slug)) err('R-LA-19', 'consumer.repo_slug sai khuôn');
    else if (!Number.isInteger(f.consumer.repo_id) || f.consumer.repo_id < 1) err('R-LA-19', 'consumer.repo_id phải là số nguyên dương');
    else if (!off.has('tracked')) {
      consumer = Object.entries(ctx.repos).find(([, r]) => r.repo_slug === f.consumer.repo_slug);
      if (!consumer) err('R-LA-20', `repo dùng ${f.consumer.repo_slug} không có trong library/repos.json`);
      else if (consumer[1].repo_id !== f.consumer.repo_id) err('R-LA-20', `repo_id ${f.consumer.repo_id} ≠ ${consumer[1].repo_id} của ${f.consumer.repo_slug}`);
    }
  }
  const periodOk = typeof f.period === 'string' && /^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(f.period);
  if (!periodOk) err('R-LA-19', 'period phải là YYYY-MM');
  if (!off.has('path') && ctx.path && periodOk && consumer && ctx.path !== `${consumer[0]}/${f.period}.json`) err('R-LA-20', `đường ${ctx.path} ≠ ${consumer[0]}/${f.period}.json`);
  if (typeof f.tz !== 'string' || !TZ_RE.test(f.tz)) err('R-LA-19', 'tz phải là tên múi giờ IANA');
  if (!ENVS.includes(f.environment)) err('R-LA-19', `environment: ${ENVS.join(' | ')}`);
  if (keys(f.sampling, ['method', 'rate'], 'sampling', err)) {
    if (!['full', 'sampled'].includes(f.sampling.method)) err('R-LA-19', 'sampling.method: full | sampled');
    if (typeof f.sampling.rate !== 'number' || !(f.sampling.rate > 0 && f.sampling.rate <= 1)) err('R-LA-19', 'sampling.rate trong (0, 1]');
    else if (f.sampling.method === 'full' && f.sampling.rate !== 1) err('R-LA-20', 'full ⇒ rate = 1');
  }
  if (keys(f.coverage, ['instances_reporting', 'instances_total', 'note'], 'coverage', err)) {
    const r = f.coverage.instances_reporting, t = f.coverage.instances_total;
    if (!Number.isInteger(r) || r < 1 || r > 1e6) err('R-LA-19', 'coverage.instances_reporting: số nguyên 1…10⁶');
    if (t !== null && (!Number.isInteger(t) || t < 1 || t > 1e6)) err('R-LA-19', 'coverage.instances_total: số nguyên 1…10⁶ hoặc null');
    else if (t !== null && Number.isInteger(r) && r > t) err('R-LA-20', 'instances_reporting > instances_total');
    text(f.coverage.note, 'coverage.note', err);
  }
  if (keys(f.collector, ['name', 'version'], 'collector', err)) { text(f.collector.name, 'collector.name', err); text(f.collector.version, 'collector.version', err); }
  if (!Array.isArray(f.days) || f.days.length > 31) { err('R-LA-19', 'days: mảng ≤ 31 ngày'); return errors; }
  let prev = '';
  for (const [i, d] of f.days.entries()) {
    if (!keys(d, ['date', 'counts'], `days[${i}]`, err)) continue;
    const okDate = typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date);
    if (!okDate) { err('R-LA-19', `days[${i}].date phải là YYYY-MM-DD`); continue; }
    if (!off.has('period') && periodOk && (!d.date.startsWith(`${f.period}-`) || +d.date.slice(8) < 1 || +d.date.slice(8) > daysIn(f.period))) err('R-LA-20', `days[${i}].date ${d.date} ngoài ${f.period}`);
    if (!off.has('order') && d.date <= prev) err('R-LA-20', `days[${i}].date ${d.date} phải tăng dần, không trùng`);
    prev = d.date;
    if (!Array.isArray(d.counts) || d.counts.length > 5000) { err('R-LA-19', `days[${i}].counts: mảng ≤ 5000`); continue; }
    const seen = new Set();
    for (const [j, c] of d.counts.entries()) {
      const w = `days[${i}].counts[${j}]`;
      if (!keys(c, ['asset_id', 'release', 'calls'], w, err)) continue;
      if (typeof c.asset_id !== 'string' || !ASSET_RE.test(c.asset_id)) { err('R-LA-19', `${w}.asset_id sai khuôn`); continue; }
      if (typeof c.release !== 'string' || !REL_RE.test(c.release)) { err('R-LA-19', `${w}.release sai khuôn`); continue; }
      if (!off.has('calls') && (!Number.isInteger(c.calls) || c.calls < 0 || c.calls > MAX_CALLS)) err('R-LA-20', `${w}.calls phải là số nguyên 0…10¹²`);
      const k = `${c.asset_id}\n${c.release}`;
      if (!off.has('dupe') && seen.has(k)) err('R-LA-20', `${w}: trùng (${c.asset_id}, ${c.release}) trong ngày ${d.date}`);
      seen.add(k);
      if (!off.has('resolve') && !ctx.has(c.asset_id, c.release)) err('R-LA-20', `${w}: ${c.asset_id} không có trong bản phát hành ${c.release} (không đoán thay)`);
    }
  }
  return errors;
}

/** Ngữ cảnh thật: repos.json + danh mục symbol của mọi bản phát hành. */
export function context(root = LIB) {
  const repos = readJson(join(root, 'repos.json')).repos;
  const idx = readJson(join(root, 'index.json')); const cache = new Map();
  const ids = (file) => { if (!cache.has(file)) cache.set(file, new Set((readJson(join(root, file)).symbols ?? []).map((s) => s.id))); return cache.get(file); };
  const has = (id, rel) => Object.values(idx.repos).some((r) => r.releases.some((x) => x.release === rel && ids(x.file).has(id)));
  return { repos, has };
}

/** Tệp nguồn trong library/_runtime/ (bỏ summary.json). Trả [{ rel, abs }]. */
export function listFiles(root = LIB) {
  const out = []; const base = join(root, DIR);
  if (!existsSync(base)) return out;
  for (const d of readdirSync(base, { withFileTypes: true }).sort((a, b) => cmp(a.name, b.name))) {
    if (!d.isDirectory()) { if (d.name !== 'summary.json') out.push({ rel: d.name, abs: join(base, d.name), stray: true }); continue; }
    for (const f of readdirSync(join(base, d.name), { withFileTypes: true }).sort((a, b) => cmp(a.name, b.name))) out.push({ rel: `${d.name}/${f.name}`, abs: join(base, d.name, f.name), stray: !f.isFile() || !/^\d{4}-\d{2}\.json$/.test(f.name) });
  }
  return out;
}

/** Tổng hợp tất định (bol_runtime@1): một dòng = [ngày, tài sản, bản, repo dùng, môi trường, lượt gọi]. */
export function summarize(sources) {
  const src = []; const rows = [];
  for (const { rel, bytes, f } of [...sources].sort((a, b) => cmp(a.rel, b.rel))) {
    src.push({ path: `library/${DIR}/${rel}`, sha256: sha256(bytes), consumer: f.consumer.repo_slug, period: f.period, tz: f.tz, environment: f.environment, sampling: f.sampling, coverage: f.coverage, collector: f.collector });
    for (const d of f.days) for (const c of d.counts) rows.push([d.date, c.asset_id, c.release, f.consumer.repo_slug, f.environment, c.calls]);
  }
  rows.sort((a, b) => cmp(a[0], b[0]) || cmp(a[1], b[1]) || cmp(a[2], b[2]) || cmp(a[3], b[3]) || cmp(a[4], b[4]));
  return { schema_version: SUMMARY, algorithm: ALGO, provenance: 'declared', retention: 'forever', note: 'Số tự khai của app, không xác minh, không ngoại suy; chỉ environment production vào bảng "Gọi nhiều nhất" (R-LA-21).', sources: src, columns: ['date', 'asset_id', 'release', 'consumer', 'environment', 'calls'], rows };
}
const ser = (x) => `${JSON.stringify(x, null, 1)}\n`;

export function checkAll(root = LIB) {
  const errors = []; const ctx = context(root); const ok = [];
  for (const x of listFiles(root)) {
    if (x.stray) { errors.push(`SC-LR-1 library/${DIR}/${x.rel}: tệp thừa (chỉ <repo>/<YYYY-MM>.json và summary.json)`); continue; }
    const bytes = readFileSync(x.abs); let f;
    try { f = JSON.parse(bytes.toString('utf8')); } catch { errors.push(`SC-LR-1 library/${DIR}/${x.rel}: JSON hỏng`); continue; }
    const e = checkRuntime(f, { ...ctx, path: x.rel });
    for (const y of e) errors.push(`SC-LR-1 library/${DIR}/${x.rel}: ${y.rule} ${y.message}`);
    if (!e.length) ok.push({ rel: x.rel, bytes, f });
  }
  const sum = summarize(ok); const p = join(root, DIR, 'summary.json');
  if (!errors.length && (!existsSync(p) || readFileSync(p, 'utf8') !== ser(sum))) errors.push(`SC-LR-1 library/${DIR}/summary.json lệch nguồn — chạy: node tools/library-runtime.mjs build --write`);
  return { errors, sum, files: ok.length };
}

// ── vector tự kiểm (SC-LR-0) ─────────────────────────────────────────────────────────────────
export const VECTORS = join(ROOT, 'schema/library-runtime/vectors/library-runtime.vectors.json');
const merge = (a, p) => { if (!isObj(p)) return p; const o = isObj(a) ? { ...a } : {}; for (const [k, v] of Object.entries(p)) { if (v === '$delete') delete o[k]; else o[k] = merge(o[k], v); } return o; };
export function selfTest() {
  const V = readJson(VECTORS); const bad = [];
  const ctx = (c) => ({ repos: V.repos, has: (id, rel) => (V.catalog[rel] ?? []).includes(id), path: c.path ?? V.path });
  const run = (c, off) => checkRuntime(merge(V.base, c.patch ?? {}), ctx(c), off);
  for (const c of V.cases) {
    const e = run(c, new Set());
    if (c.valid && e.length) bad.push(`${c.name}: phải hợp lệ, bị ${e.map((x) => `${x.rule} ${x.message}`).join('; ')}`);
    if (!c.valid && !e.some((x) => x.rule === c.rule)) bad.push(`${c.name}: phải bị ${c.rule}, được ${JSON.stringify(e)}`);
  }
  // đột biến: tắt từng phép kiểm ⇒ ít nhất một vector phải đổi kết quả (vector đủ mạnh để bắt)
  for (const m of ['tracked', 'path', 'period', 'order', 'calls', 'dupe', 'resolve']) {
    const caught = V.cases.some((c) => !c.valid && run(c, new Set()).length && !run(c, new Set([m])).some((x) => x.rule === c.rule));
    if (!caught) bad.push(`đột biến "${m}" không bị vector nào bắt`);
  }
  // tổng hợp tất định: đảo thứ tự nguồn ⇒ cùng kết quả; không ngoại suy
  const f1 = merge(V.base, {}); const f2 = merge(V.base, { environment: 'staging', sampling: { method: 'sampled', rate: 0.1 } });
  const s1 = summarize([{ rel: 'a/2026-12.json', bytes: Buffer.from('1'), f: f1 }, { rel: 'b/2026-12.json', bytes: Buffer.from('2'), f: f2 }]);
  const s2 = summarize([{ rel: 'b/2026-12.json', bytes: Buffer.from('2'), f: f2 }, { rel: 'a/2026-12.json', bytes: Buffer.from('1'), f: f1 }]);
  if (ser(s1) !== ser(s2)) bad.push('tổng hợp phụ thuộc thứ tự nguồn');
  const tot = (s, env) => s.rows.filter((r) => r[4] === env).reduce((n, r) => n + r[5], 0);
  const base = f1.days.reduce((n, d) => n + d.counts.reduce((m, c) => m + c.calls, 0), 0);
  if (tot(s1, 'staging') !== base) bad.push('sampled bị ngoại suy (số phải giữ nguyên)');
  return { bad, cases: V.cases.length };
}

function args(argv) { const o = { _: [] }; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { const k = a.slice(2); const n = argv[i + 1]; if (n === undefined || n.startsWith('--')) o[k] = true; else { o[k] = n; i++; } } else o._.push(a); } return o; }
export function main(argv = process.argv.slice(2)) {
  const o = args(argv); const cmd = o._[0];
  if (o['self-test']) { const { bad, cases } = selfTest(); for (const b of bad) console.error(`  ✘ ${b}`); console.log(`SC-LR-0 library-runtime --self-test: ${cases} vector, 7 đột biến — ${bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); return bad.length ? 1 : 0; }
  if (cmd === 'check' && o._.length > 1) {
    const ctx = context(); let n = 0;
    for (const p of o._.slice(1)) { let f; try { f = readJson(p); } catch { console.error(`  ✘ ${p}: JSON hỏng`); n++; continue; } const e = checkRuntime(f, ctx); for (const x of e) console.error(`  ✘ ${p}: ${x.rule} ${x.message}`); n += e.length; if (!e.length) console.log(`  ✔ ${p}`); }
    return n ? 1 : 0;
  }
  if (cmd === 'check') {
    const { errors, sum, files } = checkAll(); for (const e of errors) console.error(`  ✘ ${e}`);
    console.log(`SC-LR-1 library/_runtime/: ${files} tệp, ${sum.rows.length} dòng đếm (${ALGO}) — ${errors.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); return errors.length ? 1 : 0;
  }
  if (cmd === 'build') {
    const { errors, sum } = checkAll(); const real = errors.filter((e) => !e.includes('summary.json lệch nguồn'));
    if (real.length) { for (const e of real) console.error(`  ✘ ${e}`); console.error('có tệp sai — sửa trước khi dựng'); return 1; }
    const p = join(LIB, DIR, 'summary.json'); const s = ser(sum);
    if (existsSync(p) && readFileSync(p, 'utf8') === s) { console.log('summary.json đã khớp nguồn'); return 0; }
    console.log(`${o.write ? 'ghi' : 'sẽ ghi'} library/${DIR}/summary.json (${sum.sources.length} tệp, ${sum.rows.length} dòng)`);
    if (o.write) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); console.log('commit rồi chạy library-activity publish-library --write'); } else console.log('(chạy thử — thêm --write)');
    return 0;
  }
  console.error('lệnh: check [<tệp>…] | build [--write] | --self-test (xem đầu tệp)'); return 2;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) process.exitCode = main();
