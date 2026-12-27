#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-06 08:50 PM Johnny Chu - Chu Hoàng Anh] CLL-02 — bộ kiểm bizcity_capability_learning@1 (BIZCITY-CAPABILITY-LEARNING-v1.md §8). Không phụ thuộc gói ngoài (R-PLAT-5), không gọi mạng.
// [2026-12-06 09:40 PM Johnny Chu - Chu Hoàng Anh] CLL-04 — thêm kiểm repo thật (SC-CLL-1…4), gom nhiều repo, báo cáo tất định. Chỉ đọc repo; chỉ ghi khi có --out.
//   node tools/capability-check.mjs --self-test                         # SC-CLL-1 vector + đột biến SC-CLL-1…4 trong bộ nhớ + fixture đĩa
//   node tools/capability-check.mjs --repo <thư mục> [--platform <dir>]  # SC-CLL-1…3 trên bản ghi của một repo (ca lấy từ bizcity-platform, mặc định repo này)
//   … --strict --base <sha> --head <sha>                                # thêm SC-CLL-4: diff chạm lõi phải có mảnh biên nhận; đổi lõi đường A phải có ca approved.
//                                                                       #   thiếu base / head ⇒ KHÔNG ĐẠT (BLOCKED), không bao giờ PASS
//   node tools/capability-check.mjs --collect --repos <a,b,…> [--report] [--out <tệp.md>]   # gom theo capability_key, độ phủ, chỉ số có mẫu số
//   node tools/capability-check.mjs --utilization --repos <a,b,…> [--out <tệp.md>] [--json]   # Framework Utilization (§8b): tử / mẫu + lý do, ma trận nhiều repo; chỉ đọc, không chặn
//   … --json                                                            # bizcity_conformance_report@1 (repo / strict) hoặc JSON báo cáo (collect)
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { ROOT, print, validate } from './lib/json-schema.mjs';
import { diskIo, slotStatus } from './lib/khung.mjs';
import { CORE_RELEASE_RE, describe, matrixMarkdown, measureRepo, selfTest as utilizationSelfTest } from './lib/utilization.mjs';
import { checkRun } from './verification-run-check.mjs';
import { canonicalName } from './lib/repo-alias.mjs'; // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4

const DIR = join(ROOT, 'schema/capability-learning');
const SCHEMA = JSON.parse(readFileSync(join(DIR, 'capability-learning.schema.json'), 'utf8'));
const V = JSON.parse(readFileSync(join(DIR, 'vectors/capability-learning.vectors.json'), 'utf8'));
const STD = readFileSync(join(ROOT, 'docs/standard/BIZCITY-CAPABILITY-LEARNING-v1.md'), 'utf8');
export const check = (def, v) => validate(SCHEMA, { $ref: `#/$defs/${def}` }, v);

/** Tên repo chuẩn hoá: open-silk khai id cũ "open-core". */
// [2026-12-12 06:43 PM Johnny Chu - Chu Hoàng Anh] BAS-05 — repo pilot đổi tên gọn (chủ 2026-12-12): opensilk-pilot-dieu-chuyen ⇒ opensilk-pilot. Mã quan sát đã cấp KHÔNG viết lại; tên cũ được nhận là cùng repo.
const REPO_ALIAS = { 'open-core': 'open-silk', 'opensilk-pilot-dieu-chuyen': 'opensilk-pilot' };
const repoNow = (n) => canonicalName(REPO_ALIAS[n] ?? n); // [2026-12-27 10:41 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — id khai open-backend cũng là open-silk
const RANK = { triaged: 1, decided: 2, verified: 3, published: 4, reused: 5, institutionalized: 6 };
const rank = (s) => RANK[s] ?? 0;
const CLOSED = new Set(['closed_no_action', 'merged', 'superseded']);
// [2026-12-27 10:30 PM Johnny Chu - Chu Hoàng Anh] OBM-G5 — dùng chung khuôn ghim lõi của utilization (nhận cả open-backend)
const PIN_RE = CORE_RELEASE_RE;
const isFile = (p) => existsSync(p) && statSync(p).isFile();
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();

// [2026-12-11 09:46 PM Johnny Chu - Chu Hoàng Anh] BAS-04 — SC-CLL-MAP độ đủ docs/CAPABILITY-MAP.md (advisory)
/**
 * SC-CLL-MAP (bizcity-platform PHASE-006 BAS-04, Q-BAS-5: advisory — chỉ `warn`, không chặn): độ đủ của docs/CAPABILITY-MAP.md trong repo nghiệp vụ
 * (mẫu templates/business-app-starter). Chỉ kiểm hình thức (ô trống, giá trị hợp lệ) — KHÔNG chứng minh dùng lại đúng nghĩa; đó là việc người duyệt.
 * `hasStarter`: repo có docs/BUSINESS-SPEC.md (đã cài Starter) mà thiếu map ⇒ cảnh báo.
 */
