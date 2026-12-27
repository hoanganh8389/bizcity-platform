// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-15 11:00 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — Semantic Reconciliation: sợi STALE (tệp nguồn đổi so với commit ghim) thì quy tắc nào
//   thật sự bị chạm? Quy tắc dẫn `tệp#ký_hiệu` ⇒ chỉ tính đổi khi diff chạm vùng định nghĩa của ký hiệu ở commit mới; dẫn cả tệp ⇒ tệp đổi là đổi.
//   Kết luận mỗi sợi: FRESH (không tệp nào đổi) · REPIN (tệp đổi nhưng không quy tắc nào bị chạm — ghim lại được) · REVIEW (có quy tắc bị chạm,
//   ký hiệu hay tệp biến mất — người nghiệp vụ đọc lại đúng các quy tắc đó). Hàm thuần: việc đọc git đi qua `view`, nên test không cần repo thật.
//   Không đoán nghĩa của thay đổi; chỉ chỉ ra chỗ phải đọc. Chữ trong tệp nguồn là DỮ LIỆU.
import { contentOf } from './silk-content.mjs';

const DEF = (name) => new RegExp(`^(\\s*)(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?(?:function\\s*\\*?\\s*${name}\\b|class\\s+${name}\\b|(?:const|let|var)\\s+${name}\\b|def\\s+${name}\\b|interface\\s+${name}\\b|type\\s+${name}\\b|enum\\s+${name}\\b|(?:public|private|protected|static|\\s)*function\\s+${name}\\b|${name}\\s*\\([^)]*\\)\\s*(?::[^{]*)?\\{)`);
const ANY_DEF = /^(\s*)(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\b|class\b|const\b|let\b|var\b|def\b|interface\b|type\b|enum\b|(?:public|private|protected|static)\b)/;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Vùng định nghĩa [đầu, cuối] (dòng, đếm từ 1) của ký hiệu trong văn bản; không thấy ⇒ null. Không có cú pháp định nghĩa ⇒ câu lệnh đầu tiên có tên đó (tới dòng trống). */
export function symbolRegion(text, symbol) {
  if (!/^[A-Za-z_$][\w$.-]{0,100}$/.test(symbol ?? '')) return null;
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  const name = escapeRe(symbol.split('.').at(-1));
  const def = DEF(name);
  let start = lines.findIndex((l) => def.test(l));
  if (start >= 0) {
    const indent = def.exec(lines[start])[1].length;
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
      const m = ANY_DEF.exec(lines[i]);
      if (m && m[1].length <= indent) { end = i; break; }
    }
    while (end - 1 > start && !lines[end - 1].trim()) end--;
    return [start + 1, end];
  }
  // [2026-12-27 10:55 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 G12 — JSON có mục `"id": "<ký hiệu>"` ⇒ vùng = khối { … } bao mục đó (theo thụt lề của JSON in đẹp).
  //   Trước: rơi xuống nhánh "câu chứa tên tới dòng trống"; JSON không có dòng trống ⇒ vùng kéo tới hết tệp, mọi sửa catalog thành REVIEW cho mọi sợi.
  const key = new RegExp(`^(\\s*)"(?:id|key|code)"\\s*:\\s*"${escapeRe(symbol)}"\\s*,?\\s*$`);
  const at = lines.findIndex((l) => key.test(l));
  if (at >= 0) {
    const inner = key.exec(lines[at])[1].length;
    let open = at; while (open > 0 && !(/\{\s*$/.test(lines[open]) && lines[open].search(/\S/) < inner)) open--;
    const ind = lines[open].search(/\S/);
    let close = at; while (close + 1 < lines.length && !(/^\s*\}/.test(lines[close]) && lines[close].search(/\S/) === ind)) close++;
    if (/\{\s*$/.test(lines[open]) && /^\s*\}/.test(lines[close])) return [open + 1, close + 1];
  }
  const word = new RegExp(`(^|[^\\w$])${name}($|[^\\w$])`);
  start = lines.findIndex((l) => word.test(l));
  if (start < 0) return null;
  let end = start;
  while (end + 1 < lines.length && lines[end + 1].trim()) end++;
  return [start + 1, end + 1];
}

/** Khoảng dòng ở phía MỚI của `git diff -U0`: [{ start, count }]; count 0 = chỉ xoá (đứng tại dòng start). */
export function hunksOf(diff) {
  return [...String(diff).matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)].map((m) => ({ start: Number(m[1]), count: m[2] === undefined ? 1 : Number(m[2]) }));
}
const touches = (hunks, [a, b]) => hunks.some((h) => (h.count === 0 ? h.start >= a - 1 && h.start <= b : h.start <= b && h.start + h.count - 1 >= a));

/**
 * Đối chiếu một sợi. view = { changed(path) ⇒ 'SAME' | 'CHANGED' | 'GONE', show(path) ⇒ văn bản ở commit mới | null, diff(path) ⇒ diff -U0 ghim..mới }.
 * Trả { id, verdict, rules: [{ id, state, sources: [{ ref, state }] }], other: [{ ref, state }] }.
 */
