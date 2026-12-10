// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-10 05:43 PM Johnny Chu - Chu Hoàng Anh] STD-DLV-1.1 — sửa giờ dấu dưới (không sửa dấu cũ): ghi 09:00 PM, giờ thật 05:17 PM (commit 4e903a4)
// [2026-12-10 09:00 PM Johnny Chu - Chu Hoàng Anh] STD-DLV-1.1 — bảng việc chế độ B (R-STD-DLV-6c…6e): đọc checklist + CLAIMS.md, xếp cột, sinh tất định.
//   Chuyển từ open-ketoan tests/conformance/checks/flow/board.lib.mjs + parseClaims của flow.lib.mjs (open-ketoan PHASE-046 S046-9h-1, Q046-18 = a).
//   Mọi chữ nghiệp vụ (khoá phân hệ, mặt, từ khoá) và mọi chữ hiện ra đến từ cấu hình của repo (docs/phases/bang-viec.config.json) — R-PLAT-1.
/**
 * Hàm thuần (không đọc đĩa, không gọi git). `cfg` = cấu hình đã nạp bằng `loadConfig(json)`.
 */

/** Cấu hình mặc định: luật R-FLOW của bản mẫu (§3a.2). Repo ghi đè từng khoá. */
const DEFAULTS = {
  claims: {
    file: 'docs/phases/CLAIMS.md',
    section: 'Đang có',
    header: ['Đợt', 'Việc', 'Phạm vi', 'Người nhận', 'Nhánh', 'Trạng thái', 'Từ ngày'],
    legacyHeader: ['Đợt', 'Phạm vi', 'Người nhận', 'Nhánh', 'Trạng thái', 'Từ ngày'],
    states: ['đang làm', 'chờ merge'],
    merging: 'chờ merge',
  },
  status: { '☐': 'todo', '🟡': 'partial', '✅': 'done', '⛔': 'blocked', '⏸': 'paused' },
  columns: [
    { key: 'doing', label: 'Đang làm' },
    { key: 'merging', label: 'Chờ merge' },
    { key: 'blocked', label: 'Bị chặn' },
    { key: 'todo', label: 'Chưa ai nhận' },
    { key: 'partial', label: 'Chờ đủ tín hiệu' },
    { key: 'paused', label: 'Hoãn' },
    { key: 'done', label: 'Xong' },
  ],
  out: { md: 'docs/phases/BANG-VIEC.md', json: 'docs/phases/bang-viec.json' },
  modules: { keys: [], line: '^>\\s*\\*\\*Phân hệ:\\*\\*\\s*(.+?)\\s*$' },
  facets: { lowercase: true, rules: [], default: null },
};

/** Nạp cấu hình JSON của repo: biên dịch regex, ghép mặc định. Thiếu khoá bắt buộc ⇒ ném lỗi có tên khoá. */
export function loadConfig(json) {
  const c = json ?? {};
  for (const k of ['checklist', 'readme', 'taskId', 'text']) if (c[k] == null) throw new Error(`bang-viec.config.json thiếu khoá "${k}"`);
  const facets = { ...DEFAULTS.facets, ...(c.facets ?? {}) };
  return {
    checklist: new RegExp(c.checklist),
    readme: new RegExp(c.readme),
    taskId: new RegExp(c.taskId),
    claims: { ...DEFAULTS.claims, ...(c.claims ?? {}) },
    status: c.status ?? DEFAULTS.status,
    columns: c.columns ?? DEFAULTS.columns,
    out: { ...DEFAULTS.out, ...(c.out ?? {}) },
    modules: { keys: c.modules?.keys ?? DEFAULTS.modules.keys, line: new RegExp(c.modules?.line ?? DEFAULTS.modules.line, 'm') },
    facets: { lowercase: facets.lowercase !== false, default: facets.default ?? null, rules: (facets.rules ?? []).map((r) => ({ facet: r.facet, re: new RegExp(r.pattern) })) },
    text: c.text,
  };
}

