// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-14 05:05 PM Johnny Chu - Chu Hoàng Anh] MAT-12 — Silk Coverage Gate (mức nhắc) và bảng đo tiếp nhận nghiệp vụ: thay đổi chạm nghiệp vụ đã có quyết định Silk chưa.
//   Quyết định suy từ chính diff (thêm sợi = CREATE, sửa sợi = EVOLVE); chỉ REUSE và NO-OP mới cần một dòng `Silk:` trong commit hoặc mô tả PR.
//   Chỉ đọc Git, không gọi mạng, không lập sổ. Cổng đoán theo đường dẫn nên có thể sai: vì vậy mặc định chỉ nhắc.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parse, prefetch, refsOf, textAt } from '../silk.mjs';
import { reconcileSilk } from './silk-reconcile.mjs';
import { diffDecisions, gateConfig, noopProblems, ownSilks, reuseProblems } from './silk-gate-check.mjs';

const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const tryGit = (repo, args) => { try { return git(repo, args); } catch { return null; } };
const lines = (s) => (s ?? '').split('\n').filter(Boolean);
const ID = /^(?:[\w.-]+\/[\w.-]+:)?[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/;
const FILE_EXT = /\.(m?js|cjs|tsx?|jsx|md|json|sql|php|ya?ml|css|html?)$/; // [2026-12-18 02:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-2 — tên tệp (agents-block.mjs) không phải Silk ID (ca thật #1916)

// Dấu hiệu nghiệp vụ theo đường dẫn. Giao diện, kiểm thử, cấu hình, tài liệu khác không phải dấu hiệu.
const isTest = (f) => /(^|\/)(tests?|__tests__|e2e)\/|\.(test|spec|e2e)\.[a-z]+$/.test(f); // [2027-01-01 06:15 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — e2e cũng là test (báo nhầm thật open-kiot #330)
const SIGNALS = [
  ['đặc tả', (f) => /(^|\/)BUSINESS-SPEC\.md$/.test(f) || /^docs\/nghiem-thu\/.+\/NT-[^/]+\.md$/.test(f)],
  ['quy tắc domain', (f) => /(^|\/)domain\/.+\.(ts|js|mjs|php)$/.test(f) && !isTest(f)],
];
// [2027-01-01 05:54 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — ADR được chốt (dòng thêm vào có chữ duyệt) là tri thức dù chưa có mã: open-kiot #337, #340. ADR đề xuất, sửa chính tả thì không.
const ADR = /(^|\/)adr\/[^/]+\.md$/i;
const DECIDED = /(?<!\p{L})(?:chấp nhận|đã duyệt|đã chốt|chủ dự án (?:duyệt|chốt)|accepted)(?!\p{L})/iu;
const SOURCE_CODE = (f) => /(^|\/)src\/.+\.(ts|mts|js|mjs|php)$/.test(f) && !/(^|\/)(web|web-shell|ui|ui-kit|tools|scripts)\//.test(f) && !isTest(f);
// [2027-01-01 05:54 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — lần gộp đồng bộ từ nhánh chung (main, dev…), khác lần gộp nhánh con của chính PR
const SYNC_MERGE = /(^|[\s'"\/])(main|master|dev|staging)(?=['"\s]|$)/i;
const SMALL_EDIT = 5;
/** Migration đổi cấu trúc hay ràng buộc; migration chỉ có chú thích thì không tính. */
const changesSchema = (sql) => /\b(CREATE\s+(OR\s+REPLACE\s+)?(TABLE|VIEW|FUNCTION|TRIGGER)|ADD\s+COLUMN|ADD\s+CONSTRAINT|CHECK\s*\()/i.test(sql.replace(/--[^\n]*/g, '').replace(/'(?:[^']|'')*'/g, ''));

/** Đọc các dòng `Silk: …`. Nhận cả cách viết cũ (`Silk: <id>`, `Silk: không — lý do`, `Silk: dùng owner/repo:id`). */
export function parseDecisions(text) {
  const out = [];
  for (const m of String(text ?? '').matchAll(/^[ \t>*-]*\**Silk:\**[ \t]*(.+)$/gim)) {
    const raw = m[1].replace(/<!--.*?-->/g, '').replace(/[`*]/g, '').trim();
    if (!raw) continue;
    const no = /^(NO-?OP|không)(?![\p{L}\d])[\s—–:-]*(.*)$/iu.exec(raw);
    if (no) { out.push({ decision: 'NO-OP', ids: [], reason: no[2].trim() }); continue; }
    const kw = /^(CREATE|EVOLVE|REUSE|dùng)\s+(.+)$/i.exec(raw);
    // [2026-12-18 02:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-1 — `id@x.y.z` (version đã dùng) và `R03` (quy tắc đã dùng) là bằng chứng của REUSE
    const tokens = (kw ? kw[2] : raw).split(/[\s,·;()]+/);
    const ids = []; const versions = {};
    for (const t of tokens) { const m = /^(.+?)(?:@(\d+\.\d+\.\d+))?$/.exec(t); if (m && ID.test(m[1]) && !FILE_EXT.test(m[1])) { ids.push(m[1]); if (m[2]) versions[m[1]] = m[2]; } }
    const rules = tokens.filter((t) => /^R\d{1,3}$/.test(t));
    const word = kw?.[1].toUpperCase();
    if (!word && !ids.length) continue; // [2026-12-18 02:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-2 — dòng "Silk: …" văn xuôi (không từ khoá, không ID) không phải quyết định
    out.push({ decision: !word ? 'ID' : word === 'DÙNG' ? 'REUSE' : word, ids, reason: '', versions, rules });
  }
  return out;
}

// Sợi theo mã cây docs/silk: nhiều merge dùng chung một cây, chỉ đọc một lần.
// [2027-01-01 05:54 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — `…LOI-DA-GAP.md#L-213` trong Cảnh báo là liên kết bài học, không phải nguồn quy tắc: trước đây mọi PR thêm một dòng sổ lỗi ở open-backend bị báo MISSING (16/30 PR chạm sổ)
const LESSON = /\.md#L-\d+$/;
const citedCache = new Map();
function citedAt(repo, ref, dir) {
  const key = `${repo}|${tryGit(repo, ['rev-parse', `${ref}:${dir}`])?.trim() ?? 'none'}`;
  if (!citedCache.has(key)) citedCache.set(key, silkFiles(repo, ref, dir).flatMap((p) => { const s = parse(textAt(repo, ref, p) ?? ''); return s ? refsOf(s.body).filter((r) => !LESSON.test(r)).map((r) => ({ id: s.meta.id, ref: r.split('#')[0] })) : []; }));
  return citedCache.get(key);
}
const silkFiles = (repo, ref, dir) => lines(tryGit(repo, ['ls-tree', '--name-only', ref, `${dir}/`])).filter((p) => p.endsWith('.silk.md'));

/**
 * Xét thay đổi base...head. status: NOT_BUSINESS | COVERED | MISSING | INVALID | UNKNOWN (không đọc được Git).
 * `body` là mô tả PR nếu có; thông điệp commit luôn được đọc.
 */
export function gate(repo, { base = 'origin/main', head = 'HEAD', body = '', dir = 'docs/silk', library = null, paths = [] } = {}) {
  const from = tryGit(repo, ['merge-base', base, head])?.trim();
  head = tryGit(repo, ['rev-parse', `${head}^{commit}`])?.trim() ?? head;
  const names = from && tryGit(repo, ['diff', '--name-status', '--no-renames', from, head, '--']);
  if (names === null || names === undefined) return { status: 'UNKNOWN', signals: [], decisions: [], problems: [`không đọc được ${base}...${head}`], codes: ['GIT_UNREADABLE'] };
  const changed = lines(names).map((l) => { const [state, path] = l.split('\t'); return { state, path }; });
  prefetch(repo, [...new Set([from, head])].flatMap((c) => silkFiles(repo, c, dir).map((p) => [c, p, true])));
  const at = (ref, path) => tryGit(repo, ['show', `${ref}:${path}`]) ?? '';

  const signals = new Map();
  const mark = (path, why) => { if (!signals.has(path)) signals.set(path, why); };
  const cited = citedAt(repo, from, dir);
  const conf = gateConfig(repo, from, dir, paths); const extra = conf.paths; // [2026-12-18 02:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-1 — đường nghiệp vụ riêng của repo (đọc ở base)
  for (const { state, path } of changed) {
    if (path.startsWith(`${dir}/`)) continue;
    // Phiếu cũ chỉ sửa vài dòng (đổi trạng thái, giữ chỗ) không phải nghiệp vụ mới
    if (state === 'M' && /^docs\/nghiem-thu\//.test(path) && Number((tryGit(repo, ['diff', '--numstat', from, head, '--', path]) ?? '').split('\t')[0]) <= SMALL_EDIT) continue;
    for (const [why, hit] of SIGNALS) if (hit(path)) mark(path, why);
    if (!isTest(path) && extra.some((re) => re.test(path))) mark(path, 'đường nghiệp vụ của repo');
    const c = isTest(path) ? null : cited.find((x) => (x.ref.endsWith('/') ? path.startsWith(x.ref) : x.ref === path));
    if (c) mark(path, `sợi ${c.id} đang dẫn`);
    if (state !== 'D' && ADR.test(path) && lines(tryGit(repo, ['diff', '-U0', from, head, '--', path])).some((l, i, all) => /^\+(?!\+\+)/.test(l) && DECIDED.test(l) && !all.some((o) => /^-(?!--)/.test(o) && DECIDED.test(o) && fold(o) === fold(l)))) mark(path, 'quyết định đã chốt');
    if (state === 'A' && /migrations?\/.+\.sql$/.test(path) && changesSchema(at(head, path))) mark(path, 'migration đổi cấu trúc');
  }

  // [2026-12-16 11:51 AM Johnny Chu - Chu Hoàng Anh] MAT-12 — quy tắc bị chạm: đọc như silk reconcile (vùng ký hiệu × diff -U0) trên các sợi dẫn tệp đổi.
  //   Ca thật open-ketoan #1893: mô tả ghi "Silk NO-OP" trong khi diff đổi hàm mà 9 quy tắc của sợi giá bán đang dẫn.
  const state = new Map(changed.map((c) => [c.path, c.state]));
  const view = { changed: (p) => (!state.has(p) ? 'SAME' : state.get(p) === 'D' ? 'GONE' : 'CHANGED'), show: (p) => at(head, p), diff: (p) => tryGit(repo, ['diff', '-U0', from, head, '--', p]) ?? '' };
  const hit = (ref) => (ref.endsWith('/') ? [...state.keys()].some((p) => p.startsWith(ref)) : state.has(ref));
  const rulesTouched = [];
  for (const id of [...new Set(cited.filter((c) => hit(c.ref)).map((c) => c.id))].sort()) {
    const s = parse(at(from, `${dir}/${id}.silk.md`)); if (!s) continue;
    const rules = reconcileSilk(s.meta, s.body, view).rules.filter((r) => r.state === 'review').map((r) => r.id);
    if (rules.length) rulesTouched.push({ id, rules });
  }

  // [2026-12-18 02:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-1 — quyết định suy từ diff và quyết định khai đều qua phần kiểm theo loại (silk-gate-check.mjs)
  const decisions = []; const problems = []; const warnings = []; const unknowns = []; const codes = [];
  const take = (bucket, items) => { for (const x of items) { bucket.push(x.msg); codes.push(x.code); } };
  // [2026-12-18 06:42 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-6b — sợi chỉ đổi qua lần gộp nhánh khác (đồng bộ main / dev) không phải quyết định của PR: không INVALID, không COVERED, chỉ nhắc (ca thật open-ketoan #1988)
  const inherited = (id) => { const own = tryGit(repo, ['log', '--first-parent', '--no-merges', '--format=%H', `${from}..${head}`, '--', `${dir}/${id}.silk.md`]); return own !== null && !own.trim(); };
  const viaMerge = new Map();
  for (const d of diffDecisions(repo, { from, head, dir, changed })) {
    if (inherited(d.ids[0])) { viaMerge.set(d.ids[0], d); continue; }
    take(problems, d.problems); decisions.push({ decision: d.decision, ids: d.ids, from: d.from });
  }
  const own = ownSilks(repo, head, dir);
  const touched = new Map(decisions.map((d) => [d.ids[0], d.decision]));
  // [2026-12-18 02:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-2 — chỉ commit của chính nhánh (--first-parent): dòng Silk của PR khác mà nhánh nhận về từ main không phải quyết định của PR này (ca thật #1943)
  const text = `${tryGit(repo, ['log', '--first-parent', '--format=%B', `${from}..${head}`]) ?? ''}\n${body}`;
  const said = parseDecisions(text);
  // [2027-01-01 05:54 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — sợi do nhánh con của chính PR làm: tính khi mô tả PR khai đích danh (cuốn lên); nhận từ main / dev thì không khai thành của mình được
  const fromLane = (id) => lines(tryGit(repo, ['log', '--first-parent', '--merges', '--diff-merges=first-parent', '-s', '--format=%s', `${from}..${head}`, '--', `${dir}/${id}.silk.md`])).some((s) => !SYNC_MERGE.test(s));
  for (const id of new Set(said.flatMap((d) => d.ids))) {
    const d = viaMerge.get(id);
    if (d && fromLane(id)) { viaMerge.delete(id); take(problems, d.problems); decisions.push({ decision: d.decision, ids: d.ids, from: d.from }); touched.set(id, d.decision); }
  }
  for (const id of viaMerge.keys()) take(warnings, [{ code: 'INHERITED_VIA_MERGE', msg: `${id}: sợi đổi qua lần gộp nhánh khác, không phải quyết định của PR này — không tính (nhánh con của chính PR này làm thì khai "Silk: CREATE|EVOLVE ${id}" ở mô tả PR)` }]);
  const nested = nestedDecisions(repo, { base, from, head }).filter((d) => (d.decision === 'NO-OP' ? !said.length : d.ids.some((id) => !said.some((s) => s.ids.includes(id)))));
  if (nested.length) take(warnings, [{ code: 'NESTED_DECISION', msg: `nhánh con đã gộp có quyết định Silk chưa cuốn lên: ${[...new Set(nested.map((d) => `${d.decision} ${d.ids.join(', ') || `— ${d.reason}`}`))].slice(0, 5).join(' · ')} — chép từng dòng vào mô tả PR` }]);
  for (const d of said) {
    const x = declared(d, { own, touched, library, business: signals.size > 0, dir });
    take(problems, x.problems); take(unknowns, x.unknowns); take(warnings, x.warnings); decisions.push(...x.decisions);
  }
  const kept = new Set(decisions.filter((d) => d.decision !== 'NO-OP').flatMap((d) => d.ids));
  // [2026-12-16 11:51 AM Johnny Chu - Chu Hoàng Anh] MAT-12 — NO-OP mà chạm quy tắc của sợi không được sửa ⇒ nhắc đọc lại (không đổi trạng thái: đổi mã không đổi luật vẫn là NO-OP đúng)
  // [2026-12-20 12:13 AM Johnny Chu - Chu Hoàng Anh] SCG-8 — NO-OP chạm quy tắc có mã NOOP_TOUCHES_RULES: chạy bóng đếm được, không đổi trạng thái (ca thật open-ketoan #2050, #2062)
  if (decisions.some((d) => d.decision === 'NO-OP')) { for (const r of rulesTouched) if (!kept.has(r.id)) take(warnings, [{ code: 'NOOP_TOUCHES_RULES', msg: `khai NO-OP nhưng thay đổi chạm ${r.rules.join(', ')} của sợi ${r.id} — luật đổi thì sửa sợi (EVOLVE), không đổi thì ghi rõ trong lý do` }]); }
  // [2027-01-01 05:54 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — nhiều ý định mà chỉ khai một: nêu đúng sợi còn sót; NO-OP trên ADR đã chốt thì nhắc đọc lại
  else if (kept.size) { // một dòng cho cả PR, không mỗi sợi một dòng
    const left = rulesTouched.filter((r) => !kept.has(r.id));
    if (left.length) take(warnings, [{ code: 'RULES_TOUCHED_UNDECLARED', msg: `thay đổi còn chạm ${left.slice(0, 5).map((r) => `${r.id} ${r.rules.join(', ')}`).join(' · ')}${left.length > 5 ? ` … (${left.length} sợi)` : ''} mà chưa khai — mỗi sợi một dòng Silk: (REUSE nếu luật giữ nguyên, EVOLVE nếu đổi)` }]);
  }
  const adrs = [...signals].filter(([, why]) => why === 'quyết định đã chốt').map(([p]) => p);
  if (adrs.length && !kept.size && decisions.length) take(warnings, [{ code: 'NOOP_TOUCHES_DECISION', msg: `khai NO-OP nhưng ${adrs.slice(0, 3).join(', ')} vừa được chốt — có luật nghiệp vụ hay bất biến thì ghi vào sợi ngay, không chờ mã` }]);
  if (conf.state === 'invalid') take(warnings, [{ code: 'GATE_CONFIG_INVALID', msg: `${dir}/gate.json không đọc được — đường nghiệp vụ của repo chưa được xét` }]);
  // Repo chưa khai đường nghiệp vụ mà mã nguồn đổi: nói rõ là chưa đủ để kết luận, không đổi trạng thái (không đoán thay repo)
  if (conf.state === 'absent' && !signals.size && !decisions.length && silkFiles(repo, from, dir).length && changed.some((c) => SOURCE_CODE(c.path))) take(warnings, [{ code: 'GATE_PATHS_NOT_CONFIGURED', msg: `mã nguồn đổi nhưng repo chưa khai đường nghiệp vụ (${dir}/gate.json) — "không thấy dấu hiệu" ở đây chưa phải là đã xét` }]);
  // Viết "Silk NO-OP" mà thiếu dấu hai chấm thì máy không đọc được
  if (!decisions.length && /(^|[^\p{L}])Silk\s+(NO-?OP|CREATE|EVOLVE|REUSE)\b/imu.test(text)) warnings.push('có chữ "Silk NO-OP / EVOLVE…" nhưng không đúng dòng máy đọc — viết một dòng riêng: Silk: NO-OP — <lý do> (hoặc Silk: EVOLVE <Silk ID>)');
  // MISSING / INVALID / UNKNOWN không bao giờ là COVERED: quyết định ngoài repo không giải được ⇒ UNKNOWN
  const status = problems.length ? 'INVALID' : unknowns.length ? 'UNKNOWN' : decisions.length ? 'COVERED' : signals.size ? 'MISSING' : 'NOT_BUSINESS';
  return { status, business: signals.size > 0, signals: [...signals].map(([path, why]) => ({ path, why })), decisions, problems: [...new Set(problems)], unknowns: [...new Set(unknowns)], warnings: [...new Set(warnings)], codes: [...new Set(codes)].sort(), rules_touched: rulesTouched };
}

const fold = (l) => l.slice(1).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
/** Dòng `Silk:` trong nhánh con đã gộp (trừ lần đồng bộ từ main / dev và mọi commit base đã có). Chỉ để nhắc, không tính là quyết định của PR. */
function nestedDecisions(repo, { base, from, head }) {
  const tip = tryGit(repo, ['rev-parse', `${base}^{commit}`])?.trim();
  return lines(tryGit(repo, ['log', '--first-parent', '--merges', '--format=%P%x09%s', `${from}..${head}`])).flatMap((l) => {
    const [parents, subject] = l.split('\t'); const [p1, ...others] = parents.split(' ');
    return SYNC_MERGE.test(subject ?? '') ? [] : parseDecisions(tryGit(repo, ['log', '--format=%B', ...others, `^${p1}`, ...(tip ? [`^${tip}`] : [])]) ?? '');
  });
}

/** Một dòng `Silk:` đã khai, kiểm theo loại. `touched`: id → quyết định suy từ diff. */
function declared(d, { own, touched, library, business, dir }) {
  const out = { decisions: [], problems: [], unknowns: [], warnings: [] };
  if (d.decision === 'NO-OP') {
    const n = noopProblems(d.reason, business);
    out.problems.push(...n.problems); out.warnings.push(...n.warnings);
    if (!n.problems.length) out.decisions.push({ ...d, from: 'khai' });
    return out;
  }
  if (!d.ids.length) { out.problems.push({ code: 'DECISION_WITHOUT_ID', msg: `dòng "Silk:" ${d.decision} không có Silk ID hợp lệ` }); return out; }
  for (const id of d.ids) {
    const t = touched.get(id);
    const fail = (code, msg) => out.problems.push({ code, msg });
    if (!id.includes(':') && !own.has(id) && !t) fail('UNKNOWN_ID', `không có sợi "${id}" trong ${dir}`);
    else if (['CREATE', 'EVOLVE'].includes(d.decision) && !t) fail('DECLARED_NOT_IN_DIFF', `khai ${d.decision} ${id} nhưng thay đổi này không sửa sợi đó`);
    else if (d.decision === 'EVOLVE' && t === 'REUSE') fail('EVOLVE_WITHOUT_CHANGE', `khai EVOLVE ${id} nhưng tri thức của sợi không đổi (chỉ ghim lại hoặc sửa ngoài quy tắc / ý định)`);
    else if (d.decision === 'CREATE' && t !== 'CREATE') fail('CREATE_EXISTED', `khai CREATE ${id} nhưng sợi đã có trước thay đổi này`);
    else if (!t) {
      const x = reuseProblems(id, { version: d.versions?.[id], rules: d.rules ?? [] }, own, library);
      out.problems.push(...x.problems); out.unknowns.push(...x.unknowns); out.warnings.push(...x.warnings);
      // [2026-12-26 11:05 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 G9 — giữ version + quy tắc đã khai của REUSE: báo cáo intake ghi `knowledge.silks` từ đây, M4 xuyên repo đọc version từ báo cáo
      if (!x.problems.length && !x.unknowns.length) out.decisions.push({ decision: 'REUSE', ids: [id], from: 'khai', versions: d.versions?.[id] ? { [id]: d.versions[id] } : {}, rules: d.rules ?? [] });
    }
  }
  return out;
}

export function gateReport(r) {
  const out = [];
  const what = { COVERED: '✔ đã có quyết định Silk', MISSING: '! chạm nghiệp vụ, chưa có quyết định Silk', INVALID: '! quyết định Silk chưa khớp', NOT_BUSINESS: '· không thấy dấu hiệu nghiệp vụ, không cần Silk', UNKNOWN: '· CHƯA ĐO' }[r.status];
  out.push(`${what}${r.decisions.length ? `: ${[...new Set(r.decisions.map((d) => `${d.decision}${d.ids.length ? ` ${d.ids.join(', ')}` : ` (${d.reason})`}`))].join(' · ')}` : ''}`);
  for (const p of r.problems) out.push(`  ${p}`);
  for (const w of r.warnings ?? []) out.push(`  ! ${w}`);
  if (r.status === 'MISSING') for (const x of r.rules_touched ?? []) out.push(`  quy tắc bị chạm: ${x.id} ${x.rules.join(', ')} — đọc lại, sửa sợi (EVOLVE) nếu luật đổi`);
  if (r.status === 'MISSING') {
    for (const s of r.signals.slice(0, 5)) out.push(`  ${s.path} (${s.why})`);
    if (r.signals.length > 5) out.push(`  … còn ${r.signals.length - 5}`);
    out.push('  agent làm: skills/business-silk-intake ở bizcity-platform; không có tri thức mới thì thêm vào commit "Silk: NO-OP — <lý do>"');
  }
  return out.join('\n');
}

/** Gộp cổng qua các PR đã merge (mỗi merge commit một lượt). Chỉ đọc được thứ nằm trong Git: dòng `Silk:` chỉ có ở mô tả PR thì không thấy. */
export function intake(repo, { ref = 'origin/main', since, dir = 'docs/silk', match = 'Merge pull request', skip = /from [^\s/]+\/((dev|main|master)$|sync\/)/, library = null } = {}) {
  const raw = tryGit(repo, ['log', '--merges', `--grep=${match}`, ...(since ? [`--since=${since}`] : []), '--format=%H%x09%P%x09%s', ref]);
  if (raw === null) return { status: 'UNKNOWN' };
  const sum = { merges: 0, business: 0, covered: 0, invalid: 0, create: 0, evolve: 0, reuse: 0, no_op: 0 };
  const missing = []; const seen = new Set();
  for (const row of lines(raw)) {
    const [sha, parents, subject] = row.split('\t');
    const [p1, p2] = parents.split(' ');
    if (!p2 || skip.test(subject)) continue;
    for (const c of lines(tryGit(repo, ['rev-list', `${p1}..${p2}`]))) seen.add(c);
    const r = gate(repo, { base: p1, head: p2, dir, library });
    sum.merges++;
    const kinds = new Set(r.decisions.map((d) => d.decision));
    for (const [k, f] of [['CREATE', 'create'], ['EVOLVE', 'evolve'], ['REUSE', 'reuse'], ['NO-OP', 'no_op']]) if (kinds.has(k)) sum[f]++;
    if (!r.business) continue;
    sum.business++;
    if (r.status === 'COVERED') sum.covered++;
    else { if (r.status === 'INVALID') sum.invalid++; missing.push({ commit: sha.slice(0, 9), subject, why: r.signals.slice(0, 3).map((s) => `${s.path} (${s.why})`) }); }
  }
  // Commit nghiệp vụ không nằm trong PR nào ở trên (đẩy thẳng lên nhánh chung): báo riêng, không trộn vào tỉ lệ theo PR
  const direct = { business_commits: 0, covered: 0 };
  for (const c of lines(tryGit(repo, ['rev-list', '--no-merges', ...(since ? [`--since=${since}`] : []), ref]))) {
    if (seen.has(c)) continue;
    const r = gate(repo, { base: `${c}^`, head: c, dir });
    if (r.business) { direct.business_commits++; if (r.status === 'COVERED') direct.covered++; }
  }
  return { status: 'OK', since: since ?? null, ...sum, outside_pr: direct, missing };
}

// [2026-12-18 02:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-2 — chạy bóng: cổng trên các PR ĐÃ merge, đọc cả mô tả PR (đầu vào là JSON `gh pr list --json …` xuất sẵn; công cụ không gọi mạng).
//   Chỉ báo cáo, không chặn. Cột `review` gom ca nghi báo nhầm để người xét (không tự kết luận là nhầm).
const NON_BUSINESS_TITLE = /^(docs|chore|refactor|test|style|ci|build|perf|revert)(\(|:|!)/i;
const PROMOTION = /^(dev|main|master|staging)$|^sync\//;
/** Dự phòng khi không có baseRefOid / headRefOid: merge commit (2 cha) ⇒ cha 1 / cha 2; squash / rebase (1 cha) ⇒ cha / chính nó. */
function mergedRange(repo, sha) {
  const parents = sha ? (lines(tryGit(repo, ['rev-list', '--parents', '-n', '1', sha]))[0] ?? '').split(' ').slice(1) : [];
  return parents.length === 2 ? parents : parents.length === 1 ? [parents[0], sha] : null;
}
function suspect(pr, r) {
  if (!['MISSING', 'INVALID', 'UNKNOWN'].includes(r.status)) return null;
  if (NON_BUSINESS_TITLE.test(pr.title ?? '')) return 'tiêu đề kiểu không phải nghiệp vụ';
  if (r.status === 'MISSING' && r.signals.length && r.signals.every((x) => x.why.startsWith('sợi '))) return 'chỉ chạm tệp một sợi đang dẫn';
  return null;
}
/** Chạy bóng cổng trên danh sách PR đã merge. `prs`: mảng { number, title, body, author{login}, headRefName, baseRefName, mergeCommit{oid} }. */
export function shadow(repo, prs, { dir = 'docs/silk', library = null, paths = [] } = {}) {
  const rows = []; const by_status = {}; const by_code = {}; let promotion = 0;
  for (const pr of prs ?? []) {
    if (PROMOTION.test(pr.headRefName ?? '')) { promotion++; continue; }
    // Đúng diff GitHub hiện cho PR: merge-base(baseRefOid, headRefOid)…headRefOid (merge fast-forward thì merge commit chính là commit nhánh PR nhận nhánh khác)
    const range = pr.baseRefOid && pr.headRefOid ? [pr.baseRefOid, pr.headRefOid] : mergedRange(repo, pr.mergeCommit?.oid ?? null);
    const g = range ? gate(repo, { base: range[0], head: range[1], body: pr.body ?? '', dir, library, paths }) : { status: 'UNKNOWN', codes: ['MERGE_NOT_FOUND'], decisions: [], signals: [] };
    const row = { number: pr.number, author: pr.author?.login ?? null, title: String(pr.title ?? '').slice(0, 120), base: pr.baseRefName ?? null, status: g.status, business: !!g.business, codes: g.codes ?? [],
      decisions: [...new Set(g.decisions.map((d) => `${d.decision}${d.ids.length ? ` ${d.ids.join(',')}` : ''}`))], signals: g.signals.length, review: suspect(pr, g), rules_touched: g.rules_touched ?? [] };
    rows.push(row);
    by_status[row.status] = (by_status[row.status] ?? 0) + 1;
    for (const c of row.codes) by_code[c] = (by_code[c] ?? 0) + 1;
  }
  const business = rows.filter((x) => x.business).length;
  return { schema_version: 'bizcity_silk_gate_shadow@1', business_paths_trial: paths, prs: rows.length, promotion_skipped: promotion, business, by_status, by_code, review: rows.filter((x) => x.review).length, rows };
}

/** Chất lượng sợi đang có, tính từ tệp: quy tắc có nguồn và trạng thái cao có bằng chứng. `findings` lấy từ check(). */
export function quality(repo, findings, { ref = 'origin/main', dir = 'docs/silk' } = {}) {
  let rules = 0; let claims = 0;
  for (const p of silkFiles(repo, ref, dir)) {
    const s = parse(tryGit(repo, ['show', `${ref}:${p}`]) ?? '');
    if (!s) continue;
    rules += lines(s.body).filter((l) => /^\|\s*R\d{2}\s*\|/.test(l)).length;
    claims += (s.meta.verification === 'run') + (s.meta.acceptance === 'accepted');
  }
  const bad = (code) => findings.filter((f) => code.test(f.code)).length;
  return { rules, rules_without_source: bad(/^SILK-5$/), broken_refs: bad(/^SILK-[67]$/), proof_claims: claims, claims_without_proof: bad(/^SILK-2$/) };
}

export function gateSelfTest(want) {
  const dir = mkdtempSync(join(tmpdir(), 'silk-gate-'));
  try {
    const run = (...a) => git(dir, a);
    const put = (f, t) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t); };
    const on = (name, files, msg = 'x') => {
      run('checkout', '-q', '-B', name, 'base');
      for (const [f, t] of Object.entries(files)) put(f, t);
      run('add', '-A'); run('commit', '-qm', msg);
      return gate(dir, { base: 'base', head: name });
    };
    run('init', '-q'); run('config', 'user.email', 't@example.invalid'); run('config', 'user.name', 't'); run('config', 'core.autocrlf', 'false');
    // [2026-12-18 02:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-1 — sợi mẫu có ý định và bảng quy tắc thật (khoá tri thức đọc từ đây), version semver
    const silk = (id, v = '0.1.0', intent = `giá bán cố định theo chi nhánh ${id}`, src = 'src/gia.ts#a') => `---\nid: ${id}\ntitle: ${id}\nintent: ${intent}\nversion: ${v}\n---\n\n## Quy tắc hiện hành\n\n| ID | Quy tắc | Nguồn |\n|---|---|---|\n| R01 | x | \`${src}\` |\n`;
    put('src/gia.ts', '1\n'); put('docs/silk/a.one.silk.md', silk('a.one')); run('add', '-A'); run('commit', '-qm', 'base'); run('branch', 'base');
    const rule = { 'modules/x/domain/rules.ts': 'x\n' };
    want('gate: giao diện, chữ, kiểm thử không bị nhắc', on('t1', { 'web/a.css': 'x', 'docs/x.md': 'x', 'modules/x/domain/rules.test.ts': 'x', 'db/migrations/1.sql': "COMMENT ON TABLE a IS 'CREATE TABLE'; -- ADD COLUMN\n" }).status === 'NOT_BUSINESS');
    want('gate: quy tắc domain chưa có quyết định', on('t2', rule).status === 'MISSING');
    want('gate: phiếu nghiệp vụ là dấu hiệu', on('t3', { 'docs/nghiem-thu/kho/NT-KHO-1.md': 'x' }).status === 'MISSING');
    run('checkout', '-q', '-B', 'base2', 'base'); put('docs/nghiem-thu/kho/NT-KHO-1.md', 'a\n'); run('add', '-A'); run('commit', '-qm', 'phiếu');
    put('docs/nghiem-thu/kho/NT-KHO-1.md', 'a\nđạt\n'); run('commit', '-qam', 'trạng thái');
    want('gate: phiếu cũ chỉ đổi trạng thái không bị nhắc', gate(dir, { base: 'base2~1', head: 'base2' }).status === 'NOT_BUSINESS');
    want('gate: tệp sợi đang dẫn là dấu hiệu', on('t4', { 'src/gia.ts': '2\n' }).signals[0]?.why.includes('a.one'));
    want('gate: migration đổi cấu trúc là dấu hiệu', on('t5', { 'db/migrations/2.sql': 'CREATE TABLE a (id int);' }).status === 'MISSING');
    want('gate: thêm sợi là CREATE, không cần khai', on('t6', { ...rule, 'docs/silk/a.two.silk.md': silk('a.two', '0.1.0', 'tính khấu hao tài sản cố định hằng tháng') }).decisions[0]?.decision === 'CREATE');
    want('gate: sửa sợi là EVOLVE', on('t7', { ...rule, 'docs/silk/a.one.silk.md': silk('a.one', '0.2.0', 'giá bán cố định theo chi nhánh, trừ hàng khuyến mãi') }).decisions[0]?.decision === 'EVOLVE');
    want('gate: REUSE sợi có thật', on('t8', rule, 'x\n\nSilk: REUSE a.one').decisions[0]?.decision === 'REUSE');
    want('gate: REUSE sợi không có là INVALID', on('t9', rule, 'x\n\nSilk: REUSE a.khong').status === 'INVALID');
    want('gate: khai CREATE mà không có tệp là INVALID', on('t10', rule, 'x\n\nSilk: CREATE a.one').status === 'INVALID');
    want('gate: NO-OP có lý do', on('t11', rule, 'x\n\nSilk: NO-OP — đổi tên biến, không đổi luật').status === 'COVERED');
    want('gate: NO-OP thiếu lý do', on('t12', rule, 'x\n\nSilk: NO-OP').status === 'INVALID');
    // [2026-12-16 11:51 AM Johnny Chu - Chu Hoàng Anh] MAT-12 — quy tắc bị chạm (ca open-ketoan #1893)
    const code2 = 'export function a(n) {\n  return n + 1;\n}\n\nexport function b(n) {\n  return n;\n}\n';
    const ruled = '---\nid: a.gia\nversion: 1\n---\n\n## Quy tắc hiện hành\n\n| ID | Quy tắc | Nguồn |\n|---|---|---|\n| R01 | cộng một | `src/ma.ts#a` |\n';
    run('checkout', '-q', '-B', 'base3', 'base'); put('src/ma.ts', code2); put('docs/silk/a.gia.silk.md', ruled); run('add', '-A'); run('commit', '-qm', 'sợi');
    const on3 = (name, src, msg) => { run('checkout', '-q', '-B', name, 'base3'); put('src/ma.ts', src); run('add', '-A'); run('commit', '-qm', msg); return gate(dir, { base: 'base3', head: name }); };
    const n1 = on3('t13', code2.replace('n + 1', 'n + 2'), 'x\n\nSilk: NO-OP — chỉ đổi cách viết');
    want('gate: NO-OP mà đổi vùng hàm quy tắc dẫn ⇒ nhắc đúng mã quy tắc, vẫn COVERED', n1.status === 'COVERED' && n1.warnings.some((w) => w.includes('R01') && w.includes('a.gia')));
    want('SCG-8 NO-OP chạm quy tắc ⇒ mã NOOP_TOUCHES_RULES, không chặn', (n1.codes ?? []).includes('NOOP_TOUCHES_RULES') && n1.problems.length === 0);
    const n2 = on3('t14', code2.replace('return n;', 'return n * 1;'), 'x\n\nSilk: NO-OP — chỉ đổi hàm b');
    want('gate: NO-OP đổi hàm khác trong cùng tệp ⇒ không nhắc', n2.status === 'COVERED' && n2.warnings.length === 0 && n2.rules_touched.length === 0 && !(n2.codes ?? []).includes('NOOP_TOUCHES_RULES'));
    const sn = shadow(dir, [{ number: 8, title: 'feat: nhận nhiều lần', body: '', headRefName: 't13', baseRefOid: execFileSync('git', ['-C', dir, 'rev-parse', 'base3'], { encoding: 'utf8' }).trim(), headRefOid: execFileSync('git', ['-C', dir, 'rev-parse', 't13'], { encoding: 'utf8' }).trim(), mergeCommit: null }]);
    want('SCG-8 chạy bóng: PR NO-OP chạm quy tắc hiện trong by_code và rules_touched, vẫn COVERED', sn.by_code.NOOP_TOUCHES_RULES === 1 && sn.rows[0].status === 'COVERED' && sn.rows[0].rules_touched[0]?.rules.join() === 'R01');
    const n3 = on3('t15', code2.replace('n + 1', 'n + 2'), 'x\n\nOpenSilk: không đụng lõi. Silk NO-OP.');
    want('gate: chưa có quyết định ⇒ MISSING, báo quy tắc bị chạm và cách viết dòng Silk', n3.status === 'MISSING' && n3.rules_touched[0]?.rules.join() === 'R01' && n3.warnings.some((w) => w.includes('Silk: NO-OP')) && gateReport(n3).includes('quy tắc bị chạm: a.gia R01'));
    // [2026-12-18 02:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-1 — AT-SCG-1: không vượt cổng bằng trường trống, NO-OP rỗng / câu mẫu, version không tăng, bằng chứng giả, id ngoài repo không giải được
    const codes = (x) => x.codes ?? [];
    const e1 = on('s1', { ...rule, 'docs/silk/a.one.silk.md': silk('a.one', '0.1.0', 'giá bán cố định theo chi nhánh, trừ hàng khuyến mãi') });
    want('SCG-1 EVOLVE đổi tri thức mà không tăng version ⇒ INVALID VERSION_NOT_BUMPED', e1.status === 'INVALID' && codes(e1).includes('VERSION_NOT_BUMPED'));
    const e2 = on('s2', { ...rule, 'docs/silk/a.one.silk.md': silk('a.one').replace('---\n\n', 'updated: 2026-12-18\n---\n\n') });
    want('SCG-1 sửa sợi mà tri thức không đổi (ghim lại) ⇒ REUSE, COVERED', e2.status === 'COVERED' && e2.decisions[0]?.decision === 'REUSE' && e2.decisions[0]?.from === 'diff-repin');
    const e3 = on('s3', { ...rule, 'docs/silk/a.one.silk.md': silk('a.one').replace('---\n\n', 'updated: 2026-12-18\n---\n\n') }, 'x\n\nSilk: EVOLVE a.one');
    want('SCG-1 khai EVOLVE mà tri thức không đổi ⇒ INVALID EVOLVE_WITHOUT_CHANGE', e3.status === 'INVALID' && codes(e3).includes('EVOLVE_WITHOUT_CHANGE'));
    const c1 = on('s4', { ...rule, 'docs/silk/a.dup.silk.md': silk('a.dup', '0.1.0', 'giá bán cố định theo chi nhánh a.one') });
    want('SCG-1 CREATE trùng ý định sợi đã có ⇒ INVALID DUPLICATE_INTENT', c1.status === 'INVALID' && codes(c1).includes('DUPLICATE_INTENT'));
    const c2 = on('s5', { ...rule, 'docs/silk/index.json': '{"items":[{"id":"a.one"}]}', 'docs/silk/a.two.silk.md': silk('a.two', '0.1.0', 'tính khấu hao tài sản cố định hằng tháng') });
    want('SCG-1 CREATE mà chỉ mục chưa có id ⇒ INVALID INDEX_STALE', c2.status === 'INVALID' && codes(c2).includes('INDEX_STALE'));
    const c3 = on('s6', { ...rule, 'docs/silk/a.two.silk.md': silk('a.two', '0.1.0', 'tính khấu hao tài sản cố định hằng tháng', 'src/khong-co.ts#a') });
    want('SCG-1 CREATE dẫn nguồn không có ⇒ INVALID SOURCE_MISSING', c3.status === 'INVALID' && codes(c3).includes('SOURCE_MISSING'));
    const u1 = on('s7', rule, 'x\n\nSilk: REUSE a.one@9.9.9 R01');
    want('SCG-1 REUSE sai version ⇒ INVALID REUSE_VERSION_MISMATCH', u1.status === 'INVALID' && codes(u1).includes('REUSE_VERSION_MISMATCH'));
    const u2 = on('s8', rule, 'x\n\nSilk: REUSE a.one R99');
    want('SCG-1 REUSE dẫn quy tắc không có (bằng chứng giả) ⇒ INVALID REUSE_RULE_UNKNOWN', u2.status === 'INVALID' && codes(u2).includes('REUSE_RULE_UNKNOWN'));
    const u3 = on('s9', rule, 'x\n\nSilk: REUSE a.one@0.1.0 R01'); const u4 = on('s10', rule, 'x\n\nSilk: REUSE a.one');
    want('SCG-1 REUSE có version + quy tắc ⇒ COVERED không nhắc; thiếu quy tắc ⇒ COVERED, nhắc REUSE_WITHOUT_EVIDENCE', u3.status === 'COVERED' && !codes(u3).length && u4.status === 'COVERED' && codes(u4).includes('REUSE_WITHOUT_EVIDENCE'));
    const u5 = on('s11', rule, 'x\n\nSilk: REUSE o/r:x.y');
    const u6 = gate(dir, { base: 'base', head: 's11', library: [{ repo: 'o/r', id: 'x.y', version: '0.1.0' }] });
    want('SCG-1 REUSE ngoài repo không giải được ⇒ UNKNOWN (không COVERED); giải được qua thư viện ⇒ COVERED', u5.status === 'UNKNOWN' && codes(u5).includes('REUSE_UNRESOLVED') && u6.status === 'COVERED');
    const o1 = on('s12', rule, 'x\n\nSilk: NO-OP — <lý do ở đây>');
    want('SCG-1 NO-OP để nguyên câu mẫu ⇒ INVALID NOOP_PLACEHOLDER', o1.status === 'INVALID' && codes(o1).includes('NOOP_PLACEHOLDER'));
    const o2 = on('s13', rule, 'x\n\nSilk: NO-OP — không đụng lõi, không migration');
    want('SCG-1 NO-OP lý do chỉ kỹ thuật trên thay đổi nghiệp vụ ⇒ nhắc NOOP_REASON_TECHNICAL (chưa chặn, Q-SCG-3)', o2.status === 'COVERED' && codes(o2).includes('NOOP_REASON_TECHNICAL'));
    const b1 = gate(dir, { base: 'base', head: 't2', body: '**Silk:** <!-- agent tự điền: CREATE / EVOLVE / REUSE / NO-OP -->' });
    want('SCG-1 trường Silk của PR để trống (chỉ có chú thích mẫu) ⇒ MISSING', b1.status === 'MISSING');
    run('checkout', '-q', '-B', 'base4', 'base'); put('docs/silk/gate.json', '{"business_paths":["apps/api/src/phan-he/**"]}'); run('add', '-A'); run('commit', '-qm', 'cấu hình');
    const p1 = (name, files, from = 'base4') => { run('checkout', '-q', '-B', name, from); for (const [f, t] of Object.entries(files)) put(f, t); run('add', '-A'); run('commit', '-qm', 'x'); return gate(dir, { base: from, head: name }); };
    want('SCG-1 đường nghiệp vụ của repo (gate.json) ⇒ MISSING; giao diện và test cùng chỗ thì không', p1('s14', { 'apps/api/src/phan-he/kho/ton-max.ts': 'x' }).status === 'MISSING' && p1('s15', { 'apps/web/src/a.tsx': 'x', 'apps/api/src/phan-he/kho/a.test.ts': 'x' }).status === 'NOT_BUSINESS');
    want('SCG-2 --business-path (đo thử) cộng vào đường của repo', gate(dir, { base: 'base', head: on('s21', { 'web/b.ts': 'x' }) && 's21', paths: ['web/**'] }).status === 'MISSING');
    want('SCG-1 PR tự thêm gate.json không tự đổi cổng của chính nó (đọc ở base)', p1('s16', { 'docs/silk/gate.json': '{"business_paths":["web/**"]}', 'web/a.ts': 'x' }, 'base').status === 'NOT_BUSINESS');
    want('gate: không đọc được Git là UNKNOWN', gate(dir, { base: 'khong-co' }).status === 'UNKNOWN');
    const d = parseDecisions('- **Silk:** `a.one`\nSilk: không — chỉ giao diện\nSilk: dùng o/r:a.b\nSilk: <!-- điền -->\nSilk Thread là gì');
    want('gate: đọc cách viết cũ, bỏ dòng mẫu trống', d.length === 3 && d[0].ids[0] === 'a.one' && d[1].decision === 'NO-OP' && d[1].reason === 'chỉ giao diện' && d[2].ids[0] === 'o/r:a.b');
    run('checkout', '-q', '-B', 'main', 'base');
    for (const b of ['t1', 't2', 't6', 't9']) { run('checkout', '-q', '-B', `m-${b}`, b); run('checkout', '-q', 'main'); run('merge', '-q', '--no-ff', '-X', 'ours', '-m', `Merge pull request #1 from o/${b}`, b); }
    run('checkout', '-q', '-B', 'dev', 'main'); put('z.css', 'x'); run('add', '-A'); run('commit', '-qm', 'z'); run('checkout', '-q', 'main'); run('merge', '-q', '--no-ff', '-m', 'Merge pull request #2 from o/dev', 'dev');
    const k = intake(dir, { ref: 'main' });
    run('checkout', '-q', 'main'); put('modules/y/domain/r.ts', 'x'); run('add', '-A'); run('commit', '-qm', 'đẩy thẳng');
    want('gate: commit nghiệp vụ ngoài PR được báo riêng', intake(dir, { ref: 'main' }).outside_pr.business_commits === 1);
    // [2026-12-18 02:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-2 — chạy bóng trên PR đã merge, đọc mô tả PR; PR dồn nhánh bỏ qua; squash (1 cha) vẫn đọc được; tiêu đề docs/chore bị đưa vào cột xét
    const mergeOf = (b) => lines(run('log', '--merges', '--format=%H %s', 'main')).find((l) => l.endsWith(`from o/${b}`))?.split(' ')[0];
    const sh = shadow(dir, [
      { number: 1, title: 'feat: luật mới', body: 'Silk: NO-OP — chỉ đổi tên hàm, luật giữ nguyên', headRefName: 't2', mergeCommit: { oid: mergeOf('t2') }, author: { login: 'a' } },
      { number: 2, title: 'docs: sửa chữ', body: '', headRefName: 't9', mergeCommit: { oid: mergeOf('t9') } },
      { number: 3, title: 'chore: dồn', body: '', headRefName: 'dev', mergeCommit: { oid: mergeOf('dev') } },
      { number: 4, title: 'feat: đẩy', body: '**Silk:** <!-- agent tự điền -->', headRefName: 'x', mergeCommit: { oid: run('rev-parse', 'main').trim() } },
      { number: 5, title: 'feat: mất', body: '', headRefName: 'y', mergeCommit: { oid: 'f'.repeat(40) } },
      { number: 6, title: 'docs: giữ chỗ', body: 'Silk: NO-OP — chỉ giữ chỗ trong CLAIMS', headRefName: 't1', mergeCommit: { oid: mergeOf('t1') } },
    ]);
    const st = Object.fromEntries(sh.rows.map((x) => [x.number, x]));
    want('SCG-2 chạy bóng: mô tả PR được đọc (NO-OP ⇒ COVERED), PR dồn nhánh bỏ qua, squash đọc được, merge không có ⇒ UNKNOWN, docs: hỏng ⇒ cột xét',
      st[1]?.status === 'COVERED' && st[1].author === 'a' && sh.promotion_skipped === 1 && st[4]?.status === 'MISSING' && st[5]?.status === 'UNKNOWN' && st[5].codes.includes('MERGE_NOT_FOUND')
      && st[2]?.status === 'INVALID' && st[2].review === 'tiêu đề kiểu không phải nghiệp vụ' && sh.prs === 5 && sh.by_status.MISSING === 1
      && st[6]?.status === 'COVERED' && st[6].business === false && sh.business === 3);
    // [2026-12-18 02:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-2 — PR đã nhận main (có sợi mới) rồi mới merge: sợi đó không được tính vào PR; dòng "Silk:" văn xuôi không phải quyết định
    run('checkout', '-q', '-B', 'pr-x', 'base'); put('modules/z/domain/r.ts', 'z'); run('add', '-A'); run('commit', '-qm', 'luật'); run('merge', '-q', '--no-ff', '-m', 'nhận main', 'main');
    const mainBefore = run('rev-parse', 'main').trim(); const prTip = run('rev-parse', 'pr-x').trim();
    run('checkout', '-q', 'main'); run('merge', '-q', '--ff-only', 'pr-x');
    const sx = shadow(dir, [{ number: 9, title: 'feat: z', body: 'Silk: NO-OP — chỉ đổi tên, luật giữ nguyên', headRefName: 'pr-x', baseRefOid: mainBefore, headRefOid: prTip, mergeCommit: { oid: prTip } }]).rows[0];
    want('SCG-2 merge fast-forward sau khi PR nhận main: phạm vi = merge-base(baseRefOid, headRefOid), sợi nhận từ main không bị tính vào PR', sx?.status === 'COVERED' && sx.decisions.join() === 'NO-OP');
    want('SCG-2 dòng "Silk: …" văn xuôi và tên tệp bị bỏ qua', parseDecisions('Silk: theo khuôn gate đọc.\nSilk: ghi bằng agents-block.mjs --write\nSilk: REUSE a.one').length === 1);
    const h1 = on('s17', { ...rule, 'docs/silk/a.one.silk.md': silk('a.one') + '\n## Lịch sử\n\n- 16/12: chủ đồng ý công bố\n' });
    want('SCG-2 chỉ thêm Lịch sử (đồng ý công bố) ⇒ ghim lại / REUSE, không đòi tăng version', h1.status === 'COVERED' && h1.decisions[0]?.decision === 'REUSE');
    const odd = (t) => silk('a.one').replace('| ID | Quy tắc | Nguồn |\n|---|---|---|\n| R01 | x |', '| Mã | Nội dung | Nguồn |\n|---|---|---|\n| R01 | ' + t + ' |');
    run('checkout', '-q', '-B', 'base5', 'base'); put('docs/silk/a.one.silk.md', odd('x')); run('add', '-A'); run('commit', '-qm', 'khác khuôn');
    const p5 = (name, text) => { run('checkout', '-q', '-B', name, 'base5'); put('docs/silk/a.one.silk.md', text); put('modules/x/domain/rules.ts', name); run('add', '-A'); run('commit', '-qm', 'x'); return gate(dir, { base: 'base5', head: name }); };
    const h2 = p5('s18', odd('y')); const h4 = p5('s20', odd('x') + '\n## Lịch sử\n\n- ghi chú\n');
    want('SCG-2 bảng quy tắc khác khuôn: đổi chữ quy tắc vẫn là đổi tri thức; chỉ thêm Lịch sử thì không', h2.status === 'INVALID' && (h2.codes ?? []).includes('VERSION_NOT_BUMPED') && h4.decisions[0]?.decision === 'REUSE');
    run('checkout', '-q', '-B', 'dev3', 'base'); run('checkout', '-q', '-B', 'pr-y', 'dev3'); run('merge', '-q', '--no-ff', '-m', 'nhận main', 'main'); put('modules/y2/domain/r.ts', 'y'); run('add', '-A'); run('commit', '-qm', 'luật');
    const fy = gate(dir, { base: 'dev3', head: 'pr-y', body: 'Silk: NO-OP — chỉ đổi tên, luật giữ nguyên' });
    want('SCG-2 dòng Silk trong commit nhánh nhận từ main không bị tính (chỉ --first-parent)', !(fy.codes ?? []).includes('UNKNOWN_ID') && fy.decisions.some((d) => d.decision === 'NO-OP'));
    // [2026-12-18 06:42 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-6b — sợi (thiếu chỉ mục) nhận qua gộp nhánh khác: không làm PR INVALID, cũng không che MISSING; sợi PR tự thêm vẫn bị kiểm
    run('checkout', '-q', '-B', 'side', 'base'); put('docs/silk/index.json', '{"items":[{"id":"a.one"}]}'); put('docs/silk/a.inh.silk.md', silk('a.inh', '0.1.0', 'tính khấu hao tài sản cố định hằng tháng')); run('add', '-A'); run('commit', '-qm', 'sợi nhánh khác');
    run('checkout', '-q', '-B', 'pr-z', 'base'); put('modules/z2/domain/r.ts', 'z'); run('add', '-A'); run('commit', '-qm', 'luật'); run('merge', '-q', '--no-ff', '-m', 'đồng bộ', 'side');
    const iz = gate(dir, { base: 'base', head: 'pr-z', body: 'Silk: NO-OP — chỉ đổi tên, luật giữ nguyên' }); const iz0 = gate(dir, { base: 'base', head: 'pr-z' });
    want('SCG-6b sợi nhận qua gộp nhánh: không INDEX_STALE của PR, nhắc INHERITED_VIA_MERGE; thiếu quyết định vẫn MISSING', iz.status === 'COVERED' && (iz.codes ?? []).includes('INHERITED_VIA_MERGE') && !(iz.codes ?? []).includes('INDEX_STALE') && !iz.decisions.some((d) => d.ids?.includes('a.inh')) && iz0.status === 'MISSING');
    want('SCG-6b sợi PR tự thêm trong commit của mình vẫn bị kiểm chỉ mục', gate(dir, { base: 'base', head: 'side' }).status === 'INVALID');
    // [2027-01-01 05:48 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — ca thử phá: hoãn tri thức, ADR đã chốt, nhánh con đã gộp, nhiều ý định mà khai một, repo chưa khai đường nghiệp vụ; kèm ca đối chứng
    const adr = (d) => ({ 'docs/adr/ADR-0013-gia.md': `| Trạng thái | ${d} |\n` });
    for (const [i, why] of ['`a.one` cập nhật khi có mã', 'chỉ tài liệu kế hoạch; ứng viên a.two tạo khi có mã', 'sẽ cập nhật sau', 'để PR sau', 'will update later', 'chưa có thời gian ghi'].entries()) {
      const x = on(`f-d${i}`, adr('**Chấp nhận** — chủ dự án duyệt'), `x\n\nSilk: NO-OP — ${why}`);
      want(`OSFL-A NO-OP hoãn tri thức ("${why}") ⇒ INVALID NOOP_DEFERRED (open-kiot #337, #340)`, x.status === 'INVALID' && codes(x).includes('NOOP_DEFERRED'));
    }
    for (const [i, why] of ['gộp hàm trùng, luật giữ nguyên sau khi tách tệp', 'sửa chính tả', 'giãn cách nút ở màn bán, không đổi luật', 'kế hoạch chờ duyệt, chưa có quyết định nào được chốt', 'trả chỗ sau #3003, không có tri thức nghiệp vụ mới', 'chuyển dữ liệu đã có sang hợp đồng đã định nghĩa'].entries()) {
      const x = on(`f-k${i}`, rule, `x\n\nSilk: NO-OP — ${why}`);
      want(`OSFL-A đối chứng: NO-OP "${why}" vẫn COVERED, không nhắc`, x.status === 'COVERED' && !codes(x).length);
    }
    want('OSFL-A ADR đã chốt mà chưa có quyết định ⇒ MISSING', on('f-a1', adr('**Đã duyệt** 01/01/2027')).status === 'MISSING');
    want('OSFL-A đối chứng: ADR còn chờ duyệt, hoặc ADR cũ chỉ sửa chính tả ⇒ không nhắc', on('f-a2', adr('Đề xuất, chờ duyệt')).status === 'NOT_BUSINESS' && (() => { run('checkout', '-q', '-B', 'f-ab', 'base'); put('docs/adr/ADR-1.md', '| Trạng thái | Chấp nhận |\nchinh ta\n'); run('add', '-A'); run('commit', '-qm', 'adr'); return p1('f-a3', { 'docs/adr/ADR-1.md': '| Trạng thái | Chấp nhận |\nchính tả\n' }, 'f-ab').status === 'NOT_BUSINESS'; })());
    const a4 = on('f-a4', adr('**Chấp nhận**'), 'x\n\nSilk: NO-OP — chọn thư viện ghi log, không có luật nghiệp vụ');
    want('OSFL-A NO-OP trên ADR đã chốt ⇒ COVERED, nhắc NOOP_TOUCHES_DECISION', a4.status === 'COVERED' && codes(a4).includes('NOOP_TOUCHES_DECISION'));
    const s1 = on('f-s1', { 'apps/api/src/sales/returns.ts': 'x' });
    want('OSFL-A đường nghiệp vụ nhỏ, repo chưa có gate.json ⇒ nói rõ GATE_PATHS_NOT_CONFIGURED, không im lặng', s1.status === 'NOT_BUSINESS' && codes(s1).includes('GATE_PATHS_NOT_CONFIGURED') && gateReport(s1).includes('gate.json'));
    want('OSFL-A có gate.json khớp ⇒ MISSING; khai rồi mà đường khác đổi ⇒ không nhắc cấu hình', p1('f-s2', { 'apps/api/src/phan-he/returns.ts': 'x' }).status === 'MISSING' && !codes(p1('f-s3', { 'apps/api/src/khac/a.ts': 'x' })).length);
    want('OSFL-A đối chứng: giao diện, công cụ, test ⇒ không nhắc cấu hình', !codes(on('f-s4', { 'apps/web/src/a.tsx': 'x', 'apps/web/src/b.ts': 'x', 'tools/src/a.mjs': 'x', 'apps/api/src/sales/a.test.ts': 'x' })).length);
    run('checkout', '-q', '-B', 'f-gb', 'base'); put('docs/silk/gate.json', '{hỏng'); run('add', '-A'); run('commit', '-qm', 'x');
    want('OSFL-A đối chứng: chỉ sửa ca e2e mà sợi dẫn ⇒ không nhắc (open-kiot #330)', (() => { run('checkout', '-q', '-B', 'f-eb', 'base'); put('apps/web/e2e/a.e2e.ts', '1\n'); put('docs/silk/a.e2e.silk.md', silk('a.e2e', '0.1.0', 'duyệt đơn lập lúc mất mạng', 'apps/web/e2e/a.e2e.ts#a')); run('add', '-A'); run('commit', '-qm', 'x'); return p1('f-e1', { 'apps/web/e2e/a.e2e.ts': '2\n' }, 'f-eb').status === 'NOT_BUSINESS'; })());
    const led = '- Lỗi đã gặp `docs/LOI.md#L-213`\n';
    want('OSFL-A đối chứng: thêm dòng sổ lỗi mà sợi chỉ liên kết bài học ⇒ không nhắc (16/30 PR open-backend)', (() => { run('checkout', '-q', '-B', 'f-lb', 'base'); put('docs/LOI.md', '| L-213 |\n'); put('docs/silk/a.one.silk.md', silk('a.one') + '\n## Cảnh báo\n\n' + led); run('add', '-A'); run('commit', '-qm', 'x'); return p1('f-l1', { 'docs/LOI.md': '| L-213 |\n| L-214 |\n' }, 'f-lb').status === 'NOT_BUSINESS'; })());
    want('OSFL-A gate.json hỏng ⇒ nhắc GATE_CONFIG_INVALID, không coi như rỗng', codes(p1('f-s5', { 'apps/api/src/phan-he/x.ts': 'x' }, 'f-gb')).includes('GATE_CONFIG_INVALID'));
    // nhánh con: sợi và dòng Silk nằm ở nhánh con đã gộp vào nhánh điều phối (open-cake #75 gộp mười nhánh con)
    run('checkout', '-q', '-B', 'lane-a', 'base'); put('docs/silk/a.two.silk.md', silk('a.two', '0.1.0', 'tính khấu hao tài sản cố định hằng tháng')); put('modules/x/domain/rules.ts', 'x'); run('add', '-A'); run('commit', '-qm', 'luật\n\nSilk: REUSE a.one@0.1.0 R01');
    run('checkout', '-q', '-B', 'dieu-phoi', 'base'); run('merge', '-q', '--no-ff', '-m', "Merge branch 'lane-a' into dieu-phoi", 'lane-a');
    const nest = (body) => gate(dir, { base: 'base', head: 'dieu-phoi', body }); const k0 = nest(''), k1 = nest('Silk: CREATE a.two\nSilk: REUSE a.one@0.1.0 R01');
    want('OSFL-A quyết định ở nhánh con chưa cuốn lên ⇒ vẫn MISSING, chỉ đúng dòng phải chép (NESTED_DECISION)', k0.status === 'MISSING' && codes(k0).includes('NESTED_DECISION') && k0.warnings.some((w) => w.includes('REUSE a.one')));
    want('OSFL-A mô tả PR cuốn quyết định nhánh con lên ⇒ COVERED, không nhắc', k1.status === 'COVERED' && !codes(k1).length && k1.decisions.some((d) => d.decision === 'CREATE' && d.ids[0] === 'a.two'));
    run('checkout', '-q', '-B', 'dong-bo', 'base'); put('modules/q/domain/r.ts', 'q'); run('add', '-A'); run('commit', '-qm', 'luật'); run('merge', '-q', '--no-ff', '-m', "Merge remote-tracking branch 'origin/main' into dong-bo", 'lane-a');
    const k2 = gate(dir, { base: 'base', head: 'dong-bo', body: 'Silk: CREATE a.two' });
    want('OSFL-A đối chứng: sợi nhận từ main không khai thành của mình được, không nhắc NESTED_DECISION', k2.status === 'INVALID' && codes(k2).includes('DECLARED_NOT_IN_DIFF') && !codes(k2).includes('NESTED_DECISION'));
    // nhiều ý định: chạm quy tắc hai sợi mà chỉ khai một
    run('checkout', '-q', '-B', 'base6', 'base3'); put('src/mb.ts', code2); put('docs/silk/a.hai.silk.md', ruled.replace('id: a.gia', 'id: a.hai').replace('src/ma.ts', 'src/mb.ts')); run('add', '-A'); run('commit', '-qm', 'sợi hai');
    const two = (name, msg) => { run('checkout', '-q', '-B', name, 'base6'); for (const f of ['src/ma.ts', 'src/mb.ts']) put(f, code2.replace('n + 1', 'n + 2')); run('add', '-A'); run('commit', '-qm', msg); return gate(dir, { base: 'base6', head: name }); };
    const w1 = two('f-m1', 'x\n\nSilk: REUSE a.gia R01'), w2 = two('f-m2', 'x\n\nSilk: REUSE a.gia R01\nSilk: REUSE a.hai R01');
    want('OSFL-A chạm quy tắc hai sợi mà khai một ⇒ nhắc RULES_TOUCHED_UNDECLARED đúng sợi sót; khai đủ thì thôi', codes(w1).includes('RULES_TOUCHED_UNDECLARED') && w1.warnings.some((w) => w.includes('a.hai R01')) && !codes(w2).includes('RULES_TOUCHED_UNDECLARED'));
    want('gate: gộp theo merge, bỏ PR dồn nhánh', k.merges === 4 && k.business === 3 && k.covered === 1 && k.invalid === 1 && k.missing.length === 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