export function mapFindings(md, { where = 'docs/CAPABILITY-MAP.md', hasStarter = false } = {}) {
  const warn = (msg) => ({ id: 'SC-CLL-MAP', level: 'warn', where, msg });
  if (md === null) return hasStarter ? [warn('đã cài Business App Starter (có docs/BUSINESS-SPEC.md) mà thiếu docs/CAPABILITY-MAP.md')] : [];
  const lines = md.split(/\r?\n/);
  const h = lines.findIndex((l) => /^\|\s*Năng lực\s*\|/.test(l));
  if (h < 0) return [warn('không thấy bảng (cột đầu "Năng lực")')];
  const head = lines[h].split('|').slice(1, -1).map((c) => c.trim());
  const col = (name) => head.findIndex((c) => c.startsWith(name));
  const need = { cap: col('Năng lực'), query: col('Câu tra'), pin: col('Bản ghim'), idx: col('Chỉ mục'), dec: col('Quyết định'), why: col('Lý do') };
  const lack = Object.entries(need).filter(([, i]) => i < 0).map(([k]) => k);
  if (lack.length) return [warn(`bảng thiếu cột: ${lack.join(', ')}`)];
  const out = [];
  for (let i = h + 2; i < lines.length && lines[i].startsWith('|'); i++) {
    const c = lines[i].split('|').slice(1, -1).map((x) => x.trim());
    const w = (msg) => out.push({ ...warn(msg), where: `${where}:${i + 1}` });
    if (c[need.cap].startsWith('<vd:')) { w('còn hàng ví dụ của mẫu (<vd: …>)'); continue; }
    if (!c[need.cap]) w('thiếu tên năng lực');
    const dec = c[need.dec] ?? '';
    // [2026-12-13 02:36 AM Johnny Chu - Chu Hoàng Anh] BAS-10 — NOT_APPLICABLE có lý do là quyết định hợp lệ (loại khỏi mẫu số, vẫn công bố)
    if (/^NOT_APPLICABLE\b/.test(dec)) { if (!c[need.why]) w('NOT_APPLICABLE phải có lý do'); continue; }
    const domain = /^C\b/.test(dec);
    if (!dec) w('thiếu quyết định (REUSE / ADAPT / A / B / C)');
    else if (/^chưa quyết/i.test(dec)) w(`chưa quyết: ${dec}`);
    else if (!/^(REUSE|ADAPT|A|B|C)\b/.test(dec)) w(`quyết định không hợp lệ "${dec}" — dùng REUSE / ADAPT / A / B / C`);
    if (!domain && !c[need.query]) w('thiếu câu tra (VI / EN) — chỉ hàng C được bỏ trống');
    if (!domain && !c[need.pin]) w('thiếu bản ghim');
    const idx = c[need.idx] ?? '';
    if (!domain && !/^(OK|INDEX_STALE|NOT_FOUND)\b/.test(idx)) w(`chỉ mục "${idx}" — dùng OK / INDEX_STALE / NOT_FOUND`);
    if (/NOT_APPLICABLE/.test(lines[i]) && !c[need.why]) w('NOT_APPLICABLE phải có lý do');
    if (/\b(BLOCKED|UNKNOWN)\b/.test(lines[i])) w('BLOCKED / UNKNOWN — không tính là xong');
  }
  return out;
}
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const prefixOf = (obsId) => obsId.split(':')[0];
const byStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/* ── Phạm vi (chuẩn §1, Q-CLL-6) ─────────────────────────────────────────── */
export function scopeOf(dir) {
  const p = (...x) => join(dir, ...x);
  let name = basename(resolve(dir));
  try { if (isFile(p('bizcity.app.json'))) name = readJson(p('bizcity.app.json')).id || name; else if (isFile(p('package.json'))) name = readJson(p('package.json')).name || name; } catch { /* giữ tên thư mục */ }
  name = REPO_ALIAS[name] ?? name;
  if (isFile(p('schema/capability-learning/capability-learning.schema.json')) && isFile(p('docs/standard/standards.json'))) return { kind: 'platform', name: 'bizcity-platform', why: 'repo chuẩn, giữ ca' };
  try { if (isFile(p('packages/platform/package.json')) && readJson(p('packages/platform/package.json')).name === '@bizcity/platform') return { kind: 'core', name: 'open-silk', why: 'có packages/platform (@bizcity/platform)' }; } catch { /* bỏ qua */ }
  const cands = [p('package.json'), p('opensilk.lock.json')];
  for (const sub of ['apps', 'modules', 'packages']) if (isDir(p(sub))) for (const d of readdirSync(p(sub))) cands.push(p(sub, d, 'package.json'));
  const pinned = cands.find((f) => isFile(f) && PIN_RE.test(readFileSync(f, 'utf8')));
  if (pinned) return { kind: 'app', name, why: `ghim lõi open-silk ở ${relative(resolve(dir), resolve(pinned)).replace(/\\/g, '/')}` };
  return { kind: 'out', name, why: 'không ghim gói @bizcity/* từ bản phát hành open-silk — ngoài phạm vi CLL' };
}

/* ── Đọc bản ghi của một repo ────────────────────────────────────────────── */
export function loadRepo(dir) {
  const scope = scopeOf(dir);
  const rec = { ...scope, dir, observations: [], cases: [], receipts: [], badFiles: [] };
  const learn = join(dir, 'docs/learning');
  const read = (f) => { try { return { data: readJson(f) }; } catch (e) { return { error: e.message }; } };
  if (isDir(learn)) for (const f of readdirSync(learn).sort()) {
    if (!f.endsWith('.json')) continue;
    if (/^obs-[0-9]{4,}\.json$/.test(f)) rec.observations.push({ file: `docs/learning/${f}`, ...read(join(learn, f)) });
    else rec.badFiles.push(`docs/learning/${f}`);
  }
  if (isDir(join(learn, 'cases'))) for (const f of readdirSync(join(learn, 'cases')).sort()) {
    if (!f.endsWith('.json')) continue;
    if (/^cll-[0-9]{4,}\.json$/.test(f)) rec.cases.push({ file: `docs/learning/cases/${f}`, ...read(join(learn, 'cases', f)) });
    else rec.badFiles.push(`docs/learning/cases/${f}`);
  }
  const rdir = join(dir, 'docs/receipts');
  if (isDir(rdir)) for (const f of readdirSync(rdir).sort()) {
    if (!f.endsWith('.json')) continue;
    const r = read(join(rdir, f));
    if (r.error || (r.data && 'capability_learning' in r.data)) rec.receipts.push({ file: `docs/receipts/${f}`, error: r.error, data: r.data?.capability_learning });
  }
  // Repo ngoài phạm vi có thể khai trùng id với repo thật (vd bản PHP cũ cũng là "open-kiot") ⇒ gọi theo tên remote cho khỏi lẫn.
  if (scope.kind === 'out') { const url = git(dir, ['remote', 'get-url', 'origin']); if (url) rec.name = canonicalName(basename(url).replace(/\.git$/, '')); } // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4
  rec.head = git(dir, ['rev-parse', 'HEAD']);
  rec.originMain = git(dir, ['rev-parse', '--verify', '-q', 'origin/main']);
  return rec;
}
function git(dir, args) { try { return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null; } catch { return null; } }

/* ── Phân tích (hàm thuần): SC-CLL-1…3 ───────────────────────────────────── */
/**
 * @param repos  [{ name, kind, observations:[{file,data,error}], cases, receipts, badFiles }]
 * @param platformCases  [{file,data,error}] — ca ở bizcity-platform; null = không có (mọi tham chiếu ca ⇒ không kiểm được)
 */