// ── Checklist ────────────────────────────────────────────────────────────────

/** Tách ô bảng Markdown; `\|` là dấu | trong nội dung, không tách. */
export function cells(line) {
  const s = line.trim().replace(/^\|/, '').replace(/\|\s*$/, '');
  const out = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') { cur += '|'; i++; continue; }
    if (s[i] === '|') { out.push(cur.trim()); cur = ''; continue; }
    cur += s[i];
  }
  out.push(cur.trim());
  return out;
}

const isSep = (l) => /^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/.test(l);

/** Chữ thường để hiện: bỏ chú thích HTML, đậm / nghiêng, dấu `, link Markdown; cắt ngắn. */
export function plain(s, max = 160) {
  const t = String(s)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

/** Dòng `> **Phân hệ:** a · b` → khoá (giữ thứ tự, bỏ trùng, chỉ nhận khoá khai trong cấu hình). */
export function parsePhaseModules(md, cfg) {
  const m = cfg.modules.line.exec(String(md ?? ''));
  if (!m) return [];
  return [...new Set(m[1].split(/[·,;]/).map((x) => x.replace(/<!--.*?-->/g, '').replace(/[`*]/g, '').trim()).filter((x) => cfg.modules.keys.includes(x)))];
}

/** Ghi đè phân hệ ở cuối ô Việc: `… {a, b}` → { modules, title }. Ngoặc không chứa khoá hợp lệ ⇒ không phải ghi đè. */
export function splitRowModules(title, cfg) {
  const m = /\s*\{([a-z-]+(?:\s*,\s*[a-z-]+)*)\}\s*$/.exec(title);
  if (!m) return { modules: null, title };
  const keys = [...new Set(m[1].split(',').map((x) => x.trim()).filter((x) => cfg.modules.keys.includes(x)))];
  if (!keys.length) return { modules: null, title };
  return { modules: keys, title: title.slice(0, m.index).trim() };
}

/** Mặt của việc theo luật cấu hình (xét theo thứ tự); không khớp ⇒ mặt mặc định (có thể null). */
export function facetOf(title, cfg) {
  const t = cfg.facets.lowercase ? String(title ?? '').toLowerCase() : String(title ?? '');
  for (const r of cfg.facets.rules) if (r.re.test(t)) return r.facet;
  return cfg.facets.default;
}

/** Đọc các dòng việc của một checklist. Cột lấy theo tên tiêu đề. Trả { items, problems }. */
export function parseChecklist(md, file, cfg) {
  const L = String(md ?? '').split(/\r?\n/);
  const symbols = Object.keys(cfg.status);
  const symbolOf = (s) => symbols.find((k) => s.startsWith(k)) ?? null;
  const items = [];
  const problems = [];
  const seen = new Map();
  let head = null;
  for (let i = 0; i < L.length; i++) {
    const t = L[i];
    // Dòng chỉ có chú thích HTML (dấu thay đổi) chen giữa bảng: bỏ qua, vẫn thuộc bảng đang đọc.
    if (/^\s*<!--.*-->\s*$/.test(t)) continue;
    if (!t.trim().startsWith('|')) { head = null; continue; }
    if (isSep(t)) continue;
    if (L[i + 1] && isSep(L[i + 1])) { head = cells(t); continue; }
    const c = cells(t);
    if (!cfg.taskId.test(c[0])) continue;
    const id = c[0];
    const line = i + 1;
    if (!head) { problems.push({ file, line, message: `${id}: dòng việc không nằm trong bảng có tiêu đề`, key: `nohead:${id}` }); continue; }
    if (c.length !== head.length) {
      problems.push({ file, line, message: `${id}: dòng có ${c.length} ô, tiêu đề có ${head.length} — dấu | trong nội dung viết \\|`, key: `cot:${id}` });
      continue;
    }
    const statusCell = c[c.length - 1];
    const sym = symbolOf(statusCell);
    if (!sym) problems.push({ file, line, message: `${id}: ô trạng thái phải bắt đầu bằng ${symbols.join(' ')} (đang là "${plain(statusCell, 30)}")`, key: `ky-hieu:${id}` });
    if (seen.has(id)) problems.push({ file, line, message: `${id}: trùng mã với dòng ${seen.get(id)}`, key: `trung:${id}` });
    seen.set(id, line);
    const col = (name) => { const k = head.findIndex((h) => plain(h).toLowerCase() === name); return k >= 0 ? c[k] : ''; };
    const row = splitRowModules(plain(col('việc') || c[1]), cfg);
    items.push({ id, title: row.title, priority: plain(col('ưu tiên')) || null, status: sym ? cfg.status[sym] : 'unknown', statusText: plain(statusCell, 120), file, line, modules: row.modules, facet: facetOf(row.title, cfg) });
  }
  return { items, problems };
}

/** Đọc mọi checklist. `files`: [{ path, text }], có thể kèm README phase (dòng phân hệ mặc định của phase). */
export function parseAllChecklists(files, cfg) {
  const items = [];
  const problems = [];
  const byPhase = new Map();
  for (const f of files) { const m = cfg.readme.exec(f.path); if (m) byPhase.set(m[1], parsePhaseModules(f.text, cfg)); }
  for (const f of files) {
    const m = cfg.checklist.exec(f.path);
    if (!m) continue;
    const r = parseChecklist(f.text, f.path, cfg);
    const phaseModules = byPhase.get(m[1])?.length ? byPhase.get(m[1]) : parsePhaseModules(f.text, cfg);
    for (const it of r.items) items.push({ ...it, phase: m[1], modules: it.modules ?? phaseModules });
    problems.push(...r.problems);
  }
  return { items, problems };
}

// ── CLAIMS.md ────────────────────────────────────────────────────────────────

const cellsOf = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
const ticks = (s) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()).filter(Boolean);
const isRealDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
/** Phạm vi: bỏ phần từ dấu * trở đi; rỗng = cả kho (quá rộng). */
export function normPath(p) {
  let s = String(p).replace(/\\/g, '/').replace(/^\.\//, '');
  const star = s.indexOf('*');
  if (star >= 0) {
    const before = s.slice(0, star);
    s = before.endsWith('/') ? before : before.includes('/') ? before.slice(0, before.lastIndexOf('/')) : '';
  }
  return s.replace(/\/+$/, '');
}

/** Bảng dưới mục `## <section>` của CLAIMS.md. Trả { rows, problems }; row: { line, dot, viec[], phamvi[], nguoi, nhanh, trangthai, trang, tu }. */
export function parseClaims(md, cfg) {
  const { section, header: HEADER, legacyHeader: LEGACY_HEADER, states: STATUSES } = cfg.claims;
  const L = String(md ?? '').split(/\r?\n/);
  const problems = [];
  const rows = [];
  const start = L.findIndex((l) => new RegExp(`^##\\s+${section}\\s*$`).test(l));
  if (start < 0) return { rows, problems: [{ line: null, message: `CLAIMS.md thiếu mục "## ${section}"`, key: 'no-section' }] };
  let i = start + 1;
  while (i < L.length && !L[i].trim().startsWith('|')) { if (/^##\s/.test(L[i])) break; i++; }
  if (i >= L.length || !L[i].trim().startsWith('|')) return { rows, problems: [{ line: start + 1, message: `mục "${section}" không có bảng`, key: 'no-table' }] };
  const head = cellsOf(L[i]);
  const legacy = head.join('|') === LEGACY_HEADER.join('|');
  const width = legacy ? LEGACY_HEADER.length : HEADER.length;
  if (head.join('|') !== HEADER.join('|')) problems.push({ line: i + 1, message: `cột bảng phải là: ${HEADER.join(' | ')}${legacy ? ' (bảng đang theo khuôn cũ, thiếu cột Việc)' : ''}`, key: 'header' });
  i += 2;
  const isComment = (s) => /^<!--.*-->$/.test(s.trim());
  for (; i < L.length && (L[i].trim().startsWith('|') || isComment(L[i])); i++) {
    if (isComment(L[i])) continue;
    const c0 = cellsOf(L[i]);
    const line = i + 1;
    if (c0.length !== width) { problems.push({ line, message: `dòng phải có ${width} ô, đang có ${c0.length}`, key: `cols:${line}` }); continue; }
    const c = legacy ? [c0[0], '—', ...c0.slice(1)] : c0;
    const [dot, viecRaw, phamviRaw, nguoi, nhanhRaw, trang, tu] = c;
    const viec = viecRaw === '—' || viecRaw === '-' ? [] : viecRaw.split(',').map((s) => s.replace(/`/g, '').trim()).filter(Boolean);
    const phamvi = ticks(phamviRaw);
    const nhanh = ticks(nhanhRaw)[0] ?? '';
    const trangthai = STATUSES.find((s) => trang.startsWith(s)) ?? '';
    const tag = dot.slice(0, 40);
    if (!dot) problems.push({ line, message: 'ô "Đợt" trống', key: `dot:${line}` });
    if (!viecRaw) problems.push({ line, message: `"${tag}": ô "Việc" trống — ghi mã việc (cách nhau dấu phẩy) hoặc —`, key: `viec:${tag}` });
    for (const v of viec) if (!cfg.taskId.test(v)) problems.push({ line, message: `"${tag}": "${v}" không phải mã việc`, key: `viec-khuon:${tag}:${v}` });
    if (!phamvi.length) problems.push({ line, message: `"${tag}": "Phạm vi" phải có ít nhất một đường dẫn trong dấu \`…\``, key: `phamvi:${tag}` });
    for (const p of phamvi) if (!normPath(p)) problems.push({ line, message: `"${tag}": phạm vi "${p}" quá rộng (cả kho) — ghi thư mục hoặc tệp cụ thể`, key: `rong:${tag}:${p}` });
    if (!nguoi) problems.push({ line, message: `"${tag}": ô "Người nhận" trống`, key: `nguoi:${tag}` });
    if (!nhanh) problems.push({ line, message: `"${tag}": "Nhánh" phải có tên nhánh trong dấu \`…\``, key: `nhanh:${tag}` });
    if (!trangthai) problems.push({ line, message: `"${tag}": "Trạng thái" phải bắt đầu bằng ${STATUSES.map((s) => `"${s}"`).join(' hoặc ')}`, key: `trangthai:${tag}` });
    if (!isRealDate(tu)) problems.push({ line, message: `"${tag}": "Từ ngày" phải là YYYY-MM-DD hợp lệ (đang là "${tu}")`, key: `tu:${tag}` });
    rows.push({ line, dot, viec: viec.filter((v) => cfg.taskId.test(v)), phamvi, nguoi, nhanh, trangthai, trang, tu });
  }
  return { rows, problems };
}

/** Mã giữ chỗ có thật trong checklist, không hai dòng giữ cùng mã. */
export function viecProblems(rows, items) {
  const ids = new Set(items.map((i) => i.id));
  const holder = new Map();
  const out = [];
  for (const r of rows) {
    for (const id of r.viec) {
      if (!ids.has(id)) out.push({ line: r.line, message: `"${r.dot.slice(0, 40)}": mã việc ${id} không có trong checklist nào`, key: `viec-la:${id}` });
      if (holder.has(id)) out.push({ line: r.line, message: `mã việc ${id} đang được hai dòng giữ: "${holder.get(id).slice(0, 30)}" và "${r.dot.slice(0, 30)}"`, key: `viec-hai:${id}` });
      else holder.set(id, r.dot);
    }
  }
  return out;
}

// ── Dựng và vẽ ───────────────────────────────────────────────────────────────

const num = (s) => Number(String(s).replace(/\D+/g, ''));
const byId = (a, b) => num(a.phase) - num(b.phase) || num(a.id.split('-')[0]) - num(b.id.split('-')[0]) || num(a.id.split('-')[1]) - num(b.id.split('-')[1]) || a.id.localeCompare(b.id) || a.line - b.line;

/** Dựng bảng `bizcity_task_board@1` (chế độ B). Không ghi giờ sinh, không mã commit: cùng nguồn ⇒ cùng tệp. */
export function buildBoard(items, rows, cfg) {
  const claim = new Map();
  for (const r of rows) for (const id of r.viec) if (!claim.has(id)) claim.set(id, { who: r.nguoi, branch: r.nhanh, state: r.trangthai, since: r.tu, dot: plain(r.dot, 100) });
  const out = [...items].sort(byId).map((it) => {
    const c = claim.get(it.id) ?? null;
    const column = c ? (c.state === cfg.claims.merging ? 'merging' : 'doing') : it.status === 'unknown' ? 'todo' : it.status;
    return { id: it.id, phase: it.phase, title: it.title, priority: it.priority, status: it.status, column, claim: c, modules: it.modules ?? [], facet: it.facet ?? facetOf(it.title, cfg), file: it.file, line: it.line };
  });
  return {
    contract: 'bizcity_task_board@1',
    note: cfg.text.note,
    columns: cfg.columns.map((c) => ({ ...c, count: out.filter((i) => i.column === c.key).length })),
    items: out,
  };
}

export const renderJson = (board) => `${JSON.stringify(board, null, 2)}\n`;

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|');

/** Bảng Markdown: tổng theo cột, (nếu có phân hệ) bảng theo phân hệ, rồi từng cột; cột "done" chỉ đếm. */
export function renderMd(board, cfg) {
  const T = cfg.text;
  const base = cfg.out.md.includes('/') ? cfg.out.md.slice(0, cfg.out.md.lastIndexOf('/') + 1) : '';
  const L = [];
  L.push(T.title);
  for (const h of T.head ?? []) L.push(h);
  L.push('');
  if (T.intro) { L.push(T.intro); L.push(''); }
  L.push(`| ${T.colColumn} | ${T.colCount} |`);
  L.push('|---|---|');
  for (const c of board.columns) L.push(`| ${c.label} | ${c.count} |`);
  L.push(`| **${T.total}** | **${board.items.length}** |`);
  if (cfg.modules.keys.length && T.modules) {
    const M = T.modules;
    L.push('');
    L.push(M.heading);
    L.push('');
    L.push(M.tableHead);
    L.push(M.tableSep);
    for (const k of [...cfg.modules.keys, '']) {
      const its = board.items.filter((i) => (k ? i.modules.includes(k) : !i.modules.length));
      if (!its.length) continue;
      const n = (col) => its.filter((i) => i.column === col).length;
      L.push(`| ${k || M.none} | ${n('done')} | ${n('partial')} | ${n('doing') + n('merging')} | ${its.length - n('done') - n('partial') - n('doing') - n('merging')} | ${its.length} |`);
    }
  }
  for (const c of board.columns) {
    const its = board.items.filter((i) => i.column === c.key);
    L.push('');
    L.push(`## ${c.label} (${its.length})`);
    if (c.key === 'done') { L.push(''); L.push(T.doneOnly); continue; }
    if (!its.length) { L.push(''); L.push('—'); continue; }
    L.push('');
    L.push(T.itemHead);
    L.push(T.itemSep);
    for (const i of its) {
      const who = i.claim ? `${esc(i.claim.who)} · \`${i.claim.branch}\`` : '—';
      const link = `[${i.id}](${i.file.startsWith(base) ? i.file.slice(base.length) : i.file}#L${i.line})`;
      L.push(`| ${link} | ${i.phase} | ${i.modules.length ? i.modules.join(' · ') : '—'} | ${esc(plain(i.title, 110))} | ${esc(i.priority ?? '—')} | ${who} |`);
    }
  }
  return `${L.join('\n')}\n`;
}
