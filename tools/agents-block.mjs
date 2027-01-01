#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-10 09:14 PM Johnny Chu - Chu Hoàng Anh] LCQ-03 — đồng bộ khối chỉ dẫn chung vào repo app (chủ chỉ đạo 2026-12-10: contributor ở mọi repo được cập nhật canon tự động).
//   Thay ĐÚNG phần có dấu, giữ nguyên phần riêng của repo; giữ kiểu xuống dòng của tệp đích. Không phụ thuộc gói ngoài (R-PLAT-5), không gọi mạng, không commit.
//   node tools/agents-block.mjs --repo <dir>           # báo lệch (thoát 1 khi lệch / thiếu) — dùng trong rà soát
//   node tools/agents-block.mjs --repo <dir> --write   # ghi: khối `bizcity:loi-truoc@1` trong AGENTS.md / CLAUDE.md + mục "## Lõi hay app?" trong mẫu PR
//   node tools/agents-block.mjs --self-test
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ROOT } from './lib/json-schema.mjs';

const OPEN = '<!-- bizcity:loi-truoc@1';
const CLOSE = '<!-- /bizcity:loi-truoc -->';
const PR_HEAD = '## Lõi hay app?';
const AGENT_FILES = ['AGENTS.md', 'CLAUDE.md'];
const PR_FILES = ['.github/pull_request_template.md', '.github/PULL_REQUEST_TEMPLATE.md'];
const lf = (s) => s.replace(/\r\n/g, '\n');

/** Khối chuẩn (LF) từ mẫu: từ dòng mở tới hết dòng đóng. */
export function templateBlock(text) {
  const t = lf(text); const a = t.indexOf(OPEN); const b = t.indexOf(CLOSE);
  if (a < 0 || b < a) throw new Error('mẫu thiếu dấu mở / đóng');
  return t.slice(a, b + CLOSE.length);
}
/** Mục "## Lõi hay app?" (LF) tới trước tiêu đề "## " kế tiếp hoặc hết tệp. */
export function prSection(text) {
  const t = lf(text); const a = t.indexOf(PR_HEAD);
  if (a < 0) return null;
  const n = t.indexOf('\n## ', a + PR_HEAD.length);
  return { start: a, end: n < 0 ? t.length : n + 1, body: t.slice(a, n < 0 ? t.length : n + 1) };
}

/** Thay khối trong một tệp AGENTS. Trả { status: 'ok' | 'changed' | 'missing', text }. */
export function syncAgents(text, block) {
  const nl = text.includes('\r\n') ? '\r\n' : '\n'; const t = lf(text);
  const a = t.indexOf(OPEN); const b = t.indexOf(CLOSE, a);
  if (a < 0 || b < 0) return { status: 'missing', text };
  const out = t.slice(0, a) + block + t.slice(b + CLOSE.length);
  return out === t ? { status: 'ok', text } : { status: 'changed', text: out.split('\n').join(nl) };
}
// [2026-12-10 10:06 PM Johnny Chu - Chu Hoàng Anh] LCQ-03 — gộp mục "Lõi hay app?" theo DÒNG, không thay cả mục: lần đồng bộ đầu ở open-ketoan (PR #1325) đã xoá dấu CLL-06, chữ "kế toán", ví dụ cll:0002 của repo.
/** Nhãn của một dòng trong mục: ô chọn "- [ ] **A", nhãn "- Lõi đổi", chú thích (25 ký tự đầu). Dấu R-SIG và dòng trống không có nhãn. */
export function lineKey(line) {
  const t = line.trim();
  if (!t || t.startsWith('<!-- [')) return null;
  if (t.startsWith('<!--')) return `c:${t.slice(0, 25)}`;
  const cb = /^- \[[ xX]\] \*\*([^\s*]+)/.exec(t); if (cb) return `cb:${cb[1]}`;
  const lb = /^([^:<]{1,60}):/.exec(t); if (lb) return `l:${lb[1].trim()}`;
  return `w:${t}`;
}
/** Gộp mục "Lõi hay app?" của repo với mục của mẫu chung: thứ tự + dòng trống theo mẫu; dòng cùng nhãn giữ bản của repo
 *  (tuỳ biến riêng, vd "nghiệp vụ riêng của kế toán"); dòng riêng của repo (dấu R-SIG, dòng thêm) đi kèm dòng có nhãn ngay sau nó;
 *  chỉ thêm dòng mẫu còn thiếu. Hệ quả: sửa câu chữ một dòng đã có ở mẫu không tự lan xuống repo — đổi nhãn hoặc sửa tay. */