export function analyze(repos, platformCases) {
  const out = [];
  const add = (id, level, where, msg) => out.push({ id, level, where, msg });
  const runRepos = new Set(repos.map((r) => r.name));
  const obs = new Map(); const cases = new Map();

  for (const r of repos) {
    for (const f of r.badFiles ?? []) add('SC-CLL-1', 'fail', `${r.name}/${f}`, 'tên tệp sai khuôn (obs-<NNNN>.json, cases/cll-<NNNN>.json)');
    if (r.kind !== 'platform') for (const c of r.cases) add('SC-CLL-1', 'fail', `${r.name}/${c.file}`, 'ca chỉ ở bizcity-platform (chuẩn §2)');
    for (const o of r.observations) {
      const where = `${r.name}/${o.file}`;
      if (o.error) { add('SC-CLL-1', 'fail', where, 'không đọc được JSON: ' + o.error); continue; }
      const e = check('Observation', o.data); if (e.length) { add('SC-CLL-1', 'fail', where, e.join('; ')); continue; }
      const num = /obs-([0-9]+)\.json$/.exec(o.file)[1];
      if (!String(o.data.id).endsWith(`:obs-${num}`) || repoNow(prefixOf(String(o.data.id))) !== r.name) add('SC-CLL-1', 'fail', where, `id ${o.data.id} ≠ tên tệp / repo (cần ${r.name}:obs-${num})`);
      if (repoNow(o.data.source.repo) !== r.name) add('SC-CLL-1', 'fail', where, `source.repo ${o.data.source.repo} ≠ repo ${r.name}`);
      if (obs.has(o.data.id)) add('SC-CLL-2', 'fail', where, `trùng id ${o.data.id} (cũng ở ${obs.get(o.data.id).where})`);
      else obs.set(o.data.id, { ...o.data, where });
    }
    for (const rc of r.receipts) {
      const where = `${r.name}/${rc.file}`;
      if (rc.error) { add('SC-CLL-1', 'fail', where, 'không đọc được JSON: ' + rc.error); continue; }
      const e = check('CapabilityLearningFragment', rc.data); if (e.length) add('SC-CLL-1', 'fail', where, 'mảnh capability_learning: ' + e.join('; '));
    }
  }
  const caseSrc = platformCases ?? [];
  for (const c of caseSrc) {
    const where = `bizcity-platform/${c.file}`;
    if (c.error) { add('SC-CLL-1', 'fail', where, 'không đọc được JSON: ' + c.error); continue; }
    const e = check('Case', c.data); if (e.length) { add('SC-CLL-1', 'fail', where, e.join('; ')); continue; }
    const num = /cll-([0-9]+)\.json$/.exec(c.file)[1];
    if (c.data.id !== `cll:${num}`) add('SC-CLL-1', 'fail', where, `id ${c.data.id} ≠ tên tệp (cần cll:${num})`);
    if (cases.has(c.data.id)) add('SC-CLL-2', 'fail', where, `trùng id ${c.data.id}`);
    else cases.set(c.data.id, { ...c.data, where });
  }
  const platformIn = runRepos.has('bizcity-platform');
  const unknown = (where, msg) => add('SC-CLL-2', 'warn', where, 'không kiểm được — ' + msg);

  // Quan sát ↔ ca, hai chiều
  for (const o of obs.values()) {
    if (!o.case_ref) continue;
    if (!platformCases) { unknown(o.where, `không có ca của bizcity-platform để đối chiếu ${o.case_ref}`); continue; }
    const c = cases.get(o.case_ref);
    if (!c) add('SC-CLL-2', 'fail', o.where, `case_ref ${o.case_ref} không có ở bizcity-platform`);
    else if (!c.observation_refs.includes(o.id)) add('SC-CLL-2', 'fail', o.where, `ca ${o.case_ref} không liệt kê ngược ${o.id}`);
  }
  // Ca cần kiểm: mọi ca khi chạy có platform; nếu không, chỉ ca liên quan repo đang chạy
  const relevant = [...cases.values()].filter((c) => platformIn || c.observation_refs.some((x) => runRepos.has(prefixOf(x))));
  const aliasOwner = new Map();
  for (const c of cases.values()) for (const a of c.aliases) {
    if (a === c.capability_key) add('SC-CLL-2', 'fail', c.where, `alias ${a} trùng khoá chính`);
    if (aliasOwner.has(a) && aliasOwner.get(a) !== c.id) add('SC-CLL-2', 'fail', c.where, `alias ${a} đã thuộc ${aliasOwner.get(a)}`);
    aliasOwner.set(a, c.id);
    for (const o of cases.values()) if (o.id !== c.id && !CLOSED.has(o.status) && o.capability_key === a) add('SC-CLL-2', 'fail', c.where, `alias ${a} là khoá chính của ca đang mở ${o.id} — gộp ca thay vì đặt alias`);
  }
  for (const c of relevant) {
    for (const ref of c.observation_refs) {
      if (runRepos.has(prefixOf(ref))) { if (!obs.has(ref)) add('SC-CLL-2', 'fail', c.where, `quan sát ${ref} không có ở repo ${prefixOf(ref)}`); }
      else unknown(c.where, `repo ${prefixOf(ref)} không có trong lượt chạy (quan sát ${ref})`);
    }
    for (const k of ['merged_into', 'superseded_by']) {
      const t = c[k]; if (!t) continue;
      if (t === c.id) add('SC-CLL-2', 'fail', c.where, `${k} trỏ chính nó`);
      else if (!cases.has(t)) add('SC-CLL-2', 'fail', c.where, `${k} ${t} không có`);
    }
    // vòng gộp / thay thế
    const seen = new Set([c.id]); let cur = c; let steps = 0;
    while (cur && (cur.merged_into || cur.superseded_by) && steps++ <= cases.size) { // giới hạn bước: không treo dù phép dò vòng hỏng
      const nx = cur.merged_into || cur.superseded_by;
      if (seen.has(nx)) { add('SC-CLL-2', 'fail', c.where, `vòng gộp / thay thế qua ${[...seen].join(' → ')} → ${nx}`); break; }
      seen.add(nx); cur = cases.get(nx);
    }

    // SC-CLL-3: nghĩa của trạng thái
    const src = new Set(c.observation_refs.map(prefixOf));
    if (rank(c.status) >= RANK.verified && !c.evidence_refs.some((e) => e.result === 'pass'))
      add('SC-CLL-3', 'fail', c.where, `${c.status} mà không có bằng chứng pass (skip / unknown / fail không đủ)`);
    if (rank(c.status) >= RANK.reused) {
      const indep = c.adoption_refs.filter((a) => !src.has(a.app));
      if (!indep.length) add('SC-CLL-3', 'fail', c.where, `${c.status} mà chỉ có app nguồn tự dùng lại (${[...src].join(', ')}) — không tính là dùng lại`);
      for (const a of indep) if (a.evidence?.length && !a.evidence.some((e) => e.result === 'pass')) add('SC-CLL-3', 'fail', c.where, `lần dùng lại ở ${a.app} không có bằng chứng pass`);
    }
    for (const app of c.confirmed_apps) if (!src.has(app)) add('SC-CLL-3', 'fail', c.where, `confirmed_apps có ${app} nhưng không có quan sát nào của ${app} — app tiềm năng không tính là xác nhận`);
    for (const app of c.potential_apps) if (c.confirmed_apps.includes(app)) add('SC-CLL-3', 'warn', c.where, `${app} vừa xác nhận vừa tiềm năng — đếm hai lần`);
    const h = c.history;
    if (h[0].from !== null) add('SC-CLL-3', 'fail', c.where, 'mục lịch sử đầu phải có from = null');
    for (let i = 1; i < h.length; i++) {
      if (Date.parse(h[i].at) < Date.parse(h[i - 1].at)) add('SC-CLL-3', 'fail', c.where, `lịch sử không theo thời gian ở mục ${i}`);
      if (h[i].from !== h[i - 1].to) add('SC-CLL-3', 'fail', c.where, `lịch sử đứt ở mục ${i}: from ${h[i].from} ≠ to trước ${h[i - 1].to}`);
    }
    if (h.at(-1).to !== c.status) add('SC-CLL-3', 'fail', c.where, `trạng thái ${c.status} ≠ mục lịch sử cuối (${h.at(-1).to}) — đổi trạng thái phải thêm lịch sử`);
  }
  // Mảnh biên nhận trỏ bản ghi có thật
  for (const r of repos) for (const rc of r.receipts) {
    if (rc.error || check('CapabilityLearningFragment', rc.data).length) continue;
    for (const ref of rc.data.observation_refs) if (runRepos.has(prefixOf(ref)) && !obs.has(ref)) add('SC-CLL-2', 'fail', `${r.name}/${rc.file}`, `quan sát ${ref} không có`);
    for (const ref of rc.data.case_refs) if (platformCases && !cases.has(ref)) add('SC-CLL-2', 'fail', `${r.name}/${rc.file}`, `ca ${ref} không có`);
  }
  return { findings: out, obs, cases };
}

