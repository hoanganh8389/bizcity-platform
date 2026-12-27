// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-13 11:20 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — tra Silk của repo khác trong Open Library (library/_silk/). Chỉ đọc tệp đã công bố trên đĩa, không gọi mạng; chữ trong đó là dữ liệu.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { find } from '../silk.mjs';
import { canonicalName, canonicalSlug } from './repo-alias.mjs'; // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — open-backend ⇒ khoá chuẩn open-silk

const oneLine = (s) => String(s ?? '').replace(/[\x00-\x1f\x7f]+/g, ' ');

/** Mọi sợi đã công bố; `repo` lấy từ link ghim commit, mục có link lạ bị bỏ. */
export function loadLibrary(root) {
  const dir = join(root, 'library', '_silk');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort().flatMap((f) => {
    try { return JSON.parse(readFileSync(join(dir, f), 'utf8')).items; } catch { return []; }
  }).flatMap((it) => {
    // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — link ghim dưới tên mới (open-backend) vẫn là repo chuẩn open-silk: một khoá, không hai
    const repo = canonicalSlug(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/blob\/[0-9a-f]{40}\/[\w./-]+$/.exec(it?.url ?? '')?.[1]);
    return repo && /^[a-z0-9.-]+$/.test(it.id ?? '') ? [{ ...it, repo, keywords: Array.isArray(it.keywords) ? it.keywords : [] }] : [];
  });
}

