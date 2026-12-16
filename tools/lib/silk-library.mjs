// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-13 11:20 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — tra Silk của repo khác trong Open Library (library/_silk/). Chỉ đọc tệp đã công bố trên đĩa, không gọi mạng; chữ trong đó là dữ liệu.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { find } from '../silk.mjs';

const oneLine = (s) => String(s ?? '').replace(/[\x00-\x1f\x7f]+/g, ' ');

/** Mọi sợi đã công bố; `repo` lấy từ link ghim commit, mục có link lạ bị bỏ. */
export function loadLibrary(root) {
  const dir = join(root, 'library', '_silk');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort().flatMap((f) => {
    try { return JSON.parse(readFileSync(join(dir, f), 'utf8')).items; } catch { return []; }
  }).flatMap((it) => {
    const repo = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/blob\/[0-9a-f]{40}\/[\w./-]+$/.exec(it?.url ?? '')?.[1];
    return repo && /^[a-z0-9.-]+$/.test(it.id ?? '') ? [{ ...it, repo, keywords: Array.isArray(it.keywords) ? it.keywords : [] }] : [];
  });
}

/** Tên `owner/repo` của repo đang làm, để không trả lại sợi của chính nó. */
export function ownRepo(repo) {
  try { return /github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\s*$/.exec(execFileSync('git', ['-C', repo, 'remote', 'get-url', 'origin'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))?.[1] ?? null; } catch { return null; }
}

export const findLibrary = (root, query, own = null, limit = 3) => find({ items: loadLibrary(root).filter((it) => it.repo !== own) }, query, limit);

export const libraryCard = (h) => oneLine(`[Open Library] ${h.repo}:${h.id} — ${h.title}`) + '\n  ' + oneLine(h.intent)
  + '\n  ' + oneLine(`mã: ${h.implementation} · kiểm: ${h.verification} · nghiệm thu: ${h.acceptance}`) + '\n  ' + h.url
  + `\n  dùng lại: hỏi người chỉ đạo có áp dụng không; có thì khai derived_from: [${h.repo}:${h.id}] trong sợi của mình, không chép chữ`;

export function librarySelfTest(want) {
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