/* ── SC-CLL-4: cổng diff (hàm thuần) ─────────────────────────────────────── */
export const CORE_PATHS = { core: [/^packages\//], app: [/(^|\/)core-candidate\//], platform: [], out: [] };
/**
 * @param kind  phạm vi repo; @param changed  tệp đổi giữa base…head (null = không có diff ⇒ BLOCKED)
 * @param fragments  [{file, data}] mảnh capability_learning trong biên nhận đã đổi trong diff; @param cases Map ca (null = không đối chiếu được)
 */
export function gate(kind, changed, fragments, cases) {
  const out = []; const add = (level, where, msg) => out.push({ id: 'SC-CLL-4', level, where, msg });
  if (!changed) { add('fail', 'diff', 'BLOCKED: thiếu --base / --head (hoặc git không đọc được diff) — không suy ra từ mô tả PR, không PASS'); return out; }
  const touched = changed.filter((f) => CORE_PATHS[kind]?.some((re) => re.test(f)));
  if (!touched.length) return out;
  const valid = fragments.filter((f) => f.data && !check('CapabilityLearningFragment', f.data).length);
  if (!valid.length) { add('fail', touched[0], `diff chạm lõi (${touched.length} tệp, vd ${touched[0]}) mà không có mảnh capability_learning hợp lệ trong biên nhận đổi cùng PR (Q-CLL-5)`); return out; }
  for (const f of valid) {
    if (f.data.core_change !== 'yes' || f.data.core_first_route !== 'A') continue;
    if (!cases) { add('fail', f.file, 'đổi lõi đường A — không có ca của bizcity-platform để đối chiếu ⇒ không PASS'); continue; }
    const ok = f.data.case_refs.some((id) => cases.get(id)?.decision.state === 'approved');
    if (!ok) add('fail', f.file, `đổi lõi đường A mà không trỏ ca có quyết định approved (R-STD-CLL-4) — case_refs: ${f.data.case_refs.join(', ') || 'trống'}`);
  }
  return out;
}

/* ── Báo cáo gom nhiều repo (tất định) ───────────────────────────────────── */
export function buildReport(repos, platformCases, missing = []) {
  const { findings, obs, cases } = analyze(repos.filter((r) => r.kind !== 'out'), platformCases); // repo ngoài phạm vi chỉ hiện ở độ phủ
  const coverage = [
    ...repos.map((r) => ({ repo: r.name, kind: r.kind, head: r.head?.slice(0, 8) ?? null, on_main: r.head && r.originMain ? r.head === r.originMain : null, observations: r.observations.length, receipts: r.receipts.length, status: r.kind === 'out' ? 'out_of_scope' : 'ok' })),
    ...missing.map((m) => ({ repo: m, kind: null, head: null, on_main: null, observations: 0, receipts: 0, status: 'missing' })),
  ].sort((a, b) => byStr(a.repo, b.repo));
  const keyOf = new Map(); // alias → khoá chính
  for (const c of cases.values()) { keyOf.set(c.capability_key, c.capability_key); for (const a of c.aliases) keyOf.set(a, c.capability_key); }
  const groups = new Map();
  for (const o of obs.values()) { const k = keyOf.get(o.capability_key) ?? o.capability_key; if (!groups.has(k)) groups.set(k, { capability_key: k, observations: [], repos: new Set(), cases: [] }); const g = groups.get(k); g.observations.push(o.id); g.repos.add(o.source.repo); }
  for (const c of cases.values()) { const k = c.capability_key; if (!groups.has(k)) groups.set(k, { capability_key: k, observations: [], repos: new Set(), cases: [] }); groups.get(k).cases.push(`${c.id} (${c.status})`); }
  const capability = [...groups.values()].map((g) => ({ capability_key: g.capability_key, observations: g.observations.sort(byStr), repos: [...g.repos].sort(byStr), cases: g.cases.sort(byStr) })).sort((a, b) => byStr(a.capability_key, b.capability_key));
  const count = (arr, f) => arr.reduce((m, x) => ((m[f(x)] = (m[f(x)] ?? 0) + 1), m), {});
  const allCases = [...cases.values()];
  const open = allCases.filter((c) => !CLOSED.has(c.status));
  const ratio = (num, den, note) => (den ? { value: Math.round((1000 * num) / den) / 10, numerator: num, denominator: den, unit: 'percent', note } : { value: null, status: 'not_measured', numerator: num, denominator: 0, note });
  const indepReused = (c) => { const src = new Set(c.observation_refs.map(prefixOf)); return c.adoption_refs.some((a) => !src.has(a.app)); };
  const reuseTimes = allCases.filter((c) => rank(c.status) >= RANK.reused && indepReused(c)).map((c) => {
    const first = Math.min(...c.observation_refs.map((id) => Date.parse(obs.get(id)?.observed_at ?? NaN)).filter((x) => !Number.isNaN(x)));
    const src = new Set(c.observation_refs.map(prefixOf));
    const adopt = Math.min(...c.adoption_refs.filter((a) => !src.has(a.app)).map((a) => Date.parse(a.at)));
    return Number.isFinite(first) && Number.isFinite(adopt) ? (adopt - first) / 86400000 : null;
  }).filter((x) => x !== null).sort((a, b) => a - b);
  const median = reuseTimes.length ? reuseTimes[Math.floor((reuseTimes.length - 1) / 2)] : null;
  const stable = {
    schema: 'bizcity_capability_learning_report@0', standard: 'bizcity_capability_learning@1',
    coverage, capability,
    cases_by_status: Object.fromEntries(Object.entries(count(allCases, (c) => c.status)).sort()),
    cases_by_classification: Object.fromEntries(Object.entries(count(allCases, (c) => c.classification)).sort()),
    pending_triage: [...obs.values()].filter((o) => o.status === 'observed').map((o) => o.id).sort(byStr),
    metrics: {
      learning_conversion: ratio(open.filter((c) => rank(c.status) >= RANK.verified).length, open.length, 'ca đang mở đã ≥ verified / ca đang mở (cohort CLL, tách FW01 của FL)'),
      cross_app_reuse: ratio(allCases.filter((c) => rank(c.status) >= RANK.reused && indepReused(c)).length, allCases.filter((c) => rank(c.status) >= RANK.published).length, 'ca có app độc lập dùng lại / ca đã published (BR04 / FW04)'),
      time_to_reuse_days: median === null ? { value: null, status: 'not_measured', sample: 0, note: 'trung vị ngày từ quan sát đầu tới lần dùng lại độc lập (FW02)' } : { value: Math.round(median * 10) / 10, sample: reuseTimes.length, unit: 'days', note: 'trung vị (FW02)' },
    },
    findings: findings.map((f) => ({ ...f })).sort((a, b) => byStr(`${a.id}${a.where}${a.msg}`, `${b.id}${b.where}${b.msg}`)),
  };
  const digest = createHash('sha256').update(JSON.stringify(stable)).digest('hex');
  return { ...stable, digest, ran_at: new Date().toISOString() };
}

export function reportMarkdown(r) {
  const L = [];
  L.push('# Báo cáo sổ học năng lực (`bizcity_capability_learning@1`)', '');
  L.push('> **Tệp sinh — không sửa tay.** Sinh lại: `node tools/capability-check.mjs --collect --repos <thư mục,…> --report --out <tệp>`.');
  L.push(`> Mã băm phần ổn định: \`${r.digest.slice(0, 16)}\` · chạy lúc ${r.ran_at} (thời điểm không nằm trong mã băm).`, '');
  L.push('## Độ phủ', '', '| Repo | Loại | HEAD | Trùng origin/main | Quan sát | Biên nhận | Tình trạng |', '|---|---|---|---|---|---|---|');
  for (const c of r.coverage) L.push(`| ${c.repo} | ${c.kind ?? '—'} | ${c.head ? '`' + c.head + '`' : '—'} | ${c.on_main === null ? 'không rõ' : c.on_main ? 'có' : '**không**'} | ${c.observations} | ${c.receipts} | ${c.status} |`);
  L.push('', '## Theo năng lực', '');
  if (!r.capability.length) L.push('Chưa có quan sát hay ca nào.');
  else { L.push('| capability_key | Quan sát | Repo | Ca |', '|---|---|---|---|'); for (const g of r.capability) L.push(`| \`${g.capability_key}\` | ${g.observations.join(', ') || '—'} | ${g.repos.join(', ') || '—'} | ${g.cases.join(', ') || '—'} |`); }
  L.push('', '## Ca', '', `- Theo trạng thái: ${Object.entries(r.cases_by_status).map(([k, v]) => `${k} ${v}`).join(' · ') || '0'}`, `- Theo phân loại: ${Object.entries(r.cases_by_classification).map(([k, v]) => `${k} ${v}`).join(' · ') || '0'}`, `- Quan sát chờ phân loại: ${r.pending_triage.join(', ') || 'không'}`);
  L.push('', '## Chỉ số (thiếu mẫu số ⇒ `not_measured`, không ghi 0 %)', '', '| Chỉ số | Giá trị | Tử / mẫu | Ghi chú |', '|---|---|---|---|');
  for (const [k, m] of Object.entries(r.metrics)) L.push(`| ${k} | ${m.value ?? m.status} | ${m.denominator !== undefined ? `${m.numerator} / ${m.denominator}` : `mẫu ${m.sample}`} | ${m.note} |`);
  L.push('', '## Phát hiện', '');
  if (!r.findings.length) L.push('Không có.');
  else for (const f of r.findings) L.push(`- ${f.level === 'fail' ? '✗' : '!'} ${f.id} \`${f.where}\`: ${f.msg}`);
  L.push('');
  return L.join('\n');
}

/* ── Tự kiểm ─────────────────────────────────────────────────────────────── */
function selfTest() {
  const out = []; const bad = (id, where, msg) => out.push({ id, level: 'fail', where, msg });
  // 1. Vector schema (CLL-02)
  const defs = new Set();
  for (const c of V.cases) {
    defs.add(c.def);
    if (!SCHEMA.$defs[c.def]) { bad('SC-CLL-1', c.name, `schema không có $defs.${c.def}`); continue; }
    if (!c.valid.length || !c.invalid.length) bad('SC-CLL-1', c.name, 'cần cả ca đúng lẫn ca sai');
    c.valid.forEach((v, i) => { const e = check(c.def, v); if (e.length) bad('SC-CLL-1', `${c.name} valid[${i}]`, 'bị từ chối: ' + e.join('; ')); });
    c.invalid.forEach((x, i) => { if (!check(c.def, x.value).length) bad('SC-CLL-1', `${c.name} invalid[${i}]`, `lọt (${x.why})`); });
  }
  for (const d of ['CapabilityLearningFragment', 'Observation', 'Case']) if (!defs.has(d)) bad('SC-CLL-1', 'vectors', `thiếu vector cho ${d}`);
  for (const d of Object.keys(SCHEMA.$defs).filter((k) => /^[A-Z]/.test(k) && k !== 'Decision')) if (!STD.includes(d)) bad('SC-CLL-1', 'BIZCITY-CAPABILITY-LEARNING-v1.md', `chuẩn chưa nhắc ${d} của schema`);
  const ex = [...STD.matchAll(/```json\r?\n([\s\S]*?)```/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return null; } }).find((j) => j && j.capability_learning);
  if (!ex) bad('SC-CLL-1', 'BIZCITY-CAPABILITY-LEARNING-v1.md §2', 'không thấy ví dụ mảnh capability_learning dạng JSON');
  else { const e = check('CapabilityLearningFragment', ex.capability_learning); if (e.length) bad('SC-CLL-1', 'BIZCITY-CAPABILITY-LEARNING-v1.md §2', 'ví dụ sai schema: ' + e.join('; ')); }

  // 2. Thế giới tốt + đột biến (SC-CLL-1…3), dựng từ vector đúng
  const vOf = (def) => V.cases.find((c) => c.def === def).valid;
  const T = '2026-12-06T10:00:00+07:00'; const T2 = '2026-12-20T10:00:00+07:00';
  const world = () => {
    const o = structuredClone(vOf('Observation')[1]); // triaged → cll:0001, có SHA
    const cs = structuredClone(vOf('Case')[0]);       // triaged, cll:0001, quan sát open-ketoan:obs-0001
    return {
      repos: [{ name: 'open-ketoan', kind: 'app', observations: [{ file: 'docs/learning/obs-0001.json', data: o }], cases: [], receipts: [{ file: 'docs/receipts/w-1.json', data: structuredClone(vOf('CapabilityLearningFragment')[0]) }], badFiles: [] },
        { name: 'bizcity-platform', kind: 'platform', observations: [], cases: [], receipts: [], badFiles: [] }],
      cases: [{ file: 'docs/learning/cases/cll-0001.json', data: cs }],
    };
  };
  const run = (w) => analyze(w.repos, w.cases).findings.filter((f) => f.level === 'fail');
  const base = run(world());
  if (base.length) bad('SC-CLL-SELF', 'thế giới tốt', 'bị báo: ' + base.map((f) => `${f.id} ${f.msg}`).join(' | '));
  const reused = (c) => {
    c.status = 'reused'; c.decision = structuredClone(vOf('Case')[2].decision);
    c.evidence_refs = [{ kind: 'test', ref: 't', result: 'pass', env: 'local' }]; c.asset_refs = ['@bizcity/x@1'];
    c.adoption_refs = [{ app: 'open-cake', version: '1', ref: 'open-cake#1', scope: 's', at: T2 }];
    c.history = [{ at: T, actor: 'a', from: null, to: 'triaged', reason: 'r' }, { at: T, actor: 'a', from: 'triaged', to: 'decided', reason: 'r' }, { at: T, actor: 'a', from: 'decided', to: 'verified', reason: 'r' }, { at: T, actor: 'a', from: 'verified', to: 'published', reason: 'r' }, { at: T2, actor: 'a', from: 'published', to: 'reused', reason: 'r' }];
  };
  const goodReused = world(); reused(goodReused.cases[0].data);
  const gr = run(goodReused); if (gr.length) bad('SC-CLL-SELF', 'thế giới tốt (reused)', 'bị báo: ' + gr.map((f) => `${f.id} ${f.msg}`).join(' | '));
  const MUT = [
    ['SC-CLL-1', 'tên tệp lệch id', (w) => { w.repos[0].observations[0].file = 'docs/learning/obs-0002.json'; }],
    ['SC-CLL-1', 'id quan sát khác repo', (w) => { w.repos[0].name = 'open-cake'; }],
    ['SC-CLL-1', 'ca đặt ở repo app', (w) => { w.repos[0].cases.push(structuredClone(w.cases[0])); }],
    ['SC-CLL-1', 'tệp sai khuôn trong docs/learning', (w) => { w.repos[0].badFiles.push('docs/learning/obs-1.json'); }],
    ['SC-CLL-1', 'mảnh biên nhận sai schema', (w) => { w.repos[0].receipts[0].data.core_change = 'maybe'; }],
    ['SC-CLL-2', 'trùng id quan sát', (w) => { w.repos[0].observations.push({ ...structuredClone(w.repos[0].observations[0]) }); }],
    ['SC-CLL-2', 'case_ref trỏ ca không có', (w) => { w.cases = []; }],
    ['SC-CLL-2', 'ca không liệt kê ngược quan sát', (w) => { const o = structuredClone(w.repos[0].observations[0]); o.file = 'docs/learning/obs-0002.json'; o.data.id = 'open-ketoan:obs-0002'; w.repos[0].observations.push(o); }],
    ['SC-CLL-2', 'ca trỏ quan sát không có', (w) => { w.cases[0].data.observation_refs.push('open-ketoan:obs-0009'); }],
    ['SC-CLL-2', 'merged_into trỏ ca không có', (w) => { Object.assign(w.cases[0].data, { status: 'merged', merged_into: 'cll:0009' }); w.cases[0].data.history.push({ at: T, actor: 'a', from: 'triaged', to: 'merged', reason: 'r' }); }],
    ['SC-CLL-2', 'vòng gộp', (w) => { const b = structuredClone(w.cases[0]); b.file = 'docs/learning/cases/cll-0002.json'; Object.assign(b.data, { id: 'cll:0002', status: 'merged', merged_into: 'cll:0001' }); b.data.history.push({ at: T, actor: 'a', from: 'triaged', to: 'merged', reason: 'r' }); Object.assign(w.cases[0].data, { status: 'superseded', superseded_by: 'cll:0002' }); w.cases[0].data.history.push({ at: T, actor: 'a', from: 'triaged', to: 'superseded', reason: 'r' }); w.cases.push(b); }],
    ['SC-CLL-2', 'alias là khoá chính của ca đang mở khác', (w) => { const b = structuredClone(w.cases[0]); b.file = 'docs/learning/cases/cll-0002.json'; Object.assign(b.data, { id: 'cll:0002', capability_key: 'view.form.field', observation_refs: ['open-ketoan:obs-0001'] }); w.cases[0].data.aliases = ['view.form.field']; w.cases.push(b); }],
    ['SC-CLL-2', 'biên nhận trỏ ca không có', (w) => { w.repos[0].receipts[0].data.case_refs = ['cll:0009']; }],
    ['SC-CLL-3', 'verified chỉ có bằng chứng skip', (w) => { reused(w.cases[0].data); w.cases[0].data.evidence_refs = [{ kind: 'test', ref: 't', result: 'skip' }]; }],
    ['SC-CLL-3', 'app nguồn tự dùng lại', (w) => { reused(w.cases[0].data); w.cases[0].data.adoption_refs[0].app = 'open-ketoan'; }],
    ['SC-CLL-3', 'dùng lại không có bằng chứng pass', (w) => { reused(w.cases[0].data); w.cases[0].data.adoption_refs[0].evidence = [{ kind: 'test', ref: 't', result: 'unknown' }]; }],
    ['SC-CLL-3', 'app tiềm năng ghi là xác nhận', (w) => { w.cases[0].data.confirmed_apps.push('open-kiot'); }],
    ['SC-CLL-3', 'đổi trạng thái không thêm lịch sử', (w) => { reused(w.cases[0].data); w.cases[0].data.history.pop(); }],
    ['SC-CLL-3', 'lịch sử đứt', (w) => { reused(w.cases[0].data); w.cases[0].data.history[2].from = 'triaged'; }],
    ['SC-CLL-3', 'lịch sử ngược thời gian', (w) => { reused(w.cases[0].data); w.cases[0].data.history[1].at = '2026-12-01T10:00:00+07:00'; }],
  ];
  for (const [id, name, f] of MUT) { const w = world(); f(w); const got = run(w); if (!got.some((x) => x.id === id)) bad('SC-CLL-SELF', name, `cần ${id}, được: ${got.map((x) => x.id).join(', ') || 'không báo gì'}`); }
  // repo không có platform: tham chiếu ca ⇒ cảnh báo không kiểm được, không phải ĐẠT ngầm
  const noPlat = analyze(world().repos.slice(0, 1), null).findings;
  if (!noPlat.some((f) => f.level === 'warn' && f.msg.startsWith('không kiểm được'))) bad('SC-CLL-SELF', 'thiếu ca platform', 'phải báo "không kiểm được"');

  // 3. Cổng SC-CLL-4
  const cmap = new Map([['cll:0001', { decision: { state: 'approved' } }], ['cll:0002', { decision: { state: 'pending' } }]]);
  const fr = (o) => ({ file: 'docs/receipts/w.json', data: { ...structuredClone(vOf('CapabilityLearningFragment')[0]), ...o } });
  const G = [
    ['thiếu base / head', 'fail', () => gate('core', null, [], cmap)],
    ['lõi đổi, không biên nhận', 'fail', () => gate('core', ['packages/platform/src/a.ts'], [], cmap)],
    ['lõi đổi, biên nhận not_applicable có lý do', 'pass', () => gate('core', ['packages/platform/src/a.ts'], [fr({ applicability: 'not_applicable', reason: 'sửa lỗi lõi thuần, đi FL', searched: [], core_first_route: 'none', core_change: 'yes', observation_refs: [] })], cmap)],
    ['đường A, ca chưa duyệt', 'fail', () => gate('core', ['packages/x/a.ts'], [fr({ core_first_route: 'A', core_change: 'yes', case_refs: ['cll:0002'] })], cmap)],
    ['đường A, ca approved', 'pass', () => gate('core', ['packages/x/a.ts'], [fr({ core_first_route: 'A', core_change: 'yes', case_refs: ['cll:0001'] })], cmap)],
    ['đường A, không có ca platform', 'fail', () => gate('core', ['packages/x/a.ts'], [fr({ core_first_route: 'A', core_change: 'yes', case_refs: ['cll:0001'] })], null)],
    ['app chạm core-candidate, không biên nhận', 'fail', () => gate('app', ['apps/api/src/core-candidate/x.ts'], [], cmap)],
    ['app không chạm lõi', 'pass', () => gate('app', ['apps/api/src/x.ts', 'packages/contracts/x.ts'], [], cmap)],
    ['biên nhận sai schema không tính', 'fail', () => gate('core', ['packages/x/a.ts'], [fr({ core_change: 'maybe' })], cmap)],
  ];
  for (const [name, want, f] of G) { const got = f().some((x) => x.level === 'fail') ? 'fail' : 'pass'; if (got !== want) bad('SC-CLL-SELF', `cổng: ${name}`, `cần ${want}, được ${got}`); }

  // 4. Fixture đĩa: phạm vi + đọc tệp
  const FX = join(ROOT, 'tools/fixtures/capability');
  const sc = (d) => scopeOf(join(FX, d));
  if (sc('app-ok').kind !== 'app' || sc('app-ok').name !== 'open-demo') bad('SC-CLL-SELF', 'fixture app-ok', `phạm vi ${JSON.stringify(sc('app-ok'))}`);
  // [2026-12-12 02:08 PM Johnny Chu - Chu Hoàng Anh] BAS-05 — capability-check: đường --repo tương đối không cắt sai chỗ ghim lõi
  // đường dẫn tương đối phải cho cùng lý do như đường tuyệt đối (PHASE-006 phát hiện 6)
  const tuongDoi = scopeOf(relative(process.cwd(), join(FX, 'app-ok')) || '.');
  if (tuongDoi.why !== sc('app-ok').why) bad('SC-CLL-SELF', 'đường tương đối', `lý do lệch: ${tuongDoi.why}`);
  if (sc('php-out').kind !== 'out') bad('SC-CLL-SELF', 'fixture php-out', 'repo PHP phải ngoài phạm vi');
  if (sc('core-alias').kind !== 'core' || sc('core-alias').name !== 'open-silk') bad('SC-CLL-SELF', 'fixture core-alias', `cần core / open-silk, được ${JSON.stringify(sc('core-alias'))}`);
  if (scopeOf(ROOT).kind !== 'platform') bad('SC-CLL-SELF', 'repo này', 'phải nhận là platform');
  const disk = loadRepo(join(FX, 'app-ok'));
  const df = analyze([disk], []).findings.filter((f) => f.level === 'fail');
  if (disk.observations.length !== 1 || disk.badFiles.length !== 1 || !df.some((f) => f.where.endsWith('ghi-chu.json')) || df.length !== 1) bad('SC-CLL-SELF', 'fixture app-ok', `đọc ${disk.observations.length} quan sát, ${disk.badFiles.length} tệp lạ; phát hiện: ${df.map((f) => f.where + ' ' + f.msg).join(' | ')}`);

  // 5. Báo cáo tất định: cùng đầu vào, đảo thứ tự ⇒ cùng mã băm; thiếu mẫu số ⇒ not_measured
  const w1 = world(); const w2 = world(); w2.repos.reverse();
  const r1 = buildReport(w1.repos, w1.cases, ['open-kiot']); const r2 = buildReport(w2.repos, w2.cases, ['open-kiot']);
  if (r1.digest !== r2.digest) bad('SC-CLL-SELF', 'báo cáo', 'đảo thứ tự đầu vào làm đổi mã băm');
  if (r1.metrics.cross_app_reuse.status !== 'not_measured') bad('SC-CLL-SELF', 'báo cáo', 'mẫu số 0 phải là not_measured');
  if (!r1.coverage.some((c) => c.repo === 'open-kiot' && c.status === 'missing')) bad('SC-CLL-SELF', 'báo cáo', 'repo thiếu phải hiện "missing"');
  const r3 = buildReport(goodReused.repos, goodReused.cases);
  if (r3.metrics.cross_app_reuse.value !== 100 || r3.metrics.time_to_reuse_days.value !== 14) bad('SC-CLL-SELF', 'báo cáo', `chỉ số sai: ${JSON.stringify(r3.metrics)}`);

  // BAS-04 — SC-CLL-MAP: một bảng đúng ⇒ 0 cảnh báo; mỗi đột biến ⇒ đúng cảnh báo của nó; luôn mức warn (advisory, Q-BAS-5)
  const H = '| Năng lực | Yêu cầu | Câu tra VI / EN | Bản ghim | Chỉ mục | Tìm thấy | Quyết định | Lý do | PR | Bằng chứng |\n|---|---|---|---|---|---|---|---|---|---|\n';
  const goodMap = H + '| chứng từ điều chuyển | §3 | chuyển kho / stock transfer | 0.8.0-beta.20 | OK | import … | REUSE | đúng trách nhiệm | | |\n| duyệt theo cửa hàng | §6 |  |  | — | — | C | chính sách riêng | | |\n';
  const gm = mapFindings(goodMap);
  if (gm.length) bad('SC-CLL-MAP', 'vector đúng', `bị báo: ${gm.map((f) => f.msg).join('; ')}`);
  const MAP_MUT = [
    ['hàng ví dụ còn sót', H + '| <vd: x> | | | | | | | | | |\n', /hàng ví dụ/],
    ['chưa quyết', H + '| a | | q | 1 | OK | | chưa quyết — ứng viên REUSE | | | |\n', /chưa quyết/],
    ['quyết định sai', H + '| a | | q | 1 | OK | | dùng lại | | | |\n', /không hợp lệ/],
    ['thiếu câu tra', H + '| a | | | 1 | OK | | REUSE | | | |\n', /thiếu câu tra/],
    ['chỉ mục sai', H + '| a | | q | 1 | ok rồi | | REUSE | | | |\n', /chỉ mục/],
    ['BLOCKED', H + '| a | | q | 1 | OK | | A | BLOCKED chờ duyệt | | |\n', /BLOCKED/],
    ['NOT_APPLICABLE không lý do', H + '| a | | q | 1 | OK | NOT_APPLICABLE | REUSE | | | |\n', /NOT_APPLICABLE/],
    ['thiếu cột', '| Năng lực | x |\n|---|---|\n', /thiếu cột/],
  ];
  for (const [name, md, re] of MAP_MUT) {
    const f = mapFindings(md);
    if (!f.some((x) => re.test(x.msg))) bad('SC-CLL-MAP', `đột biến ${name}`, 'lọt');
    if (f.some((x) => x.level !== 'warn')) bad('SC-CLL-MAP', `đột biến ${name}`, 'phải là warn (advisory, Q-BAS-5)');
  }
  if (!mapFindings(null, { hasStarter: true }).length) bad('SC-CLL-MAP', 'thiếu map khi đã cài Starter', 'lọt');
  if (mapFindings(null).length) bad('SC-CLL-MAP', 'repo không dùng Starter', 'không được báo');
  if (mapFindings(H + '| a | | q | 1 | OK | | NOT_APPLICABLE | app không giữ kho | | |\n').length) bad('SC-CLL-MAP', 'NOT_APPLICABLE có lý do', 'là quyết định hợp lệ, không được báo');
  if (!mapFindings(H + '| a | | q | 1 | OK | | NOT_APPLICABLE | | | |\n').length) bad('SC-CLL-MAP', 'NOT_APPLICABLE không lý do ở cột quyết định', 'lọt');
  const util = utilizationSelfTest(); for (const m of util.bad) bad('SC-CLL-SELF', 'khai thác năng lực lõi', m);
  const tplMap = join(ROOT, 'templates/business-app-starter/docs/CAPABILITY-MAP.md');
  if (isFile(tplMap) && !mapFindings(readFileSync(tplMap, 'utf8')).some((x) => /hàng ví dụ/.test(x.msg))) bad('SC-CLL-MAP', 'mẫu Starter', 'mẫu chưa điền phải bị nhắc hàng ví dụ');

  const counts = `${V.cases.reduce((n, c) => n + c.valid.length, 0)} vector đúng · ${V.cases.reduce((n, c) => n + c.invalid.length, 0)} vector sai · ${MUT.length} đột biến · ${G.length} ca cổng · ${MAP_MUT.length} đột biến SC-CLL-MAP · ${util.counts}`;
  return { out, counts };
}

/* ── CLI ─────────────────────────────────────────────────────────────────── */
const argv = process.argv.slice(2);
const arg = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const flag = (k) => argv.includes(`--${k}`);
const asJson = flag('json');
const platformCasesFrom = (dir) => loadRepo(dir).cases;

{
  const result = { schema: 'bizcity_conformance_report@1', tool: 'capability-check', tool_version: '0.2.0', standard: 'bizcity_capability_learning@1', ran_at: new Date().toISOString() };
  if (flag('utilization')) {
    const list = (arg('repos') ?? arg('repo') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!list.length || list.some((d) => !isDir(d))) { console.error('--utilization cần --repos <thư mục,…> có thật'); process.exit(2); }
    const all = list.map((d) => ({ repo: canonicalName(basename(git(d, ['remote', 'get-url', 'origin']) ?? resolve(d)).replace(/\.git$/, '')), /* [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 */ ...measureRepo(d, checkRun) }));
    if (arg('out')) writeFileSync(arg('out'), matrixMarkdown(all) + '\n');
    console.log(asJson ? JSON.stringify({ schema: 'bizcity_framework_utilization@0', standard: 'bizcity_capability_learning@1', ran_at: new Date().toISOString(), repos: all }, null, 2) : [...all.map(describe), '', matrixMarkdown(all)].join('\n'));
  } else if (flag('collect')) {
    const list = (arg('repos') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const repos = []; const missing = [];
    for (const d of list) { if (isDir(d)) repos.push(loadRepo(d)); else missing.push(basename(d)); }
    const plat = repos.find((r) => r.kind === 'platform') ?? loadRepo(ROOT);
    if (!repos.includes(plat)) repos.push(plat);
    const rep = buildReport(repos, plat.cases, missing);
    const md = reportMarkdown(rep);
    if (arg('out')) writeFileSync(arg('out'), md);
    if (asJson) console.log(JSON.stringify(rep, null, 2)); else if (flag('report') && !arg('out')) console.log(md); else console.log(`đã gom ${repos.length} repo (${missing.length} thiếu) · ${rep.capability.length} năng lực · ${rep.findings.filter((f) => f.level === 'fail').length} chặn${arg('out') ? ' · ghi ' + arg('out') : ''}`);
    process.exitCode = rep.findings.some((f) => f.level === 'fail') ? 1 : 0;
  } else if (arg('repo') && !isDir(arg('repo'))) {
    Object.assign(result, { lane: 'repo', scope: arg('repo'), checks: [{ id: 'SC-CLL-1', status: 'fail' }], findings: [{ id: 'SC-CLL-1', level: 'fail', where: arg('repo'), msg: 'không có thư mục này — không kiểm được, không PASS' }], verdict: 'KHÔNG ĐẠT' });
    process.exitCode = print(result, asJson);
  } else if (arg('repo')) {
    const repo = loadRepo(arg('repo'));
    const plat = arg('platform') ? platformCasesFrom(arg('platform')) : platformCasesFrom(ROOT);
    let findings = [];
    if (repo.kind === 'out') findings = [];
    else {
      findings = analyze(repo.kind === 'platform' ? [repo] : [repo], repo.kind === 'platform' ? repo.cases : plat).findings;
      if (flag('strict')) {
        const b = arg('base'); const h = arg('head');
        const changed = b && h ? git(repo.dir, ['diff', '--name-only', `${b}...${h}`])?.split('\n').filter(Boolean) ?? null : null;
        const frags = (changed ?? []).filter((f) => /^docs\/receipts\/.+\.json$/.test(f)).map((f) => repo.receipts.find((r) => r.file === f)).filter(Boolean).map((r) => ({ file: r.file, data: r.data }));
        const cmap = new Map((repo.kind === 'platform' ? repo.cases : plat).filter((c) => c.data).map((c) => [c.data.id, c.data]));
        findings.push(...gate(repo.kind, changed, frags, cmap));
      }
    }
    // BAS-04 — SC-CLL-MAP (advisory): độ đủ docs/CAPABILITY-MAP.md của repo nghiệp vụ dùng Business App Starter. Chạy cả khi CLL coi repo
    //   "ngoài phạm vi" (Starter cài TRƯỚC khi thêm gói lõi); không áp cho repo chuẩn / lõi.
    const mapFile = join(repo.dir, slotStatus(diskIo(repo.dir)).slots.find((s) => s.slot === 'CAPABILITY-MAP').paths[0] ?? 'docs/CAPABILITY-MAP.md');
    const usesStarter = isFile(mapFile) || isFile(join(repo.dir, 'docs', 'BUSINESS-SPEC.md'));
    const mapApplies = usesStarter && repo.kind !== 'platform' && repo.kind !== 'core';
    if (mapApplies) findings.push(...mapFindings(isFile(mapFile) ? readFileSync(mapFile, 'utf8') : null, { hasStarter: true }));
    const ids = [...(flag('strict') ? ['SC-CLL-1', 'SC-CLL-2', 'SC-CLL-3', 'SC-CLL-4'] : ['SC-CLL-1', 'SC-CLL-2', 'SC-CLL-3']), 'SC-CLL-MAP'];
    const st = (id) => (id === 'SC-CLL-MAP' ? (!mapApplies ? 'skip' : findings.some((f) => f.id === id) ? 'warn' : 'pass')
      : repo.kind === 'out' ? 'skip' : findings.some((f) => f.id === id && f.level === 'fail') ? 'fail' : findings.some((f) => f.id === id) ? 'warn' : 'pass');
    Object.assign(result, { lane: flag('strict') ? 'strict' : 'repo', app_id: repo.name, scope: `${repo.kind} — ${repo.why}`,
      checks: ids.map((id) => ({ id, status: st(id), note: repo.kind === 'out' ? 'ngoài phạm vi' : `${repo.observations.length} quan sát · ${repo.receipts.length} biên nhận${repo.kind === 'platform' ? ` · ${repo.cases.length} ca` : ''}${repo.observations.length + repo.receipts.length + repo.cases.length ? '' : ' — chưa có bản ghi, ĐẠT không có nghĩa là đã áp dụng'}` })),
      findings, verdict: repo.kind === 'out' ? 'KHÔNG ÁP DỤNG' : findings.some((f) => f.level === 'fail') ? 'KHÔNG ĐẠT' : 'ĐẠT' });
    process.exitCode = print(result, asJson);
  } else {
    const { out, counts } = selfTest();
    const ids = ['SC-CLL-1', 'SC-CLL-SELF', 'SC-CLL-MAP'];
    Object.assign(result, { lane: 'vector', scope: 'schema/capability-learning + tools/fixtures/capability',
      checks: ids.map((id) => ({ id, status: out.some((x) => x.id === id) ? 'fail' : 'pass', ...(id === 'SC-CLL-SELF' ? { note: counts } : {}) })),
      findings: out, verdict: out.length ? 'KHÔNG ĐẠT' : 'ĐẠT' });
    process.exitCode = print(result, asJson);
  }
}