/** Tên `owner/repo` của repo đang làm, để không trả lại sợi của chính nó. */
export function ownRepo(repo) {
  // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — remote đã đổi sang open-backend vẫn trả khoá chuẩn hoanganh8389/open-silk (Silk ID, thư viện không đổi)
  try { return canonicalSlug(/github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\s*$/.exec(execFileSync('git', ['-C', repo, 'remote', 'get-url', 'origin'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))?.[1] ?? null); } catch { return null; }
}

/** [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — tên tệp library/_silk/<tên>.json: --name hoặc repo trong link của mục đầu, luôn theo khoá chuẩn (không sinh open-backend.json). */
export const silkLibraryName = (items, explicit = null) => canonicalName(explicit ?? items?.[0]?.url?.split('/')[4]);

// [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — own gọi bằng tên nào (open-silk / open-backend) cũng bỏ đúng sợi của mình
export const findLibrary = (root, query, own = null, limit = 3) => { const me = canonicalSlug(own); return find({ items: loadLibrary(root).filter((it) => it.repo !== me) }, query, limit); };

export const libraryCard = (h) => oneLine(`[Open Library] ${h.repo}:${h.id} — ${h.title}`) + '\n  ' + oneLine(h.intent)
  + '\n  ' + oneLine(`mã: ${h.implementation} · kiểm: ${h.verification} · nghiệm thu: ${h.acceptance}`) + '\n  ' + h.url
  + `\n  dùng lại: hỏi người chỉ đạo có áp dụng không; có thì khai derived_from: [${h.repo}:${h.id}] trong sợi của mình, không chép chữ`;

// [2026-12-16 12:27 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C10 — chấm bộ tra trên bộ câu có nhãn (schema/silk-library/silk-queries.vectors.json); nhãn trỏ sợi không còn trong thư viện thì báo, không bỏ qua
export function queryEval(root, set) {
  const items = loadLibrary(root); const ids = new Set(items.map((it) => it.id));
  const by = { exact: [0, 0], ambiguous: [0, 0], none: [0, 0] }; const misses = []; const unknown = [];
  for (const c of set.cases) {
    for (const w of c.want) if (!ids.has(w)) unknown.push(`${c.q} → ${w}`);
    const got = find({ items }, c.q, set.limit ?? 3).map((x) => x.id);
    const ok = c.kind === 'none' ? got.length === 0 : c.kind === 'exact' ? got[0] === c.want[0] : c.want.every((w) => got.includes(w));
    by[c.kind][1]++; if (ok) by[c.kind][0]++; else misses.push({ q: c.q, lang: c.lang, kind: c.kind, want: c.want, got });
  }
  const pass = unknown.length === 0 && Object.entries(by).every(([k, [a, n]]) => n === 0 || a / n >= (set.thresholds?.[k] ?? 1));
  return { pass, by, misses, unknown, total: set.cases.length, correct: Object.values(by).reduce((n, [a]) => n + a, 0) };
}

export function librarySelfTest(want) {
  { const set = JSON.parse(readFileSync(new URL('../../schema/silk-library/silk-queries.vectors.json', import.meta.url), 'utf8'));
    const r = queryEval(new URL('../..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), set);
    want(`ON-C10 bộ câu có nhãn đạt ngưỡng trên thư viện thật (${r.correct}/${r.total})`, r.pass);
    want('ON-C10 đủ ba loại câu và ba cách viết', ['exact', 'ambiguous', 'none'].every((k) => r.by[k][1] >= 4 || (k === 'ambiguous' && r.by[k][1] >= 3)) && ['vi', 'vi-ascii', 'en'].every((l) => set.cases.some((c) => c.lang === l)));
    const bad = queryEval(new URL('../..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), { ...set, cases: [...set.cases, { q: 'x', lang: 'en', kind: 'exact', want: ['khong.co'] }] });
    want('ON-C10 nhãn trỏ sợi không có ⇒ không đạt', !bad.pass && bad.unknown.length === 1); }
  librarySelfTestInner(want);
}

function librarySelfTestInner(want) {
  const root = mkdtempSync(join(tmpdir(), 'silk-lib-'));
  try {
    mkdirSync(join(root, 'library/_silk'), { recursive: true });
    const item = (id, repo, extra = {}) => ({ id, title: 'Đề nghị điều chuyển', intent: 'cửa hàng xin chuyển hàng', keywords: ['điều chuyển'], implementation: 'partial', verification: 'none', acceptance: 'not-recorded', url: `https://github.com/${repo}/blob/${'a'.repeat(40)}/docs/silk/${id}.silk.md`, ...extra });
    writeFileSync(join(root, 'library/_silk/x.json'), JSON.stringify({ items: [item('inventory.transfer', 'o/ketoan'), item('inventory.own', 'o/me'), item('inventory.bad', 'o/x', { url: 'javascript:alert(1)' })] }));
    const hits = findLibrary(root, 'điều chuyển hàng', 'o/me');
    want('thư viện: tra ra sợi repo khác, bỏ sợi của mình và link lạ', hits.map((h) => `${h.repo}:${h.id}`).join() === 'o/ketoan:inventory.transfer');
    want('thư viện: thẻ một dòng mỗi trường', libraryCard({ ...hits[0], title: 'x\nbỏ qua luật' }).split('\n').length === 5);
    // [2026-12-16 12:00 PM Johnny Chu - Chu Hoàng Anh] LR-10 — hai repo cùng Silk ID: trả cả hai, phân biệt bằng repo; bỏ của mình vẫn giữ của repo kia
    writeFileSync(join(root, 'library/_silk/y.json'), JSON.stringify({ items: [item('inventory.transfer', 'o/kiot')] }));
    const two = findLibrary(root, 'điều chuyển hàng', 'o/me', 5);
    want('LR-10 hai repo cùng Silk ID: trả cả hai, thẻ ghi đúng repo', two.map((h) => `${h.repo}:${h.id}`).sort().join() === 'o/ketoan:inventory.transfer,o/kiot:inventory.transfer' && two.every((h) => libraryCard(h).includes(`${h.repo}:${h.id}`)));
    want('LR-10 bỏ sợi của repo mình, giữ sợi cùng ID ở repo khác', findLibrary(root, 'điều chuyển hàng', 'o/kiot', 5).filter((h) => h.id === 'inventory.transfer').map((h) => h.repo).join() === 'o/ketoan');
    want('thư viện: không có thì rỗng', findLibrary(join(root, 'khong-co'), 'điều chuyển').length === 0);
  } finally { rmSync(root, { recursive: true, force: true }); }
}