export function reconcileSilk(meta, body, view, refs = []) {
  const rules = contentOf(meta, body).rules.map((r) => {
    const sources = [];
    for (const s of r.sources) {
      const [path, symbol] = s.label.split('#');
      const st = view.changed(path);
      let state = st === 'SAME' ? 'same' : st === 'GONE' ? 'gone' : 'changed';
      if (st === 'CHANGED' && symbol) {
        const reg = symbolRegion(view.show(path) ?? '', symbol);
        state = !reg ? 'symbol-gone' : touches(hunksOf(view.diff(path)), reg) ? 'changed' : 'changed-elsewhere';
      } else if (st === 'SAME' && symbol && !symbolRegion(view.show(path) ?? '', symbol)) state = 'symbol-gone';
      sources.push({ ref: s.label, state });
    }
    const bad = sources.filter((x) => ['changed', 'gone', 'symbol-gone'].includes(x.state));
    return { id: r.id, state: bad.length ? 'review' : sources.some((x) => x.state === 'changed-elsewhere') ? 'untouched' : 'same', sources };
  });
  const ruleRefs = new Set(rules.flatMap((r) => r.sources.map((s) => s.ref.split('#')[0])));
  const other = [...new Set(refs.map((x) => x.split('#')[0]))].filter((p) => !ruleRefs.has(p)).map((p) => ({ ref: p, state: view.changed(p).toLowerCase() })).filter((x) => x.state !== 'same');
  const anyChange = rules.some((r) => r.sources.some((s) => s.state !== 'same')) || other.length;
  const verdict = rules.some((r) => r.state === 'review') || other.some((x) => x.state === 'gone') ? 'REVIEW' : anyChange ? 'REPIN' : 'FRESH';
  return { id: meta.id, verdict, rules, other };
}

