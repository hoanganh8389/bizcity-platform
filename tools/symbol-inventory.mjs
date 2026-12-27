#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-10 11:11 PM Johnny Chu - Chu Hoàng Anh] LCQ-02 — bộ trích symbol bizcity_symbol_inventory@1 (ADR-0003, PHASE-005 · 30 lát V2-1). Không phụ thuộc gói ngoài (R-PLAT-5), không gọi mạng:
//   `typescript` nạp từ thư mục công cụ ghim của REPO APP (`tools_dir` trong bizcity.code-quality.json, ADR-0002) — bizcity-platform không thêm phụ thuộc.
//   Vai trò CHỈ lấy từ thẻ `@bizcity-role` (declared); không có ⇒ UNKNOWN có lý do, không đoán (R-STD-LCQ-16). Mã công khai = `<gói>[/<lối vào>]#<tên export>`.
//   node tools/symbol-inventory.mjs --self-test [--ts <thư mục có node_modules/typescript>]   # SC-SYM-1 vector khuôn + luật; SC-SYM-2 trích trên fixture (cần --ts, không có ⇒ BỎ QUA, ghi rõ)
//   node tools/symbol-inventory.mjs scan   --repo <dir> [--out inv.json]                      # bản NỘI BỘ đầy đủ — không commit
//   node tools/symbol-inventory.mjs public --repo <dir> --release <phiên bản> [--write]       # lọc theo library/allowlist.json ⇒ library/<repo>/<phiên bản>.json (dữ liệu tĩnh cho bizcity.vn/developers/)
//   node tools/symbol-inventory.mjs check                                                     # kiểm library/allowlist.json + mọi library/<repo>/*.json (npm test)
// [2026-12-10 11:39 PM Johnny Chu - Chu Hoàng Anh] LCQ-07 — V2-2 lịch sử + ghi công theo bằng chứng (R-STD-LCQ-13/14): so hai bản kiểm kê ⇒ bizcity_symbol_changes@1.
//   Đổi tên / dời không chắc ⇒ 'unresolved' kèm ứng viên (không tính đã xoá); bằng chứng = số PR gộp chạm tệp của symbol giữa hai mốc (git first-parent).
//   Không suy người từ git blame / người merge — người góp lấy sau từ PR (V2-6).
// [2026-12-10 11:43 PM Johnny Chu - Chu Hoàng Anh] LCQ-05 — V2-5 tài nguyên theo bản phát hành: `release` = bản công khai + biên nhận so với bản trước trong library/ + mục lục library/index.json (WordPress đọc).
//   node tools/symbol-inventory.mjs release --repo <dir> --release <v> [--policy f] [--ts d]   # một lệnh cho quy trình phát hành của repo app
// [2026-12-10 11:48 PM Johnny Chu - Chu Hoàng Anh] LCQ-05 — `catchup`: bizcity-platform tự kéo bản phát hành (repo app không cần quyền ghi sang đây, Actions không bắt buộc):
//   mỗi tag mới hơn bản mới nhất trong library/ ⇒ worktree tạm ở tag ⇒ `release` với chính sách + typescript của HEAD repo app ⇒ gỡ worktree.
//   node tools/symbol-inventory.mjs catchup --repo <dir> [--tags 'v*'] [--since <phiên bản>] [--dry]
// [2026-12-10 11:49 PM Johnny Chu - Chu Hoàng Anh] LCQ-03 — `find`: bước "Tra trước khi viết" (R-STD-LCQ-11) trên bản công khai THEO PHIÊN BẢN ĐANG GHIM (mặc định bản mới nhất, nói rõ);
//   so không dấu, không hoa thường, nhiều từ (mọi từ phải khớp) trên tên, mã, mô tả, chữ ký. Không thấy ≠ không có: in phạm vi đã tra.
//   node tools/symbol-inventory.mjs find "<từ khoá>" [--repo open-silk] [--release <v>] [--limit 20] [--json]
// [2026-12-10 11:53 PM Johnny Chu - Chu Hoàng Anh] LCQ-04 — V2-4 pilot chỉ báo (Q-LCL-8: advisory trước): `advise` so cây hiện tại với bản công khai mới nhất trong library/;
//   symbol công khai MỚI hoặc ĐỔI CHỮ KÝ (gói trong allowlist) mà thiếu mô tả TSDoc / thẻ @bizcity-role ⇒ in nhắc. Luôn thoát 0 (trừ dùng sai / lỗi công cụ), không chặn.
//   node tools/symbol-inventory.mjs advise --repo <dir> [--json]
//   node tools/symbol-inventory.mjs merged --repo <dir> [--write]                               # LCL-C02: chênh lệch đã merge chưa phát hành ⇒ library/<repo>/merged/<sha>.json
//   node tools/symbol-inventory.mjs uses --repo <dir> [--name <tên>] [--ts <dir>] [--write]      # LCL-C02: cạnh dùng lại tĩnh ⇒ library/_uses/<tên>/<sha12>.json
//   node tools/symbol-inventory.mjs index [--check]                                            # sinh / kiểm library/index.json (SC-SYM-4, npm test)
//   node tools/symbol-inventory.mjs changes --old a.json --new b.json [--repo <dir> để gắn PR] [--write]   # --write ⇒ library/<repo>/changes/<from>..<to>.json (chỉ hai bản công khai)
// Thoát: 0 ĐẠT · 1 KHÔNG ĐẠT · 2 dùng sai.
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { ROOT, validate } from './lib/json-schema.mjs';
import { canon, expandPaths, globToRe, scopeHash } from './code-quality-check.mjs';
import { LEAKS } from './verification-run-check.mjs';
import { canonicalName } from './lib/repo-alias.mjs'; // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4

const DIR = join(ROOT, 'schema/symbol-inventory');
export const SCHEMA = JSON.parse(readFileSync(join(DIR, 'symbol-inventory.schema.json'), 'utf8'));
const VECTORS = JSON.parse(readFileSync(join(DIR, 'vectors/symbol-inventory.vectors.json'), 'utf8'));
const FIX = join(ROOT, 'tools/fixtures/symbol-inventory/repo');
export const LIBRARY = join(ROOT, 'library');
export const ROLES = SCHEMA.$defs.role.enum;
const TOOL = 'bizcity-platform/symbol-inventory';
const MAX = 400;
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const unknown = (reason, value = 'UNKNOWN') => ({ value, source: 'unknown', reason });
const known = (value, source = 'extracted') => ({ value: value.length > MAX ? `${value.slice(0, MAX - 1)}…` : value, source });