export function mergeSection(repoBody, tplBody) {
  const tpl = lf(tplBody).replace(/\n$/, '').split('\n'); const keys = new Set(tpl.map(lineKey).filter(Boolean));
  const have = new Map(); const before = new Map(); let pending = [];
  for (const line of lf(repoBody).replace(/\n$/, '').split('\n')) {
    const k = lineKey(line);
    if (k && keys.has(k) && !have.has(k)) { have.set(k, line); before.set(k, pending); pending = []; }
    else if (line.trim()) pending.push(line);
  }
  const out = [];
  for (const line of tpl) { const k = lineKey(line); if (!k) { out.push(line); continue; } out.push(...(before.get(k) ?? []), have.get(k) ?? line); }
  if (pending.length) { while (out.length && !out[out.length - 1].trim()) out.pop(); out.push('', ...pending); }
  return `${out.join('\n')}\n`;
}
/** Đồng bộ mục "Lõi hay app?" trong mẫu PR của repo (gộp theo dòng, xem mergeSection). */
export function syncPr(text, section) {
  const nl = text.includes('\r\n') ? '\r\n' : '\n'; const t = lf(text);
  const cur = prSection(t);
  if (!cur) return { status: 'missing', text };
  const out = t.slice(0, cur.start) + mergeSection(cur.body, section) + t.slice(cur.end);
  return out === t ? { status: 'ok', text } : { status: 'changed', text: out.split('\n').join(nl) };
}

export function syncRepo(repo, { write = false, tplDir = join(ROOT, 'templates/loi-truoc') } = {}) {
  const block = templateBlock(readFileSync(join(tplDir, 'AGENTS-khoi.md'), 'utf8'));
  const section = prSection(readFileSync(join(tplDir, 'pull_request_template.md'), 'utf8')).body;
  const rows = [];
  const agents = AGENT_FILES.filter((f) => existsSync(join(repo, f)) && readFileSync(join(repo, f), 'utf8').includes(OPEN));
  if (!agents.length) rows.push({ file: 'AGENTS.md', status: 'missing' });
  for (const f of agents) { const r = syncAgents(readFileSync(join(repo, f), 'utf8'), block); rows.push({ file: f, status: r.status }); if (write && r.status === 'changed') writeFileSync(join(repo, f), r.text); }
  const pr = PR_FILES.find((f) => existsSync(join(repo, f)));
  if (!pr) rows.push({ file: PR_FILES[0], status: 'missing' });
  else { const r = syncPr(readFileSync(join(repo, pr), 'utf8'), section); rows.push({ file: pr, status: r.status }); if (write && r.status === 'changed') writeFileSync(join(repo, pr), r.text); }
  return rows;
}