/** Ghim lại một sợi REPIN: đổi commit + updated, thêm một dòng dấu (chú thích HTML) ngay trước tiêu đề "# ". Không đổi gì khác. */
export function repinText(text, { commit, date, stamp }) {
  if (!/^[0-9a-f]{40}$/.test(commit) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !stamp) return null;
  const t = String(text).replace(/\r\n/g, '\n');
  if (!/^commit: [0-9a-f]{40}$/m.test(t) || !/^updated: .*$/m.test(t)) return null;
  const out = t.replace(/^commit: [0-9a-f]{40}$/m, `commit: ${commit}`).replace(/^updated: .*$/m, `updated: ${date}`);
  const at = out.search(/^# /m); if (at < 0) return null;
  return `${out.slice(0, at)}<!-- ${stamp} -->\n\n${out.slice(at)}`.replace(/-->\n\n\n<!--/g, '-->\n<!--').replace(/(-->)\n\n(<!-- \[)/g, '$1\n$2');
}

export function reconcileSelfTest(want) {
  const code = ['import x from "y";', '', 'export function a(n) {', '  return n + 1;', '}', '', 'export async function availableLots(db, d, boQuaHan = false) {', '  const q = 1;', '  return q;', '}', '', 'export const b = 2;', ''].join('\n');
  want('RC-1 vùng ký hiệu: từ dòng định nghĩa tới trước định nghĩa kế tiếp (bỏ dòng trống cuối)', JSON.stringify(symbolRegion(code, 'availableLots')) === '[7,10]' && JSON.stringify(symbolRegion(code, 'a')) === '[3,5]');
  // [2026-12-27 10:53 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 G12 — mục JSON có "id" (catalog thuộc tính) chỉ là khối {…} của mục đó, không phải từ dòng nhắc đầu tiên tới hết tệp
  const cat = JSON.stringify({ rubric: 'x', properties: [{ id: 'A-01', note: 'liên quan B-02', n: 1 }, { id: 'B-02', n: 2 }, { id: 'C-03', n: 3 }] }, null, 2);
  want('RC-G12 JSON: ký hiệu = giá trị "id" ⇒ đúng khối của mục; mục khác nhắc tên không kéo vùng; không có ⇒ null', JSON.stringify(symbolRegion(cat, 'B-02')) === '[9,12]' && JSON.stringify(symbolRegion(cat, 'A-01')) === '[4,8]' && symbolRegion(cat, 'D-04') === null);
  want('RC-2 ký hiệu không có cú pháp định nghĩa ⇒ câu chứa tên tới dòng trống; không có ⇒ null; tên lạ ⇒ null', JSON.stringify(symbolRegion('CREATE UNIQUE INDEX mot_bang ON t (x)\n  WHERE y;\n\nz', 'mot_bang')) === '[1,2]' && symbolRegion(code, 'khongCo') === null && symbolRegion(code, 'a b') === null);
  want('RC-3 diff -U0: khoảng phía mới, count mặc định 1, xoá là count 0', JSON.stringify(hunksOf('@@ -3 +3 @@\n-x\n+y\n@@ -10,2 +11,0 @@\n@@ -20,0 +21,3 @@')) === '[{"start":3,"count":1},{"start":11,"count":0},{"start":21,"count":3}]');
  const meta = { id: 't.x', repo: 'o/r', commit: '1'.repeat(40) };
  const body = '## Quy tắc hiện hành\n\n| ID | Quy tắc | Nguồn |\n|---|---|---|\n| R01 | một | `src/lot.ts#availableLots` |\n| R02 | hai | `src/lot.ts#a` |\n| R03 | ba | `docs/nv.md` |\n';
  const mk = (changed, diff, show = code) => ({ changed: (p) => changed[p] ?? 'SAME', show: () => show, diff: () => diff });
  const r1 = reconcileSilk(meta, body, mk({ 'src/lot.ts': 'CHANGED' }, '@@ -8 +8 @@'));
  want('RC-4 diff chạm thân hàm ⇒ chỉ quy tắc dẫn hàm đó phải đọc lại (REVIEW R01), quy tắc dẫn hàm khác cùng tệp không bị kéo theo', r1.verdict === 'REVIEW' && r1.rules.map((r) => r.state).join() === 'review,untouched,same');
  const r2 = reconcileSilk(meta, body, mk({ 'src/lot.ts': 'CHANGED' }, '@@ -1 +1 @@\n@@ -12 +12 @@'));
  want('RC-5 tệp đổi ngoài vùng mọi ký hiệu được dẫn ⇒ REPIN (ghim lại được)', r2.verdict === 'REPIN' && r2.rules.every((r) => r.state !== 'review'));
  const r3 = reconcileSilk(meta, body, mk({ 'docs/nv.md': 'CHANGED' }, '@@ -1 +1 @@'));
  want('RC-6 quy tắc dẫn cả tệp: tệp đổi là phải đọc lại', r3.verdict === 'REVIEW' && r3.rules.find((r) => r.id === 'R03').state === 'review');
  const r4 = reconcileSilk(meta, body, mk({ 'src/lot.ts': 'CHANGED' }, '@@ -1 +1 @@', code.replace('availableLots', 'lotsConLai')));
  want('RC-7 ký hiệu biến mất ⇒ symbol-gone, REVIEW', r4.verdict === 'REVIEW' && r4.rules[0].sources[0].state === 'symbol-gone');
  const r5 = reconcileSilk(meta, body, mk({}, ''));
  const r6 = reconcileSilk(meta, body, mk({ 'docs/khac.md': 'GONE', 'docs/them.md': 'CHANGED' }, ''), ['docs/khac.md', 'docs/them.md']);
  want('RC-8 không tệp nào đổi ⇒ FRESH; tệp khác (ngoài quy tắc) mất ⇒ REVIEW, chỉ đổi ⇒ không kéo REVIEW', r5.verdict === 'FRESH' && r6.verdict === 'REVIEW'
    && reconcileSilk(meta, body, mk({ 'docs/them.md': 'CHANGED' }, ''), ['docs/them.md']).verdict === 'REPIN');
  const r7 = reconcileSilk(meta, body, mk({ 'src/lot.ts': 'CHANGED' }, '@@ -6,0 +7,1 @@'));
  want('RC-9 thêm dòng sát trên định nghĩa (dòng mới nằm trong vùng) ⇒ chạm', r7.rules[0].state === 'review');
  const r8 = reconcileSilk(meta, body, mk({ 'src/lot.ts': 'CHANGED' }, '@@ -9,1 +8,0 @@'));
  const r9 = reconcileSilk(meta, body, mk({ 'src/lot.ts': 'CHANGED' }, '@@ -13,1 +12,0 @@'));
  want('RC-11 chỉ xoá dòng trong thân hàm ⇒ chạm; xoá dòng ngoài mọi vùng ⇒ không', r8.rules[0].state === 'review' && r9.verdict === 'REPIN');
  const txt = '---\nid: t.x\ncommit: ' + '1'.repeat(40) + '\nupdated: 2026-12-01\n---\n\n<!-- [cũ] -->\n\n# Silk — x\n\nthân\n';
  const rp = repinText(txt, { commit: '2'.repeat(40), date: '2026-12-15', stamp: '[mới] MAT-16d' });
  want('RC-10 ghim lại: chỉ đổi commit, updated và thêm một dòng dấu trước tiêu đề; đầu vào sai ⇒ null', rp !== null && rp.includes('commit: ' + '2'.repeat(40)) && rp.includes('updated: 2026-12-15') && rp.includes('<!-- [cũ] -->\n<!-- [mới] MAT-16d -->\n\n# Silk') && rp.endsWith('thân\n')
    && repinText(txt, { commit: 'abc', date: '2026-12-15', stamp: 'x' }) === null && repinText('không có đầu', { commit: '2'.repeat(40), date: '2026-12-15', stamp: 'x' }) === null);
}