// ── hàm thuần (không cần typescript) ─────────────────────────────────────────────────────────────
/** Thẻ `@bizcity-role DOM INT` ⇒ trường vai trò. Mã đầu là chính, tối đa 3 mã phụ. Sai mã ⇒ UNKNOWN có lý do (không sửa hộ). */
export function roleFrom(text) {
  if (text == null) return unknown('chưa khai thẻ @bizcity-role');
  const codes = String(text).trim().split(/[\s,]+/).filter(Boolean);
  const bad = codes.filter((c) => !ROLES.includes(c));
  if (!codes.length || bad.length) return unknown(`thẻ @bizcity-role sai mã: ${codes.join(' ') || '(trống)'}`.slice(0, 200));
  const [value, ...rest] = [...new Set(codes)];
  if (rest.length > 3) return unknown('thẻ @bizcity-role quá 3 mã phụ');
  return rest.length ? { value, secondary: rest, source: 'declared' } : { value, source: 'declared' };
}
/** Câu đầu của TSDoc (tới dấu chấm + khoảng trắng, hoặc dòng trống). Trống ⇒ UNKNOWN. */
export function summaryFrom(doc) {
  const s = String(doc ?? '').split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim();
  if (!s) return unknown('chưa có TSDoc');
  // [2026-12-11 11:41 PM Johnny Chu - Chu Hoàng Anh] LCL-META — TSDoc mở đầu bằng dấu R-SIG ([YYYY-MM-DD …]) ⇒ chưa có câu mô tả; không lấy dấu làm mô tả, không đoán câu sau là mô tả
  if (/^\[\d{4}-\d{2}-\d{2}[ \]]/.test(s)) return unknown('TSDoc mở đầu bằng dấu thay đổi R-SIG — thêm câu mô tả lên dòng đầu');
  const m = /^(.+?[.!?])(\s|$)/u.exec(s);
  return known(m ? m[1] : s);
}
/** Nhãn lớp ở đầu tệp (`// @bizcity-layer <lớp>`). */
export function layerFrom(text) {
  const m = /^\s*\/\/\s*@bizcity-layer\s+([A-Za-z0-9_.:-]+)/m.exec(String(text).slice(0, 4096));
  return m ? known(m[1]) : unknown('tệp không khai @bizcity-layer');
}
/** Bỏ `import("…")` (chứa đường dẫn máy) khỏi chuỗi kiểu mà TypeScript in ra. */
export const cleanType = (s) => String(s).replace(/import\("[^"]*"\)\./g, '').replace(/\s+/g, ' ').trim();

/** Bản đồ lối vào gói: `exports` (hoặc `types` / `main`) ⇒ [{ entry: '.', file: 'src/index.ts' }], kèm ghi chú phần không xác định được.
 *  `dist/x.js|d.ts` ⇒ `src/x.ts|tsx`; điều kiện `development` / `source` trỏ thẳng `.ts` được ưu tiên. Lối vào có `*` ⇒ không xác định (ghi chú).
 *  [2026-12-11 11:18 PM Johnny Chu - Chu Hoàng Anh] LCL-META — có `list()` (mọi tệp của gói, đường tương đối) ⇒ lối vào mẫu `./x/*` mở thành từng tệp CÓ THẬT khớp mẫu
 *  (Node cho `*` khớp cả `/`); bỏ tệp test và `index` (trùng lối vào '.'). Không khớp tệp nào ⇒ vẫn ghi chú, không đoán. */
export const WILD_SKIP = /(^|\/)(test|tests|__tests__|fixtures?)(\/|$)|\.(test|spec)$|\.d$|^index$/;
export function entriesOf(pkg, exists, list) {
  const out = []; const notes = [];
  const pick = (v) => {
    if (typeof v === 'string') return v;
    if (!v || typeof v !== 'object') return null;
    for (const k of ['development', 'source', 'types', 'import', 'default', 'require']) { const r = pick(v[k]); if (r) return r; }
    return null;
  };
  const toSrc = (p) => {
    const base = p.replace(/^\.\//, '');
    const cands = /\.(ts|tsx|mts)$/.test(base) && !base.endsWith('.d.ts') ? [base]
      : [base.replace(/^dist\//, 'src/').replace(/\.d\.ts$|\.m?js$/, '.ts'), base.replace(/^dist\//, 'src/').replace(/\.d\.ts$|\.m?js$/, '.tsx')];
    return cands.find(exists) ?? null;
  };
  let map = pkg.exports;
  if (map == null) map = pkg.types || pkg.main ? { '.': pkg.types ?? pkg.main } : {};
  if (typeof map === 'string' || (map && !Object.keys(map).some((k) => k.startsWith('.')))) map = { '.': map };
  for (const [entry, v] of Object.entries(map).sort(([a], [b]) => cmp(a, b))) {
    if (entry === './package.json') continue;
    if (entry.includes('*')) {
      const t = pick(v);
      if (!list || typeof t !== 'string' || entry.split('*').length !== 2 || t.split('*').length !== 2) { notes.push(`lối vào "${entry}" là mẫu — không xác định được bề mặt công khai`); continue; }
      const base = t.replace(/^\.\//, '');
      const pats = /\.(ts|tsx|mts)$/.test(base) && !base.endsWith('.d.ts') ? [base]
        : ['.ts', '.tsx'].map((x) => base.replace(/^dist\//, 'src/').replace(/\.d\.ts$|\.m?js$/, x));
      const [ep, es] = entry.split('*'); const hit = new Map();
      for (const pat of pats) {
        const [pp, ps] = pat.split('*');
        for (const fl of list()) {
          if (!fl.startsWith(pp) || !fl.endsWith(ps) || fl.length <= pp.length + ps.length) continue;
          const cap = fl.slice(pp.length, fl.length - ps.length);
          if (WILD_SKIP.test(cap)) continue;
          const e = `${ep}${cap}${es}`; if (!hit.has(e)) hit.set(e, fl);
        }
      }
      if (!hit.size) { notes.push(`lối vào mẫu "${entry}" không khớp tệp TypeScript nào trong src`); continue; }
      for (const [e, fl] of hit) out.push({ entry: e, file: fl });
      continue;
    }
    const target = pick(v);
    const file = target ? toSrc(target) : null;
    if (!file) { notes.push(`lối vào "${entry}" không trỏ tới tệp TypeScript trong src`); continue; }
    out.push({ entry, file });
  }
  out.sort((a, b) => cmp(a.entry, b.entry));
  return { entries: out, note: notes.join('; ').slice(0, 200) || undefined };
}
/** Gói workspace ⇒ `paths` cho TypeScript: lối vào cụ thể qua entriesOf; lối vào mẫu './x/*' theo điều kiện development / source (.ts) hoặc dist/*.d.ts ⇒ src/*.ts. */
export function workspacePaths(repo) {
  const out = {};
  for (const f of walkPkgJson(repo)) {
    let j; try { j = JSON.parse(readFileSync(f, 'utf8')); } catch { continue; }
    if (!j.name || dirname(f) === resolve(repo)) continue;
    const pd = dirname(f);
    for (const { entry, file } of entriesOf(j, (rel) => existsSync(join(pd, rel))).entries) out[`${j.name}${entry === '.' ? '' : entry.slice(1)}`] = [join(pd, file).replace(/\\/g, '/')];
    for (const [entry, v] of Object.entries(j.exports && typeof j.exports === 'object' ? j.exports : {})) {
      if (!entry.includes('*')) continue;
      const t = typeof v === 'string' ? v : v?.development ?? v?.source ?? v?.types ?? v?.default;
      if (typeof t !== 'string') continue;
      const src = t.replace(/^\.\//, '').replace(/^dist\//, 'src/').replace(/\.d\.ts$|\.m?js$/, '.ts');
      out[`${j.name}${entry.slice(1)}`] = [join(pd, src).replace(/\\/g, '/')];
    }
  }
  return out;
}
/** Mã công khai: `<gói>` + (lối vào khác '.' ⇒ `/<lối vào>`) + `#<tên>`. */
export const publicId = (pkgName, entry, name) => `${pkgName}${entry === '.' ? '' : entry.slice(1)}#${name}`;

const leaksIn = (s) => LEAKS.filter(([re]) => re.test(s)).map(([, n]) => n);
/** Che đoạn trông như bí mật / đường dẫn máy trong chữ lấy từ mã (TSDoc có thể ghi `?token=…` làm ví dụ). Bộ kiểm R-SYM-7 vẫn chặn nếu còn sót. */
export const redact = (s) => LEAKS.reduce((acc, [re, n]) => acc.replace(new RegExp(re.source, `${re.flags.replace('g', '')}g`), `[che: ${n}]`), String(s));

/** Luật ngoài khuôn (SC-SYM-1). Trả [{ rule, message }]. */
export function semanticErrors(inv) {
  const out = []; const e = (rule, message) => out.push({ rule, message });
  const ids = inv.symbols.map((s) => s.id);
  if (new Set(ids).size !== ids.length) e('R-SYM-1', 'mã symbol trùng');
  if (canon(ids) !== canon([...ids].sort(cmp))) e('R-SYM-2', 'symbols phải xếp theo mã (tất định)');
  const c = { symbols: inv.symbols.length, public: inv.symbols.filter((s) => s.public.value === true).length,
    with_summary: inv.symbols.filter((s) => s.summary.source !== 'unknown').length, with_role: inv.symbols.filter((s) => s.role.source !== 'unknown').length };
  if (canon(c) !== canon(inv.counts)) e('R-SYM-3', `counts lệch: ${canon(inv.counts)} ≠ ${canon(c)}`);
  for (const s of inv.symbols) {
    if (s.public.value === true && !s.id.startsWith(`${s.package}`) && !(s.public.entries ?? []).some((en) => s.id.startsWith(`${en}#`))) e('R-SYM-4', `${s.id}: symbol công khai phải mang mã <gói>#<tên>`);
    if (inv.visibility === 'public') {
      if (s.public.value !== true) e('R-SYM-5', `${s.id}: bản công khai chỉ chứa symbol công khai`);
      if (s.role.source === 'inferred') e('R-SYM-6', `${s.id}: bản công khai không mang vai trò suy đoán (ADR-0003)`);
    }
    for (const [k, v] of [['id', s.id], ['path', s.path], ['signature', s.signature.value], ['summary', s.summary.value]]) {
      const l = leaksIn(v); if (l.length) e('R-SYM-7', `${s.id}.${k}: ${l.join(', ')}`);
    }
  }
  if (inv.visibility === 'public' && !inv.release) e('R-SYM-8', 'bản công khai phải có release');
  return out;
}
export function checkInventory(inv) {
  const se = validate(SCHEMA, SCHEMA.$defs.inventory, inv);
  if (se.length) return se.map((m) => ({ rule: 'schema', message: m }));
  return semanticErrors(inv);
}
export function checkAllowlist(a) { return validate(SCHEMA, SCHEMA.$defs.allowlist, a).map((m) => ({ rule: 'schema', message: m })); }

const countsOf = (symbols) => ({ symbols: symbols.length, public: symbols.filter((s) => s.public.value === true).length,
  with_summary: symbols.filter((s) => s.summary.source !== 'unknown').length, with_role: symbols.filter((s) => s.role.source !== 'unknown').length });

/** Bản nội bộ ⇒ bản công khai: chỉ gói trong allowlist, chỉ symbol công khai, bỏ vai trò suy đoán và đường dẫn dòng. */
export function toPublic(inv, allowlist, release) {
  const pkgs = allowlist.repos?.[inv.repo]?.packages ?? [];
  // [2026-12-11 01:20 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — công khai theo lối vào thuộc gói trong allowlist (xuất lại từ gói ngoài allowlist vẫn là API của gói đó)
  const viaAllowed = (s) => (s.public.entries ?? []).some((en) => pkgs.some((p) => en === p || en.startsWith(`${p}/`)));
  const symbols = inv.symbols.filter((s) => s.public.value === true && (pkgs.includes(s.package) || viaAllowed(s)))
    .map((s) => ({ ...s, role: s.role.source === 'inferred' ? unknown('vai trò suy đoán không công bố') : s.role }));
  return { ...inv, visibility: 'public', release, packages: (inv.packages ?? []).filter((p) => pkgs.includes(p.name)), counts: countsOf(symbols), symbols };
}

// ── lịch sử (V2-2) ─────────────────────────────────────────────────────────────────────────────
const shape = (sig, name) => String(sig ?? '').split(name).join('§');
/** So hai bản kiểm kê theo mã. Mã mất + mã mới cùng gói, cùng loại, cùng chữ ký (bỏ tên) ⇒ 'unresolved' (ứng viên đổi tên), không phải 'removed'. */
export function diffInventories(a, b) {
  const A = new Map(a.symbols.map((x) => [x.id, x])); const B = new Map(b.symbols.map((x) => [x.id, x]));
  const out = [];
  const pick = (x) => ({ path: x.path, kind: x.kind, signature: x.signature.value });
  for (const [id, x] of A) {
    const y = B.get(id); if (!y) continue;
    if (x.path !== y.path) out.push({ id, type: 'moved', before: { path: x.path }, after: { path: y.path } });
    if (x.signature.value !== y.signature.value) out.push({ id, type: 'signature', before: { signature: x.signature.value }, after: { path: y.path, signature: y.signature.value } });
    if (x.summary.value !== y.summary.value) out.push({ id, type: 'doc', before: { summary: x.summary.value }, after: { path: y.path, summary: y.summary.value } });
    if (canon(x.public) !== canon(y.public)) out.push({ id, type: 'visibility', before: { public: x.public.value }, after: { path: y.path, public: y.public.value } });
    if (canon(x.role) !== canon(y.role)) out.push({ id, type: 'role', before: { role: x.role.value }, after: { path: y.path, role: y.role.value } });
  }
  const gone = [...A.values()].filter((x) => !B.has(x.id)); const fresh = [...B.values()].filter((y) => !A.has(y.id));
  const used = new Set();
  for (const x of gone) {
    const cands = fresh.filter((y) => !used.has(y.id) && y.package === x.package && y.kind === x.kind && shape(y.signature.value, y.name) === shape(x.signature.value, x.name));
    if (cands.length === 1) { used.add(cands[0].id); out.push({ id: x.id, type: 'unresolved', candidate: cands[0].id, before: pick(x), after: pick(cands[0]) }); }
    else out.push({ id: x.id, type: 'removed', before: pick(x) });
  }
  for (const y of fresh) if (!used.has(y.id)) out.push({ id: y.id, type: 'added', after: pick(y) });
  return out.sort((p, q) => cmp(p.id, q.id) || cmp(p.type, q.type));
}
/** Số PR gộp (first-parent, "Merge pull request #N") chạm các tệp giữa hai mốc. null = git không đọc được hai mốc. */
export function prsTouching(repo, from, to, paths) {
  const r = spawnSync('git', ['-C', repo, 'log', '--first-parent', '--merges', '--format=%s', `${from}..${to}`, '--', ...paths], { encoding: 'utf8' });
  if (r.status !== 0) return null;
  return [...new Set([...r.stdout.matchAll(/Merge pull request #(\d+)/g)].map((m) => Number(m[1])))].sort((x, y) => x - y).slice(0, 50);
}
export function buildChanges(a, b, { repo, now = new Date() } = {}) {
  const list = diffInventories(a, b);
  const canGit = repo && a.head_sha !== 'unknown' && b.head_sha !== 'unknown';
  for (const c of list) {
    const paths = [...new Set([c.before?.path, c.after?.path].filter(Boolean))];
    const prs = canGit && paths.length ? prsTouching(repo, a.head_sha, b.head_sha, paths) : null;
    c.evidence = prs ? { prs, source: 'extracted' } : { prs: [], source: 'unknown', reason: !canGit ? 'không có repo / mốc để tra PR' : paths.length ? 'git không đọc được hai mốc' : 'thay đổi không gắn tệp' };
    if (prs && !prs.length) c.evidence = { prs: [], source: 'unknown', reason: 'không có PR gộp nào chạm tệp (commit thẳng?)' };
  }
  const counts = {}; for (const c of list) counts[c.type] = (counts[c.type] ?? 0) + 1;
  return { schema: 'bizcity_symbol_changes@1', repo: b.repo, visibility: a.visibility === 'public' && b.visibility === 'public' ? 'public' : 'internal',
    from: { release: a.release ?? null, head_sha: a.head_sha }, to: { release: b.release ?? null, head_sha: b.head_sha },
    generated_at: now.toISOString().replace(/\.\d{3}Z$/, 'Z'), counts, changes: list };
}
export function checkChanges(c) {
  const se = validate(SCHEMA, SCHEMA.$defs.changes, c);
  if (se.length) return se.map((m) => ({ rule: 'schema', message: m }));
  const out = [];
  const keys = c.changes.map((x) => `${x.id}\u0000${x.type}`);
  if (canon(keys) !== canon([...keys].sort(cmp))) out.push({ rule: 'R-SYM-2', message: 'changes phải xếp theo mã, loại' });
  const n = {}; for (const x of c.changes) n[x.type] = (n[x.type] ?? 0) + 1;
  if (canon(n) !== canon(c.counts)) out.push({ rule: 'R-SYM-3', message: 'counts lệch' });
  for (const x of c.changes) {
    if (x.type === 'unresolved' && !x.candidate) out.push({ rule: 'R-SYM-10', message: `${x.id}: unresolved phải có ứng viên` });
    if (x.evidence.source === 'unknown' && !x.evidence.reason) out.push({ rule: 'R-SYM-10', message: `${x.id}: bằng chứng unknown phải có lý do` });
    const l = leaksIn(JSON.stringify([x.before, x.after])); if (l.length) out.push({ rule: 'R-SYM-7', message: `${x.id}: ${l.join(', ')}` });
  }
  return out;
}

// ── mục lục theo bản phát hành (V2-5) ─────────────────────────────────────────────────────────
/** So phiên bản kiểu semver: phần số so theo số; bản chính thức > bản thử (0.8.0 > 0.8.0-beta.18); phần sau '-' so theo từng mảnh. */
export function verCmp(a, b) {
  const split = (v) => { const i = v.indexOf('-'); return i < 0 ? [v, null] : [v.slice(0, i), v.slice(i + 1)]; };
  const parts = (x) => x.split(/[.+]/).map((p) => (/^\d+$/.test(p) ? Number(p) : p));
  const cmpParts = (p, q) => { for (let i = 0; i < Math.max(p.length, q.length); i++) { const x = p[i]; const y = q[i]; if (x === undefined) return -1; if (y === undefined) return 1; if (x === y) continue; if (typeof x === 'number' && typeof y === 'number') return x - y; return cmp(String(x), String(y)); } return 0; };
  const [ca, pa] = split(a); const [cb, pb] = split(b);
  const c = cmpParts(parts(ca), parts(cb)); if (c) return Math.sign(c);
  if (pa === pb) return 0; if (pa === null) return 1; if (pb === null) return -1;
  return Math.sign(cmpParts(parts(pa), parts(pb)));
}
export function buildIndex(dir = LIBRARY) {
  const repos = {};
  for (const repo of existsSync(dir) ? readdirSync(dir).filter((d) => !d.startsWith('_') && statSync(join(dir, d)).isDirectory()).sort() : []) {
    const cd = join(dir, repo, 'changes');
    const ch = existsSync(cd) ? readdirSync(cd).filter((x) => x.endsWith('.json')).map((x) => ({ x, c: JSON.parse(readFileSync(join(cd, x), 'utf8')) })) : [];
    const releases = readdirSync(join(dir, repo)).filter((x) => x.endsWith('.json')).map((x) => {
      const inv = JSON.parse(readFileSync(join(dir, repo, x), 'utf8'));
      const c = ch.find((y) => y.c.to.release === inv.release);
      return { release: inv.release, head_sha: inv.head_sha, generated_at: inv.generated_at, file: `${repo}/${x}`, counts: inv.counts,
        packages: (inv.packages ?? []).map((p) => p.name), changes: c ? { from: c.c.from.release, file: `${repo}/changes/${c.x}`, counts: c.c.counts } : null };
    }).sort((p, q) => verCmp(p.release, q.release));
    // [2026-12-11 01:20 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — chênh lệch đã merge chưa phát hành: chỉ bản mới nhất (theo generated_at) có gốc là bản phát hành mới nhất; bản phát hành mới hơn ⇒ không còn mục merged.
    const latest = releases.at(-1)?.release ?? null;
    const md = join(dir, repo, 'merged');
    const m = (existsSync(md) ? readdirSync(md).filter((x) => x.endsWith('.json')) : []).map((x) => ({ x, c: JSON.parse(readFileSync(join(md, x), 'utf8')) }))
      .filter((y) => y.c.from.release === latest).sort((p, q) => cmp(p.c.generated_at, q.c.generated_at) || cmp(p.x, q.x)).at(-1);
    repos[repo] = { latest, releases, ...(m ? { merged: { head_sha: m.c.to.head_sha, base_release: latest, generated_at: m.c.generated_at, file: `${repo}/merged/${m.x}`, counts: m.c.counts } } : {}) };
  }
  return { schema: 'bizcity_library_index@1', repos };
}

// ── cạnh dùng lại tĩnh (LCL-C02) ──────────────────────────────────────────────────────────────
// [2026-12-11 01:20 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — `uses`: repo dùng ⇒ cạnh import tới gói trong allowlist, đọc bằng AST (ts.createSourceFile, không cần chương trình),
//   phân giải theo phiên bản GHIM của repo dùng (tarball bản phát hành / bản npm chính xác) trong library/. Gói trùng tên nhưng khai trong chính repo dùng ⇒ KHÔNG phải dùng lại (bản sao / chủ khác).
//   import ≠ gọi; `import * as` / import động / import chỉ để chạy ⇒ tên '*' (unknown). Không lưu đường tệp hay URL của repo dùng — chỉ số chỗ import và số tệp.
const PKG_SKIP = new Set(['node_modules', 'dist', 'build', 'coverage']);
function walkPkgJson(dir, out = []) {
  for (const n of readdirSync(dir).sort()) {
    if (PKG_SKIP.has(n) || n.startsWith('.')) continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walkPkgJson(p, out); else if (n === 'package.json') out.push(p);
  }
  return out;
}
/** Phân loại chỉ định phụ thuộc (không giữ chuỗi gốc — có thể là URL). */
export function depSpec(spec, provider) {
  const s = String(spec ?? '');
  if (/^(workspace|file|link|portal):/.test(s)) return { kind: 'local', version: null };
  const tb = /github\.com\/([^/]+)\/([^/]+)\/releases\/download\/v?([^/]+)\//.exec(s);
  if (tb) return tb[2] === provider ? { kind: 'release_tarball', version: tb[3] } : { kind: 'foreign_tarball', version: null };
  if (/^(git\+|git:|github:|https?:)/.test(s)) return { kind: 'git', version: null };
  if (/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/.test(s)) return { kind: 'registry_exact', version: s };
  return { kind: 'registry_range', version: null };
}
/** Tên import ⇒ [{ spec, name, typeOnly }] từ một tệp (AST). */
export function importsOf(ts, file, text) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out = [];
  const add = (spec, name, typeOnly = false) => out.push({ spec, name, typeOnly });
  const visit = (n) => {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
      const spec = n.moduleSpecifier.text;
      if (ts.isImportDeclaration(n)) {
        const c = n.importClause;
        if (!c) add(spec, '*');
        else {
          if (c.name) add(spec, 'default', c.isTypeOnly);
          const b = c.namedBindings;
          if (b && ts.isNamespaceImport(b)) add(spec, '*', c.isTypeOnly);
          if (b && ts.isNamedImports(b)) for (const el of b.elements) add(spec, (el.propertyName ?? el.name).text, c.isTypeOnly || el.isTypeOnly);
        }
      } else if (n.exportClause && ts.isNamedExports(n.exportClause)) for (const el of n.exportClause.elements) add(spec, (el.propertyName ?? el.name).text, n.isTypeOnly || el.isTypeOnly);
      else add(spec, '*', n.isTypeOnly);
    } else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteral(n.arguments[0])) add(n.arguments[0].text, '*');
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}
export function extractUses(repo, { ts, consumer, allowlist = readJson(join(LIBRARY, 'allowlist.json')), now = new Date() }) {
  const provided = new Map(); for (const [r, v] of Object.entries(allowlist.repos ?? {})) for (const p of v.packages) provided.set(p, r);
  const names = [...provided.keys()].sort((a, b) => b.length - a.length);
  const pkgFiles = walkPkgJson(repo);
  const local = new Set(); const deps = new Map();
  for (const f of pkgFiles) {
    let j; try { j = JSON.parse(readFileSync(f, 'utf8')); } catch { continue; }
    if (provided.has(j.name)) local.add(j.name);
    for (const sec of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) for (const [n, s] of Object.entries(j[sec] ?? {})) {
      if (!provided.has(n)) continue;
      const d = depSpec(s, provided.get(n)); const k = `${n}\u0000${d.kind}\u0000${d.version}`;
      if (!deps.has(k)) deps.set(k, { package: n, provider: provided.get(n), spec_kind: d.kind, version: d.version });
    }
  }
  const versionOf = (pkg) => { const vs = [...deps.values()].filter((d) => d.package === pkg && d.version).map((d) => d.version); return [...new Set(vs)].length === 1 ? vs[0] : null; };
  const edges = new Map(); let scanned = 0; const localHits = new Set();
  for (const f of walk(repo)) {
    scanned++;
    for (const im of importsOf(ts, f, readFileSync(f, 'utf8'))) {
      const pkg = names.find((n) => im.spec === n || im.spec.startsWith(`${n}/`));
      if (!pkg) continue;
      if (local.has(pkg)) { localHits.add(pkg); continue; }
      const id = `${im.spec}#${im.name}`;
      const e = edges.get(id) ?? { asset_id: id, package: pkg, provider: provided.get(pkg), imports: 0, files: new Set(), type_only: true };
      e.imports++; e.files.add(f); e.type_only &&= im.typeOnly; edges.set(id, e);
    }
  }
  // phân giải + chuẩn hoá alias: một tài sản có thể công khai qua nhiều lối vào (contracts#sumMoney = module-sdk#sumMoney) ⇒ cạnh mang mã CHUẨN (mã trong library/), `via` = đường import thật.
  const snap = new Map();
  const load = (p) => {
    if (!snap.has(p)) {
      const inv = readJson(p); const alias = new Map();
      for (const sy of inv.symbols) { alias.set(sy.id, sy.id); for (const en of sy.public.entries ?? []) if (!alias.has(`${en}#${sy.name}`)) alias.set(`${en}#${sy.name}`, sy.id); }
      snap.set(p, { alias, notes: Object.fromEntries((inv.packages ?? []).map((k) => [k.name, k.note ?? ''])) });
    }
    return snap.get(p);
  };
  const grouped = new Map();
  for (const e of edges.values()) {
    const v = versionOf(e.package);
    let r;
    if (e.asset_id.endsWith('#*')) r = { id: e.asset_id, resolved: null, reason: 'import cả không gian tên / động — không biết tên' };
    else if (!v) r = { id: e.asset_id, resolved: null, reason: 'không xác định được phiên bản ghim duy nhất' };
    else {
      const p = join(LIBRARY, e.provider, `${v}.json`);
      if (!existsSync(p)) r = { id: e.asset_id, resolved: null, reason: `bản ${v} không có trong library/` };
      else {
        const sn = load(p); const nm = e.asset_id.split('#')[1]; const canonId = sn.alias.get(e.asset_id);
        if (canonId) r = { id: canonId, resolved: true };
        else if (new RegExp(`xuất lại không phân giải được:.*\\b${nm.replace(/[$]/g, '\\$')}\\b`).test(sn.notes[e.package] ?? '')) r = { id: e.asset_id, resolved: null, reason: `xuất lại từ gói ngoài, bộ trích chưa đọc được (${v})` };
        else r = { id: e.asset_id, resolved: false, reason: `không có trong API công khai ${v}` };
      }
    }
    const g = grouped.get(r.id) ?? { asset_id: r.id, package: r.id.split('#')[0].replace(/^(@[^/]+\/[^/]+|[^@/][^/]*).*$/, '$1'), provider: e.provider, release: v, imports: 0, files: new Set(), type_only: true, via: new Set(), resolved: r.resolved, reason: r.reason };
    g.imports += e.imports; for (const f of e.files) g.files.add(f); g.type_only &&= e.type_only; g.via.add(e.asset_id); grouped.set(r.id, g);
  }
  const list = [...grouped.values()].sort((a, b) => cmp(a.asset_id, b.asset_id)).map((g) => {
    const via = [...g.via].filter((x) => x !== g.asset_id).sort(cmp);
    return { asset_id: g.asset_id, package: g.package, provider: g.provider, release: g.release, imports: g.imports, files: g.files.size, type_only: g.type_only,
      ...(via.length ? { via } : {}), resolved: g.resolved, ...(g.reason ? { reason: g.reason } : {}) };
  });
  const head = git(repo, ['rev-parse', 'HEAD']) ?? 'unknown';
  return {
    schema: 'bizcity_library_uses@1', consumer, head_sha: head, dirty: !!git(repo, ['status', '--porcelain']),
    generated_at: now.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    local_same_name: [...local].sort().map((name) => ({ package: name, imports: localHits.has(name) })),
    dependencies: [...deps.values()].sort((a, b) => cmp(a.package, b.package) || cmp(a.spec_kind, b.spec_kind)),
    counts: { files: scanned, edges: list.length, resolved: list.filter((x) => x.resolved === true).length, unresolved: list.filter((x) => x.resolved !== true).length },
    edges: list,
  };
}
export function checkUses(u) {
  const se = validate(SCHEMA, SCHEMA.$defs.uses, u);
  if (se.length) return se.map((m) => ({ rule: 'schema', message: m }));
  const out = [];
  const ids = u.edges.map((x) => x.asset_id);
  if (canon(ids) !== canon([...new Set(ids)].sort(cmp))) out.push({ rule: 'R-SYM-2', message: 'edges phải xếp theo mã, không trùng' });
  const c = { files: u.counts.files, edges: u.edges.length, resolved: u.edges.filter((x) => x.resolved === true).length, unresolved: u.edges.filter((x) => x.resolved !== true).length };
  if (canon(c) !== canon(u.counts)) out.push({ rule: 'R-SYM-3', message: 'counts lệch' });
  for (const x of u.edges) if (x.resolved !== true && !x.reason) out.push({ rule: 'R-SYM-10', message: `${x.asset_id}: chưa phân giải phải có lý do` });
  const l = leaksIn(JSON.stringify(u)); if (l.length) out.push({ rule: 'R-SYM-7', message: l.join(', ') });
  return out;
}

// ── tra thư viện (V2-3) ───────────────────────────────────────────────────────────────────────
export const fold = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
/** Tìm trong một bản kiểm kê: mọi từ của câu tra phải khớp (không dấu); điểm: tên > mã > mô tả > chữ ký. */
export function findSymbols(inv, query, limit = 20) {
  const words = fold(query).split(/[^a-z0-9_@#/.-]+/).filter(Boolean);
  if (!words.length) return [];
  const hits = [];
  for (const sym of inv.symbols) {
    const f = { name: fold(sym.name), id: fold(sym.id), sum: sym.summary.source === 'unknown' ? '' : fold(sym.summary.value), sig: fold(sym.signature.value) };
    let score = 0; let ok = true;
    for (const w of words) {
      const sc = f.name === w ? 8 : f.name.includes(w) ? 5 : f.id.includes(w) ? 3 : f.sum.includes(w) ? 2 : f.sig.includes(w) ? 1 : 0;
      if (!sc) { ok = false; break; } score += sc;
    }
    if (ok) hits.push({ score, sym });
  }
  return hits.sort((a, b) => b.score - a.score || cmp(a.sym.id, b.sym.id)).slice(0, limit).map((h) => h.sym);
}

// ── chỉ báo (V2-4) ────────────────────────────────────────────────────────────────────────────
/** Symbol công khai mới / đổi chữ ký so với bản công khai gần nhất, thiếu mô tả hoặc vai trò. Chỉ gói trong allowlist (bề mặt thư viện). */
export function adviseGaps(current, baseline, packages) {
  const prev = new Map((baseline?.symbols ?? []).map((x) => [x.id, x]));
  const out = [];
  for (const sym of current.symbols) {
    if (sym.public.value !== true || !packages.includes(sym.package)) continue;
    const old = prev.get(sym.id);
    const why = !old ? 'mới' : old.signature.value !== sym.signature.value ? 'đổi chữ ký' : null;
    if (!why) continue;
    const miss = [sym.summary.source === 'unknown' && 'mô tả TSDoc', sym.role.source === 'unknown' && '@bizcity-role'].filter(Boolean);
    if (miss.length) out.push({ id: sym.id, path: sym.path, line: sym.line, why, missing: miss });
  }
  return out.sort((a, b) => cmp(a.id, b.id));
}

// ── trích (cần typescript của repo app) ───────────────────────────────────────────────────────
export function loadTs(dir) {
  const req = createRequire(join(resolve(dir), 'package.json'));
  return req('typescript');
}
const git = (repo, args) => { const r = spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
const relTo = (repo, f) => relative(repo, f).replace(/\\/g, '/');

function walk(dir, out = []) {
  for (const n of readdirSync(dir).sort()) {
    if (n === 'node_modules' || n.startsWith('.')) continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out); else if (/\.(ts|tsx|mts)$/.test(n) && !n.endsWith('.d.ts')) out.push(p);
  }
  return out;
}
function packageOf(repo, dir) {
  for (let d = resolve(repo, dir); d.startsWith(resolve(repo)); d = dirname(d)) {
    if (existsSync(join(d, 'package.json'))) return d === resolve(repo) ? null : d;
    if (d === dirname(d)) break;
  }
  return null;
}

const KIND = (ts, d) => {
  if (ts.isFunctionDeclaration(d)) return 'function';
  if (ts.isClassDeclaration(d)) return 'class';
  if (ts.isInterfaceDeclaration(d)) return 'interface';
  if (ts.isTypeAliasDeclaration(d)) return 'type';
  if (ts.isEnumDeclaration(d)) return 'enum';
  if (ts.isModuleDeclaration(d)) return 'namespace';
  if (ts.isVariableDeclaration(d)) return d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer)) ? 'function' : 'const';
  return null;
};

/** Quét repo theo chính sách ⇒ bản NỘI BỘ bizcity_symbol_inventory@1. */
export function extract(repo, policy, { ts, now = new Date() } = {}) {
  repo = resolve(repo);
  const ex = policy.exclude.map((g) => new RegExp(globToRe(g)));
  const dirs = expandPaths(repo, policy.paths);
  const files = [...new Set(dirs.flatMap((d) => walk(join(repo, d))))].filter((f) => !ex.some((r) => r.test(relTo(repo, f)))).sort();
  const cfgPath = ['tsconfig.base.json', 'tsconfig.json'].map((n) => join(repo, n)).find(existsSync);
  let options = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, strict: true };
  if (cfgPath) options = { ...ts.parseJsonConfigFileContent(ts.readConfigFile(cfgPath, ts.sys.readFile).config, ts.sys, repo).options, ...{ moduleResolution: ts.ModuleResolutionKind.Bundler, module: ts.ModuleKind.ESNext } };
  // [2026-12-11 01:20 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — sửa thiếu: gói workspace xuất lại từ gói khác (module-sdk ← @bizcity/platform/core/*) không phân giải được khi
  //   cây không có node_modules / dist ⇒ symbol bị bỏ âm thầm (defineAction, z, sql…). Ánh xạ tên gói workspace ⇒ mã nguồn theo exports (kể cả lối vào mẫu './*').
  const ws = workspacePaths(repo);
  if (Object.keys(ws).length) options = { ...options, baseUrl: options.baseUrl ?? repo, paths: { ...ws, ...(options.paths ?? {}) } };
  const program = ts.createProgram(files, { ...options, noEmit: true, skipLibCheck: true, allowJs: false });
  const checker = program.getTypeChecker();
  const inScope = new Set(files.map((f) => resolve(f)));
  const keyOf = (d) => `${resolve(d.getSourceFile().fileName)}:${d.getStart()}`;
  const resolveSym = (s) => (s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s);
  const exportsOf = (file) => { const sf = program.getSourceFile(file); const m = sf && checker.getSymbolAtLocation(sf); return m ? checker.getExportsOfModule(m) : []; };

  // gói + bề mặt công khai
  const pkgDirs = [...new Set(dirs.map((d) => packageOf(repo, d)).filter(Boolean))].sort();
  const packages = []; const pub = new Map(); const pkgOfDir = []; const lost = new Map();
  for (const pd of pkgDirs) {
    const pj = JSON.parse(readFileSync(join(pd, 'package.json'), 'utf8'));
    const { entries, note } = entriesOf(pj, (rel) => existsSync(join(pd, rel)), () => walk(pd).map((x) => relTo(pd, x))); // [2026-12-11 11:18 PM Johnny Chu - Chu Hoàng Anh] LCL-META
    const rel = relTo(repo, pd);
    packages.push({ name: pj.name, path: rel, entries: entries.map((x) => x.entry), ...(note ? { note } : {}) });
    pkgOfDir.push({ dir: `${rel}/`, name: pj.name, determinable: !note, hasEntries: entries.length > 0 });
    for (const { entry, file } of entries) for (const s of exportsOf(join(pd, file))) {
      const r = resolveSym(s); const d = r.declarations?.[0];
      if (!d) { lost.set(pj.name, [...(lost.get(pj.name) ?? []), s.getName()]); continue; }
      const k = keyOf(d); const cur = pub.get(k) ?? [];
      cur.push({ entry: `${pj.name}${entry === '.' ? '' : entry.slice(1)}`, id: publicId(pj.name, entry, s.getName()) });
      pub.set(k, cur);
    }
  }

  // xuất lại không phân giải được ⇒ ghi vào note của gói (không bỏ âm thầm)
  for (const pk of packages) {
    const l = lost.get(pk.name); if (!l) continue;
    const msg = `${l.length} xuất lại không phân giải được: ${l.slice(0, 6).join(', ')}${l.length > 6 ? '…' : ''}`;
    pk.note = (pk.note ? `${pk.note}; ${msg}` : msg).slice(0, 200);
  }
  const seen = new Map();
  for (const file of files) for (const s of exportsOf(file)) {
    const r = resolveSym(s); const d = r.declarations?.[0];
    if (!d || !inScope.has(resolve(d.getSourceFile().fileName))) continue;
    const k = keyOf(d); if (seen.has(k)) continue;
    const kind = KIND(ts, d); if (!kind) continue;
    const sf = d.getSourceFile(); const path = relTo(repo, sf.fileName);
    const pkg = pkgOfDir.find((p) => path.startsWith(p.dir));
    const pubHits = (pub.get(k) ?? []).sort((a, b) => cmp(a.id, b.id));
    // tên = tên công khai (export đổi tên `defineThing as defineModule` ⇒ defineModule); không công khai ⇒ tên khai báo
    const name = pubHits[0]?.id.split('#')[1] ?? (r.getName() === 'default' ? s.getName() : r.getName());
    let publicField;
    if (pubHits.length) publicField = { value: true, entries: [...new Set(pubHits.map((h) => h.entry))] };
    else if (pkg && !pkg.determinable) publicField = unknown('gói có lối vào không xác định được (exports dạng mẫu hoặc không phải TypeScript) — không đoán');
    else publicField = { value: false, entries: [] };
    let sig;
    try {
      const t = checker.getTypeOfSymbolAtLocation(r, d);
      const fmt = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinitionOutsideCurrentScope;
      if (kind === 'function') sig = checker.getSignaturesOfType(t, ts.SignatureKind.Call).map((x) => `${name}${checker.signatureToString(x, undefined, fmt)}`).join(' | ');
      else if (kind === 'const') sig = `const ${name}: ${checker.typeToString(t, undefined, fmt)}`;
      else if (kind === 'type') sig = `type ${name} = ${checker.typeToString(checker.getDeclaredTypeOfSymbol(r), undefined, fmt | ts.TypeFormatFlags.InTypeAlias)}`;
      else sig = `${kind} ${name}`;
    } catch { sig = ''; }
    const tags = ts.getJSDocTags(ts.isVariableDeclaration(d) ? d.parent.parent : d);
    const roleTag = tags.find((t) => t.tagName.text === 'bizcity-role');
    const roleText = roleTag ? (typeof roleTag.comment === 'string' ? roleTag.comment : ts.getTextOfJSDocComment?.(roleTag.comment) ?? '') : null;
    seen.set(k, {
      id: pubHits[0]?.id ?? `${path}#${name}`, kind, name, path,
      line: sf.getLineAndCharacterOfPosition(d.getStart()).line + 1,
      package: pkg?.name ?? null, exported: true, public: publicField,
      signature: sig ? known(redact(cleanType(sig))) : unknown('không in được chữ ký'),
      summary: summaryFrom(redact(ts.displayPartsToString(r.getDocumentationComment(checker)))),
      role: roleFrom(roleText), layer: layerFrom(sf.text),
    });
  }
  const symbols = [...seen.values()];
  const dup = new Map(); for (const s of symbols) { const n = (dup.get(s.id) ?? 0) + 1; dup.set(s.id, n); if (n > 1) s.id = `${s.id}~${n}`; }
  symbols.sort((a, b) => cmp(a.id, b.id));
  const head = git(repo, ['rev-parse', 'HEAD']);
  return {
    schema: 'bizcity_symbol_inventory@1', visibility: 'internal', repo: policy.repo, release: null,
    head_sha: head && /^[0-9a-f]{40}$/.test(head) ? head : 'unknown',
    dirty: (git(repo, ['status', '--porcelain', '--', ...policy.paths]) ?? '') !== '',
    generated_at: now.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    extractor: { tool: TOOL, typescript: ts.version }, scope_hash: scopeHash(policy),
    counts: countsOf(symbols), packages, symbols,
  };
}

// ── tự kiểm ───────────────────────────────────────────────────────────────────────────────────
const mergePatch = (t, p) => { if (p === null || typeof p !== 'object' || Array.isArray(p)) return p; const o = t && typeof t === 'object' && !Array.isArray(t) ? { ...t } : {}; for (const [k, v] of Object.entries(p)) { if (v === null) delete o[k]; else o[k] = mergePatch(o[k], v); } return o; };
export function runVectors(check) {
  const bad = [];
  for (const c of VECTORS.cases) {
    const v = mergePatch(structuredClone(VECTORS.bases[c.base]), c.patch ?? {});
    if (c.fixCounts) v.counts = countsOf(v.symbols);
    const errs = check(v);
    if (c.valid && errs.length) bad.push(`${c.name}: cần hợp lệ, ra ${errs.map((e) => `${e.rule} ${e.message}`).join('; ')}`);
    if (!c.valid && !errs.length) bad.push(`${c.name}: cần bị bắt (${c.rule}), lại hợp lệ`);
    if (!c.valid && c.rule && errs.length && !errs.some((e) => e.rule === c.rule)) bad.push(`${c.name}: sai luật — cần ${c.rule}, có ${[...new Set(errs.map((e) => e.rule))].join(', ')}`);
  }
  return bad;
}
const dropRule = (rule) => (v) => checkInventory(v).filter((e) => e.rule !== rule);
const MUTANTS = Object.fromEntries(['R-SYM-1', 'R-SYM-2', 'R-SYM-3', 'R-SYM-5', 'R-SYM-6', 'R-SYM-7', 'R-SYM-8', 'schema'].map((r) => [`bỏ ${r}`, dropRule(r)]));

function selfTestPure() {
  const bad = [];
  const eq = (name, a, b) => { if (canon(a) !== canon(b)) bad.push(`${name}: ${canon(a)} ≠ ${canon(b)}`); };
  eq('roleFrom DOM', roleFrom('DOM'), { value: 'DOM', source: 'declared' });
  eq('roleFrom DOM INT', roleFrom(' DOM, INT '), { value: 'DOM', secondary: ['INT'], source: 'declared' });
  if (roleFrom('XYZ').source !== 'unknown' || roleFrom(null).value !== 'UNKNOWN' || roleFrom('').source !== 'unknown') bad.push('roleFrom: mã sai / thiếu phải ra UNKNOWN');
  eq('summaryFrom', summaryFrom('Tính giá vốn. Chi tiết ở dưới.\n\nĐoạn hai'), { value: 'Tính giá vốn.', source: 'extracted' });
  if (summaryFrom('  ').source !== 'unknown') bad.push('summaryFrom: trống phải UNKNOWN');
  if (summaryFrom('[2026-12-07 11:40 AM Ai Đó] UAR-AT-01 — thao tác cài.\nCâu sau.').source !== 'unknown') bad.push('summaryFrom: dấu R-SIG ở đầu không phải mô tả'); // [2026-12-11 11:41 PM Johnny Chu - Chu Hoàng Anh] LCL-META
  eq('summaryFrom câu trước dấu', summaryFrom('Apply pending migrations.\n[2026-12-05 06:10 PM Ai Đó] UAR-01 — x'), { value: 'Apply pending migrations.', source: 'extracted' });
  eq('layerFrom', layerFrom('// Copyright\n// @bizcity-layer kernel\nx'), { value: 'kernel', source: 'extracted' });
  if (redact('xem ?token=abc và D:\\work').includes('abc') || leaksIn(redact('API_KEY=x; /home/u/a')).length) bad.push('redact: còn sót bí mật / đường dẫn máy');
  eq('cleanType', cleanType('(a: import("D:/x/y").Foo) => void'), '(a: Foo) => void');
  const ex = (rel) => ['src/index.ts', 'src/web.tsx'].includes(rel);
  eq('entriesOf exports', entriesOf({ exports: { '.': { types: './dist/index.d.ts', import: './dist/index.js' }, './web': './dist/web.js', './package.json': './package.json' } }, ex),
    { entries: [{ entry: '.', file: 'src/index.ts' }, { entry: './web', file: 'src/web.tsx' }], note: undefined });
  const wild = entriesOf({ exports: { './*': { development: './src/*.ts', default: './dist/*.js' } } }, ex);
  if (wild.entries.length || !wild.note?.includes('mẫu')) bad.push('entriesOf: lối vào mẫu phải ghi chú, không đoán');
  // [2026-12-11 11:18 PM Johnny Chu - Chu Hoàng Anh] LCL-META — có danh sách tệp ⇒ mở mẫu thành tệp có thật; bỏ test / index; không khớp ⇒ ghi chú
  const fl = ['src/index.ts', 'src/core/actions.ts', 'src/db/sql.ts', 'src/core/x.test.ts', 'src/test/h.ts', 'src/ui/grid.tsx', 'README.md'];
  eq('entriesOf mẫu + list', entriesOf({ exports: { './*': { development: './src/*.ts', default: './dist/*.js' } } }, ex, () => fl).entries,
    [{ entry: './core/actions', file: 'src/core/actions.ts' }, { entry: './db/sql', file: 'src/db/sql.ts' }]);
  eq('entriesOf mẫu dist ⇒ ts + tsx', entriesOf({ exports: { '.': './dist/index.js', './*': { types: './dist/*.d.ts' } } }, (x) => fl.includes(x), () => fl).entries.map((x) => x.entry),
    ['.', './core/actions', './db/sql', './ui/grid']);
  if (!entriesOf({ exports: { './*': './src/*.ts' } }, ex, () => ['README.md']).note?.includes('không khớp')) bad.push('entriesOf: mẫu không khớp tệp nào phải ghi chú');
  eq('entriesOf main', entriesOf({ main: './dist/index.js' }, ex).entries, [{ entry: '.', file: 'src/index.ts' }]);
  eq('publicId', [publicId('@b/sdk', '.', 'X'), publicId('@b/sdk', './web', 'Y')], ['@b/sdk#X', '@b/sdk/web#Y']);
  const base = VECTORS.bases.internal;
  const p = toPublic(base, { schema: 'bizcity_library_allowlist@1', repos: { [base.repo]: { packages: ['@demo/sdk'] } } }, '1.0.0');
  const pe = checkInventory(p);
  if (pe.length || p.symbols.some((s) => s.public.value !== true || s.package !== '@demo/sdk')) bad.push(`toPublic: ${pe.map((e) => e.rule + ' ' + e.message).join('; ')}`);
  for (const e of checkAllowlist(JSON.parse(readFileSync(join(LIBRARY, 'allowlist.json'), 'utf8')))) bad.push(`library/allowlist.json: ${e.message}`);
  const cur = structuredClone(base); cur.symbols[0].signature = { value: 'const VERSION: "2.0.0"', source: 'extracted' };
  cur.symbols.push({ ...structuredClone(base.symbols[1]), id: '@demo/sdk#moi', name: 'moi', role: unknown('chưa khai thẻ @bizcity-role') });
  eq('adviseGaps', adviseGaps(cur, base, ['@demo/sdk']).map((g) => `${g.id}:${g.why}:${g.missing.join('+')}`), ['@demo/sdk#VERSION:đổi chữ ký:mô tả TSDoc+@bizcity-role', '@demo/sdk#moi:mới:@bizcity-role']);
  if (adviseGaps(cur, base, []).length) bad.push('adviseGaps: gói ngoài allowlist không được nhắc');
  const fi = findSymbols(base, 'tinh gia'); // không dấu khớp "Tính giá"
  if (fi[0]?.id !== '@demo/sdk#tinhGia' || findSymbols(base, 'không có gì').length || findSymbols(base, '').length) bad.push(`findSymbols sai: ${fi.map((x) => x.id)}`);
  const vs = ['0.8.0', '0.8.0-beta.9', '0.10.0-beta.1', '0.8.0-beta.18', '0.8.0-rc.1', '0.9.0'];
  eq('verCmp', [...vs].sort(verCmp), ['0.8.0-beta.9', '0.8.0-beta.18', '0.8.0-rc.1', '0.8.0', '0.9.0', '0.10.0-beta.1']);
  for (const e of validate(SCHEMA, SCHEMA.$defs.index, buildIndex())) bad.push(`index: ${e}`);
  // V2-2: dời tệp ⇒ moved (không mất); đổi tên cùng chữ ký ⇒ unresolved (không tính xoá); mất hẳn ⇒ removed; mới ⇒ added
  const v1 = structuredClone(base); const v2 = structuredClone(base);
  v2.symbols[0].path = 'packages/sdk/src/ver.ts';
  v2.symbols[1] = { ...v2.symbols[1], id: '@demo/sdk#tinhGiaBan', name: 'tinhGiaBan', signature: { value: 'tinhGiaBan(giaVon: number, heSo?: number): number', source: 'extracted' } };
  v2.symbols.splice(2, 1);
  v2.symbols.push({ ...structuredClone(base.symbols[2]), id: 'packages/sdk/src/moi.ts#moi', name: 'moi', path: 'packages/sdk/src/moi.ts', signature: { value: 'moi(): void', source: 'extracted' } });
  v2.symbols.sort((p, q) => cmp(p.id, q.id)); v2.counts = countsOf(v2.symbols);
  const ch = buildChanges(v1, v2, { now: new Date('2026-12-10T12:00:00Z') });
  eq('diff', ch.changes.map((c) => `${c.type}:${c.id}${c.candidate ? '>' + c.candidate : ''}`),
    ['moved:@demo/sdk#VERSION', 'unresolved:@demo/sdk#tinhGia>@demo/sdk#tinhGiaBan', 'removed:packages/sdk/src/gia.ts#noiBo', 'added:packages/sdk/src/moi.ts#moi'].sort((p, q) => cmp(p.split(':')[1], q.split(':')[1])));
  for (const e of checkChanges(ch)) bad.push(`changes: ${e.rule} ${e.message}`);
  if (!checkChanges({ ...ch, changes: ch.changes.map((c) => { if (c.type !== 'unresolved') return c; const { candidate, ...rest } = c; return rest; }) }).some((e) => e.rule === 'R-SYM-10')) bad.push('checkChanges: unresolved thiếu ứng viên phải bị bắt');
  if (!checkChanges({ ...ch, counts: {} }).some((e) => e.rule === 'R-SYM-3')) bad.push('checkChanges: counts lệch phải bị bắt');
  if (!checkChanges({ ...ch, changes: [...ch.changes].reverse() }).some((e) => e.rule === 'R-SYM-2')) bad.push('checkChanges: thứ tự phải bị bắt');
  return bad;
}
/** SC-SYM-2: trích fixture bằng typescript thật (cần --ts). Kỳ vọng ghi trong fixture expected.json. */
function selfTestExtract(tsDir) {
  const bad = [];
  const ts = loadTs(tsDir);
  const policy = JSON.parse(readFileSync(join(FIX, 'bizcity.code-quality.json'), 'utf8'));
  const inv = extract(FIX, policy, { ts, now: new Date('2026-12-10T12:00:00Z') });
  for (const e of checkInventory(inv)) bad.push(`fixture: ${e.rule} ${e.message}`);
  const exp = JSON.parse(readFileSync(join(FIX, '..', 'expected.json'), 'utf8'));
  const got = Object.fromEntries(inv.symbols.map((s) => [s.id, { kind: s.kind, public: s.public.value, role: s.role.value, summary: s.summary.source !== 'unknown', layer: s.layer.value }]));
  eq2(bad, 'symbols', got, exp.symbols);
  eq2(bad, 'packages', inv.packages, exp.packages);
  const again = extract(FIX, policy, { ts, now: new Date('2026-12-10T12:00:00Z') });
  if (canon(again.symbols) !== canon(inv.symbols)) bad.push('trích hai lần ra khác nhau (không tất định)');
  return bad;
}
function eq2(bad, name, a, b) { if (canon(a) !== canon(b)) bad.push(`${name}:\n  ra   ${canon(a)}\n  cần ${canon(b)}`); }

// ── dòng lệnh ────────────────────────────────────────────────────────────────────────────────
const arg = (argv, k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const summary = (inv) => { const c = inv.counts; const pct = (n) => (c.symbols ? `${Math.round((100 * n) / c.symbols)} %` : '—'); return `${c.symbols} symbol · ${c.public} công khai · TSDoc ${pct(c.with_summary)} · vai trò ${pct(c.with_role)}`; };

export function main(argv = process.argv.slice(2)) {
  if (argv.includes('--self-test')) {
    const bad = runVectors(checkInventory).concat(selfTestPure());
    const survived = Object.entries(MUTANTS).filter(([, m]) => !runVectors(m).length).map(([n]) => n);
    for (const b of bad) console.error(`  ✘ ${b}`);
    for (const s of survived) console.error(`  ✘ đột biến sống: ${s}`);
    console.log(`SC-SYM-1 symbol-inventory --self-test: ${VECTORS.cases.length} vector, ${Object.keys(MUTANTS).length} đột biến — ${!bad.length && !survived.length ? 'ĐẠT' : 'KHÔNG ĐẠT'}`);
    const tsDir = arg(argv, '--ts') ?? process.env.BIZCITY_LEAN_TOOLS;
    let bad2 = [];
    if (tsDir) { bad2 = selfTestExtract(tsDir); for (const b of bad2) console.error(`  ✘ ${b}`); console.log(`SC-SYM-2 trích fixture bằng typescript: ${bad2.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); }
    else console.log('SC-SYM-2 trích fixture: BỎ QUA (không phải đạt) — cần --ts <thư mục công cụ có typescript> hoặc BIZCITY_LEAN_TOOLS');
    return bad.length || survived.length || bad2.length ? 1 : 0;
  }
  const cmd = argv[0];
  if (cmd === 'check') {
    let bad = 0; let n = 0;
    const al = join(LIBRARY, 'allowlist.json');
    for (const e of checkAllowlist(readJson(al))) { console.error(`  ✘ library/allowlist.json: ${e.message}`); bad++; }
    for (const repo of existsSync(LIBRARY) ? readdirSync(LIBRARY).filter((d) => !d.startsWith('_') && statSync(join(LIBRARY, d)).isDirectory()) : []) {
      const md = join(LIBRARY, repo, 'merged');
      for (const f of existsSync(md) ? readdirSync(md).filter((x) => x.endsWith('.json')) : []) {
        n++; const c = readJson(join(md, f)); const errs = checkChanges(c);
        if (c.visibility !== 'public' || c.repo !== repo || c.to.release !== null || `${c.to.head_sha}.json` !== f || !existsSync(join(LIBRARY, repo, `${c.from.release}.json`))) errs.push({ rule: 'R-SYM-9', message: 'library/<repo>/merged/ chỉ chứa chênh lệch công khai <sha>.json so với một bản phát hành có trong library/' });
        for (const e of errs) { console.error(`  ✘ library/${repo}/merged/${f}: ${e.rule} ${e.message}`); bad++; }
      }
      const cd = join(LIBRARY, repo, 'changes');
      for (const f of existsSync(cd) ? readdirSync(cd).filter((x) => x.endsWith('.json')) : []) {
        n++; const c = readJson(join(cd, f)); const errs = checkChanges(c);
        if (c.visibility !== 'public' || c.repo !== repo || `${c.from.release}..${c.to.release}.json` !== f) errs.push({ rule: 'R-SYM-9', message: 'library/<repo>/changes/ chỉ chứa biên nhận công khai tên <from>..<to>.json' });
        for (const e of errs) { console.error(`  ✘ library/${repo}/changes/${f}: ${e.rule} ${e.message}`); bad++; }
      }
      for (const f of readdirSync(join(LIBRARY, repo)).filter((x) => x.endsWith('.json'))) {
        n++; const inv = readJson(join(LIBRARY, repo, f));
        const errs = checkInventory(inv);
        if (inv.visibility !== 'public') errs.push({ rule: 'R-SYM-9', message: 'library/ chỉ chứa bản công khai' });
        if (inv.repo !== repo || `${inv.release}.json` !== f) errs.push({ rule: 'R-SYM-9', message: 'tên thư mục / tệp phải là <repo>/<release>.json' });
        for (const e of errs) { console.error(`  ✘ library/${repo}/${f}: ${e.rule} ${e.message}`); bad++; }
      }
    }
    const ud = join(LIBRARY, '_uses');
    for (const cons of existsSync(ud) ? readdirSync(ud) : []) for (const f of readdirSync(join(ud, cons)).filter((x) => x.endsWith('.json'))) {
      n++; const u = readJson(join(ud, cons, f)); const errs = checkUses(u);
      if (u.consumer !== cons || `${u.head_sha.slice(0, 12)}.json` !== f || u.dirty) errs.push({ rule: 'R-SYM-9', message: 'library/_uses/<repo dùng>/<sha12>.json, chỉ từ cây sạch' });
      for (const e of errs) { console.error(`  ✘ library/_uses/${cons}/${f}: ${e.rule} ${e.message}`); bad++; }
    }
    console.log(`SC-SYM-3 thư viện công khai: allowlist + ${n} tệp — ${bad ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    return bad ? 1 : 0;
  }
  if (cmd === 'find') {
    const q = argv[1] && !argv[1].startsWith('--') ? argv[1] : null;
    if (!q) { console.error('Dùng: find "<từ khoá>" [--repo <repo>] [--release <v>] [--limit n] [--json]'); return 2; }
    const idx = buildIndex(); const want = canonicalName(arg(argv, '--repo')); /* [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — find --repo open-backend = open-silk */ const limit = Number(arg(argv, '--limit') ?? 20);
    const out = [];
    for (const [repo, r] of Object.entries(idx.repos)) {
      if (want && repo !== want) continue;
      const rel = arg(argv, '--release') ?? r.latest;
      const e = r.releases.find((x) => x.release === rel);
      if (!e) { console.error(`  ! ${repo}: không có bản ${rel} trong library/ (có: ${r.releases.map((x) => x.release).join(', ')})`); continue; }
      const hits = findSymbols(readJson(join(LIBRARY, e.file)), q, limit);
      out.push({ repo, release: rel, packages: e.packages, hits: hits.map((h) => ({ id: h.id, kind: h.kind, summary: h.summary.source === 'unknown' ? null : h.summary.value, role: h.role.value, signature: h.signature.value })) });
    }
    if (argv.includes('--json')) { console.log(JSON.stringify({ query: q, results: out }, null, 2)); return 0; }
    for (const r of out) {
      console.log(`${r.repo} ${r.release} (${r.packages.join(', ')}): ${r.hits.length} kết quả cho "${q}"`);
      for (const h of r.hits) console.log(`  ${h.id}  [${h.kind}${h.role !== 'UNKNOWN' ? ` · ${h.role}` : ''}]  ${h.summary ?? '(chưa có mô tả)'}`);
    }
    console.log('Phạm vi: chỉ API công khai trong library/ (gói theo allowlist). Không thấy ≠ không có — tra thêm mã nguồn repo / bản nội bộ (scan) trước khi viết mới.');
    return 0;
  }
  if (cmd === 'index') {
    const idx = `${JSON.stringify(buildIndex(), null, 2)}\n`; const p = join(LIBRARY, 'index.json');
    const cur = existsSync(p) ? readFileSync(p, 'utf8').replace(/\r\n/g, '\n') : '';
    if (argv.includes('--check')) { const ok = cur === idx; console.log(`SC-SYM-4 library/index.json ${ok ? 'khớp — ĐẠT' : 'lệch tệp trong library/ — KHÔNG ĐẠT (chạy: node tools/symbol-inventory.mjs index)'}`); return ok ? 0 : 1; }
    writeFileSync(p, idx); console.log(`đã ghi library/index.json (${Object.keys(buildIndex().repos).length} repo)`); return 0;
  }
  if (cmd === 'changes') {
    const [o, nw] = [arg(argv, '--old'), arg(argv, '--new')];
    if (!o || !nw) { console.error('Dùng: changes --old a.json --new b.json [--repo <dir>] [--write]'); return 2; }
    const a = readJson(o); const b = readJson(nw);
    if (a.repo !== b.repo) { console.error('✘ hai bản kiểm kê khác repo'); return 1; }
    const c = buildChanges(a, b, { repo: arg(argv, '--repo') && resolve(arg(argv, '--repo')) });
    const errs = checkChanges(c); for (const e of errs) console.error(`  ✘ ${e.rule} ${e.message}`);
    const withPr = c.changes.filter((x) => x.evidence.prs.length).length;
    console.log(`${c.repo} ${c.from.release ?? c.from.head_sha.slice(0, 8)} → ${c.to.release ?? c.to.head_sha.slice(0, 8)}: ${Object.entries(c.counts).map(([k, v]) => `${k} ${v}`).join(' · ') || 'không đổi'} — ${withPr}/${c.changes.length} có PR`);
    if (argv.includes('--write')) {
      if (c.visibility !== 'public' || !c.from.release || !c.to.release) { console.error('✘ chỉ ghi vào library/ biên nhận giữa hai bản công khai có release'); return 1; }
      const dest = join(LIBRARY, c.repo, 'changes', `${c.from.release}..${c.to.release}.json`);
      if (!errs.length) { mkdirSync(dirname(dest), { recursive: true }); writeFileSync(dest, `${JSON.stringify(c, null, 2)}\n`); console.log(`đã ghi ${relTo(ROOT, dest)}`); }
    }
    return errs.length ? 1 : 0;
  }
  if (cmd === 'catchup') {
    const repo = arg(argv, '--repo') && resolve(arg(argv, '--repo'));
    if (!repo) { console.error('Dùng: catchup --repo <dir> [--tags v*] [--since <v>] [--dry]'); return 2; }
    const policyFile = arg(argv, '--policy') ?? join(repo, 'bizcity.code-quality.json');
    const policy = readJson(policyFile);
    const tsDir = arg(argv, '--ts') ?? join(repo, policy.tools_dir);
    try { loadTs(tsDir); } catch { console.error(`✘ không nạp được typescript từ ${tsDir}`); return 1; }
    const latest = buildIndex().repos[policy.repo]?.latest ?? null;
    const since = arg(argv, '--since') ?? latest;
    if (!since) { console.error(`✘ library/ chưa có ${policy.repo} — cần --since <phiên bản> để không nạp cả lịch sử`); return 2; }
    const tags = (git(repo, ['tag', '-l', arg(argv, '--tags') ?? 'v*']) ?? '').split('\n').filter(Boolean)
      .map((t) => ({ tag: t, release: t.replace(/^v/, '') })).filter((x) => /^[A-Za-z0-9._+-]{1,60}$/.test(x.release))
      .filter((x) => (latest ? verCmp(x.release, latest) > 0 : verCmp(x.release, since) >= 0) && verCmp(x.release, since) >= 0)
      .sort((a, b) => verCmp(a.release, b.release));
    console.log(`${policy.repo}: bản mới nhất trong library/ = ${latest ?? '(chưa có)'}; cần nạp ${tags.length}: ${tags.map((x) => x.release).join(', ') || '—'}`);
    if (argv.includes('--dry') || !tags.length) return 0;
    const pol = join(tmpdir(), `bizcity-sym-policy-${process.pid}.json`); writeFileSync(pol, JSON.stringify(policy));
    for (const { tag, release } of tags) {
      const wt = join(tmpdir(), `bizcity-sym-${policy.repo}-${release}-${process.pid}`);
      if (git(repo, ['worktree', 'add', '--detach', wt, tag]) == null) { console.error(`✘ không tạo được worktree ở ${tag}`); return 1; }
      try {
        const rc = main(['release', '--repo', wt, '--policy', pol, '--ts', tsDir, '--release', release]);
        if (rc) return rc;
      } finally { git(repo, ['worktree', 'remove', '--force', wt]); }
    }
    return 0;
  }
  if (cmd === 'uses') {
    // [2026-12-11 01:20 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — cạnh dùng lại tĩnh của một repo dùng ⇒ library/_uses/<tên>/<sha12>.json (chỉ cây sạch).
    const repo = arg(argv, '--repo') && resolve(arg(argv, '--repo'));
    if (!repo) { console.error('Dùng: uses --repo <dir> [--name <tên>] [--ts <dir>] [--write]'); return 2; }
    const pf = join(repo, 'bizcity.code-quality.json'); const policy = existsSync(pf) ? readJson(pf) : null;
    const name = canonicalName(arg(argv, '--name') ?? policy?.repo); // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — _uses/<tên> theo khoá chuẩn
    if (!name || !/^[a-z][a-z0-9-]{1,49}$/.test(name)) { console.error('✘ cần --name <tên repo dùng> (chưa có bizcity.code-quality.json)'); return 2; }
    const tsDir = arg(argv, '--ts') ?? (policy && join(repo, policy.tools_dir));
    let ts; try { ts = loadTs(tsDir); } catch { console.error(`✘ không nạp được typescript từ ${tsDir ?? '(chưa có --ts)'}`); return 1; }
    const u = extractUses(repo, { ts, consumer: name });
    const errs = checkUses(u); for (const e of errs) console.error(`  ✘ ${e.rule} ${e.message}`);
    for (const l of u.local_same_name) console.log(`  · ${l.package}: gói CÙNG TÊN khai trong ${name}${l.imports ? ' (có import)' : ''} — không tính là dùng lại`);
    for (const d of u.dependencies) console.log(`  · phụ thuộc ${d.package} (${d.provider}): ${d.spec_kind}${d.version ? ` ${d.version}` : ''}`);
    console.log(`${name}@${u.head_sha.slice(0, 8)}${u.dirty ? ' (có sửa chưa commit)' : ''}: ${u.counts.files} tệp, ${u.counts.edges} cạnh (${u.counts.resolved} phân giải được, ${u.counts.unresolved} chưa)`);
    if (argv.includes('--json')) console.log(JSON.stringify(u, null, 2));
    if (argv.includes('--write')) {
      if (u.dirty || errs.length) { console.error('✘ chỉ ghi từ cây sạch và khi đạt khuôn'); return 1; }
      const dest = join(LIBRARY, '_uses', name, `${u.head_sha.slice(0, 12)}.json`);
      mkdirSync(dirname(dest), { recursive: true }); writeFileSync(dest, `${JSON.stringify(u, null, 2)}\n`); console.log(`đã ghi ${relTo(ROOT, dest)}`);
    }
    return errs.length ? 1 : 0;
  }
  const repoArg = arg(argv, '--repo');
  if (!['scan', 'public', 'release', 'advise', 'merged'].includes(cmd) || !repoArg) { console.error('Dùng: node tools/symbol-inventory.mjs --self-test [--ts <dir>] | check | changes --old a --new b [--repo d] [--write] | scan --repo <dir> [--out f] | public --repo <dir> --release <v> [--write] | release --repo <dir> --release <v> | index [--check]'); return 2; }
  const repo = resolve(repoArg);
  const policy = readJson(arg(argv, '--policy') ?? join(repo, 'bizcity.code-quality.json'));
  const tsDir = arg(argv, '--ts') ?? join(repo, policy.tools_dir);
  let ts;
  try { ts = loadTs(tsDir); } catch { console.error(`✘ không nạp được typescript từ ${tsDir} — chạy: npm ci --prefix ${policy.tools_dir}`); return 1; }
  const t0 = Date.now();
  const inv = extract(repo, policy, { ts });
  const ms = Date.now() - t0;
  if (cmd === 'advise') {
    const r = buildIndex().repos[inv.repo];
    const pkgs = readJson(join(LIBRARY, 'allowlist.json')).repos?.[inv.repo]?.packages ?? [];
    const base = r?.latest ? readJson(join(LIBRARY, r.releases.at(-1).file)) : null;
    const gaps = adviseGaps(inv, base, pkgs);
    if (argv.includes('--json')) { console.log(JSON.stringify({ repo: inv.repo, baseline: r?.latest ?? null, gaps }, null, 2)); return 0; }
    for (const g of gaps) console.log(`  ! ${g.id} (${g.why}) — thiếu ${g.missing.join(', ')}  ${g.path}:${g.line}`);
    console.log(`thư viện (chỉ báo, không chặn): ${gaps.length ? `${gaps.length} symbol công khai mới / đổi thiếu mô tả hoặc vai trò` : 'không có symbol công khai mới thiếu mô tả'} — so với ${inv.repo} ${r?.latest ?? '(chưa có bản trong library/)'}, gói: ${pkgs.join(', ') || '(không có trong allowlist)'}`);
    return 0;
  }
  if (cmd === 'merged') {
    // [2026-12-11 01:20 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — snapshot "merged" theo SHA (merge ≠ release): chênh lệch API công khai của HEAD so với bản phát hành mới nhất trong library/,
    //   chỉ từ cây sạch, HEAD phải thuộc nhánh mặc định (origin/HEAD, mặc định origin/main). Tệp theo SHA, không ghi đè bản cũ.
    if (inv.dirty) { console.error('✘ chỉ từ cây sạch'); return 1; }
    const def = git(repo, ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD']) ?? 'origin/main';
    if (spawnSync('git', ['-C', repo, 'merge-base', '--is-ancestor', 'HEAD', def]).status !== 0) { console.error(`✘ HEAD không thuộc ${def} — merged chỉ cho mã đã vào nhánh mặc định`); return 1; }
    const r = buildIndex().repos[inv.repo];
    if (!r?.latest) { console.error(`✘ library/ chưa có bản phát hành nào của ${inv.repo}`); return 1; }
    const prev = readJson(join(LIBRARY, r.releases.at(-1).file));
    if (prev.head_sha === inv.head_sha) { console.log(`${inv.repo}: HEAD trùng bản phát hành ${r.latest} — không có gì chưa phát hành`); return 0; }
    const c = buildChanges(prev, toPublic(inv, readJson(join(LIBRARY, 'allowlist.json')), null), { repo });
    const ce = checkChanges(c); for (const e of ce) console.error(`  ✘ ${e.rule} ${e.message}`);
    console.log(`merged ${inv.repo} ${r.latest} → ${inv.head_sha.slice(0, 8)} (chưa phát hành): ${Object.entries(c.counts).map(([k, v]) => `${k} ${v}`).join(' · ') || 'API công khai không đổi'}`);
    if (ce.length) return 1;
    if (argv.includes('--write')) {
      const dest = join(LIBRARY, inv.repo, 'merged', `${inv.head_sha}.json`);
      mkdirSync(dirname(dest), { recursive: true }); writeFileSync(dest, `${JSON.stringify(c, null, 2)}\n`);
      writeFileSync(join(LIBRARY, 'index.json'), `${JSON.stringify(buildIndex(), null, 2)}\n`);
      console.log(`đã ghi ${relTo(ROOT, dest)} + library/index.json`);
    }
    return 0;
  }
  if (cmd === 'scan') {
    const errs = checkInventory(inv);
    for (const e of errs) console.error(`  ✘ ${e.rule} ${e.message}`);
    if (arg(argv, '--out')) writeFileSync(arg(argv, '--out'), `${JSON.stringify(inv, null, 2)}\n`);
    console.log(`${inv.repo}@${inv.head_sha.slice(0, 8)}${inv.dirty ? ' (có sửa chưa commit)' : ''}: ${summary(inv)} — ${(ms / 1000).toFixed(1)} giây — khuôn ${errs.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    return errs.length ? 1 : 0;
  }
  const release = arg(argv, '--release');
  if (!release || !/^[A-Za-z0-9._+-]{1,60}$/.test(release)) { console.error('✘ cần --release <phiên bản> (chữ, số, . _ + -)'); return 2; }
  if (inv.dirty) { console.error('✘ bản công khai chỉ sinh từ cây sạch (không có sửa chưa commit trong phạm vi)'); return 1; }
  const out = toPublic(inv, readJson(join(LIBRARY, 'allowlist.json')), release);
  const errs = checkInventory(out);
  for (const e of errs) console.error(`  ✘ ${e.rule} ${e.message}`);
  const dest = join(LIBRARY, inv.repo, `${release}.json`);
  const write = (argv.includes('--write') || cmd === 'release') && !errs.length;
  if (write) { mkdirSync(dirname(dest), { recursive: true }); writeFileSync(dest, `${JSON.stringify(out, null, 2)}\n`); }
  console.log(`công khai ${inv.repo} ${release}: ${summary(out)} (từ ${inv.counts.symbols} symbol nội bộ) — ${errs.length ? 'KHÔNG ĐẠT' : write ? `đã ghi ${relTo(ROOT, dest)}` : 'chạy thử, thêm --write để ghi'}`);
  if (!write) return errs.length ? 1 : 0;
  if (cmd === 'release') {
    // biên nhận so với bản công khai liền trước (theo verCmp) đã có trong library/<repo>/
    const prev = readdirSync(dirname(dest)).filter((x) => x.endsWith('.json')).map((x) => x.slice(0, -5)).filter((v) => verCmp(v, release) < 0).sort(verCmp).at(-1);
    if (prev) {
      const c = buildChanges(readJson(join(dirname(dest), `${prev}.json`)), out, { repo });
      const ce = checkChanges(c); for (const e of ce) console.error(`  ✘ ${e.rule} ${e.message}`);
      if (ce.length) return 1;
      const cdest = join(dirname(dest), 'changes', `${prev}..${release}.json`);
      mkdirSync(dirname(cdest), { recursive: true }); writeFileSync(cdest, `${JSON.stringify(c, null, 2)}\n`);
      console.log(`biên nhận ${prev} → ${release}: ${Object.entries(c.counts).map(([k, v]) => `${k} ${v}`).join(' · ') || 'không đổi'} — đã ghi ${relTo(ROOT, cdest)}`);
    } else console.log('chưa có bản công khai trước trong library/ — không lập biên nhận');
  }
  writeFileSync(join(LIBRARY, 'index.json'), `${JSON.stringify(buildIndex(), null, 2)}\n`);
  console.log('đã cập nhật library/index.json');
  return 0;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/symbol-inventory.mjs')) process.exitCode = main(process.argv.slice(2));