function selfTest() {
  const bad = []; const dir = mkdtempSync(join(tmpdir(), 'agents-block-'));
  try {
    const tpl = join(dir, 'tpl'); const repo = join(dir, 'repo');
    const mk = (p, text) => writeFileSync(join(dir, p), text);
    mkdirSync(tpl, { recursive: true }); mkdirSync(join(repo, '.github'), { recursive: true });
    mk('tpl/AGENTS-khoi.md', `${OPEN} — mẫu -->\n## Lõi trước\nMỚI dòng 1\n${CLOSE}\n`);
    mk('tpl/pull_request_template.md', `${OPEN} — mẫu PR -->\n## Thay đổi\n\n${PR_HEAD}\n\n- MỚI ô A\n- Tra thư viện:\n\n## Kiểm\n`);
    mk('repo/AGENTS.md', `# Repo X\r\nphần riêng trên\r\n\r\n${OPEN} — cũ -->\r\n## Lõi trước\r\nCŨ\r\n${CLOSE}\r\nphần riêng dưới\r\n`);
    mk('repo/.github/pull_request_template.md', `## Tóm tắt riêng\n\n${PR_HEAD}\n\n- CŨ ô A\n<!-- [2026-01-01 01:00 AM X] dấu riêng -->\n- [ ] **C — riêng của kế toán** — lý do:\n\n## Kiểm của repo\n- lệnh riêng\n`);
    mk('tpl/pull_request_template.md', `${OPEN} — mẫu PR -->\n## Thay đổi\n\n${PR_HEAD}\n\n- MỚI ô A\n- [ ] **C — riêng của app** — lý do:\n- Tra thư viện:\n\n## Kiểm\n`);
    const r1 = syncRepo(repo, { tplDir: tpl });
    if (r1.map((r) => r.status).join(',') !== 'changed,changed') bad.push(`lần đầu phải báo lệch cả hai, ra ${JSON.stringify(r1)}`);
    syncRepo(repo, { tplDir: tpl, write: true });
    const a = readFileSync(join(repo, 'AGENTS.md'), 'utf8'); const p = readFileSync(join(repo, '.github/pull_request_template.md'), 'utf8');
    if (!a.includes('MỚI dòng 1') || a.includes('CŨ')) bad.push('AGENTS.md: khối chưa được thay');
    if (!a.startsWith('# Repo X\r\nphần riêng trên') || !a.endsWith('phần riêng dưới\r\n')) bad.push('AGENTS.md: mất phần riêng hoặc đổi kiểu xuống dòng CRLF');
    if (/[^\r]\n/.test(a)) bad.push('AGENTS.md: lẫn LF vào tệp CRLF');
    if (!p.includes('- MỚI ô A') || !p.includes('Tra thư viện')) bad.push('mẫu PR: chưa thêm dòng mẫu còn thiếu');
    if (!p.includes('riêng của kế toán') || p.includes('riêng của app')) bad.push('mẫu PR: dòng cùng nhãn (ô C) phải giữ bản của repo');
    if (!/dấu riêng -->\n- \[ \] \*\*C/.test(p)) bad.push('mẫu PR: dấu R-SIG riêng phải đứng ngay trước dòng nó đi kèm');
    if (!p.includes('- CŨ ô A')) bad.push('mẫu PR: dòng riêng của repo không được xoá');
    if (!p.includes('Tra thư viện:\n\n- CŨ') && !p.includes('- CŨ ô A\n<!--')) bad.push(`mẫu PR: vị trí dòng riêng sai: ${JSON.stringify(p)}`);
    if (!p.startsWith('## Tóm tắt riêng') || !p.includes('## Kiểm của repo\n- lệnh riêng')) bad.push('mẫu PR: mất phần riêng của repo');
    const r2 = syncRepo(repo, { tplDir: tpl, write: true });
    if (r2.some((r) => r.status !== 'ok')) bad.push(`lần hai phải không đổi gì (tất định), ra ${JSON.stringify(r2)}`);
    writeFileSync(join(repo, 'AGENTS.md'), '# không có khối\n');
    if (syncRepo(repo, { tplDir: tpl })[0].status !== 'missing') bad.push('repo chưa có khối phải báo missing, không tự chèn');
    // mẫu thật của platform phải tách được
    templateBlock(readFileSync(join(ROOT, 'templates/loi-truoc/AGENTS-khoi.md'), 'utf8'));
    if (!prSection(readFileSync(join(ROOT, 'templates/loi-truoc/pull_request_template.md'), 'utf8'))) bad.push('mẫu PR thật thiếu mục "Lõi hay app?"');
    // [2027-01-01 05:56 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — bản sinh trong chính repo này (AGENTS.md, bộ mẫu Starter) phải khớp nguồn: Starter từng đứng ở bản 16/12, app dựng mới nhận chỉ dẫn cũ
    for (const d of ['.', 'templates/business-app-starter']) for (const r of syncRepo(join(ROOT, d))) if (r.status !== 'ok') bad.push(`${d}/${r.file}: ${r.status} — chạy agents-block.mjs --repo ${d} --write`);
    const real = templateBlock(readFileSync(join(ROOT, 'templates/loi-truoc/AGENTS-khoi.md'), 'utf8'));
    for (const w of ['Ba mốc học', 'Giao việc cho sub-agent', 'KNOWLEDGE_INCOMPLETE']) if (!real.includes(w)) bad.push(`khối AGENTS thiếu "${w}"`);
  } catch (e) { bad.push(`lỗi: ${e.message}`); } finally { rmSync(dir, { recursive: true, force: true }); }
  return bad;
}

function main(argv) {
  if (argv.includes('--self-test')) {
    const bad = selfTest(); for (const b of bad) console.log(`  ✗ ${b}`);
    console.log(`SC-STD-4 agents-block --self-test — ${bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); return bad.length ? 1 : 0;
  }
  const i = argv.indexOf('--repo');
  if (i < 0 || !argv[i + 1]) { console.error('Dùng: node tools/agents-block.mjs --repo <dir> [--write] | --self-test'); return 2; }
  const write = argv.includes('--write');
  const rows = syncRepo(resolve(argv[i + 1]), { write });
  const label = { ok: '✔ khớp mẫu', changed: write ? '✎ đã ghi bản mới' : '✗ lệch mẫu', missing: '✗ chưa có — chép tay lần đầu từ templates/loi-truoc/' };
  for (const r of rows) console.log(`  ${label[r.status]}  ${r.file}`);
  const bad = rows.filter((r) => r.status === 'missing' || (r.status === 'changed' && !write));
  console.log(`agents-block: ${bad.length ? 'CẦN ĐỒNG BỘ' : 'ĐẠT'}${write ? ' (đã ghi, chưa commit)' : ''}`);
  return bad.length ? 1 : 0;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/agents-block.mjs')) process.exitCode = main(process.argv.slice(2));
