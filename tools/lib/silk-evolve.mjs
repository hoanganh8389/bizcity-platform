// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-19 05:17 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-9 — EVOLVE bằng lệnh, không sửa tay:
//   `silk.mjs evolve --id <id> --rule "<quy tắc>|<nguồn#symbol>"…` thêm quy tắc Rnn kế tiếp vào sợi có sẵn, tăng bản phụ (0.1.2 → 0.2.0),
//   ghim lại commit = HEAD, cập nhật updated, thêm người đóng góp, một dòng Lịch sử và một dòng Ghi công dẫn PR / commit gốc.
//   Dùng chung kiểm nguồn + ghi công với `silk new` (nguồn có thật ở HEAD; hồi cứu bắt buộc --contributor và --from).
//   Không đổi quy tắc cũ, không đổi origin của sợi. Sợi sửa ra không qua silk.check ⇒ trả lại nội dung cũ. Không gọi mạng, không commit.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { check } from '../silk.mjs';
import { ownRepo } from './silk-library.mjs';
import { checkRules, credits, sha, silkNew } from './silk-new.mjs';

export const EVOLVE_SCHEMA = 'bizcity_silk_evolve@1';
const ID_RE = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/;
const TASK_RE = /^[A-Za-z0-9][\w.-]{0,79}$/;
const KIND_RE = /^[a-z][a-z-]{1,30}$/;
const tryGit = (repo, args) => { try { return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
const HEADINGS = { rules: /^## (Quy tắc hiện hành|Current rules)\s*$/, history: /^## (Lịch sử|History)\s*$/, credit: /^## (Ghi công|Credits)\s*$/, sources: /^## (Nguồn|Sources)\s*$/ };
export const evolvePath = (task, id, dir = 'docs/silk') => `${dir}/intake/${task}.evolve.${id}.json`;

/** Bản phụ kế tiếp: 0.1.2 → 0.2.0. */
export function nextMinor(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v ?? ''));
  if (!m) throw new Error(`version "${v}" không dạng x.y.z`);
  return `${m[1]}.${Number(m[2]) + 1}.0`;
}
const sectionAt = (lines, re) => lines.findIndex((l) => re.test(l));
const sectionEnd = (lines, start) => { for (let i = start + 1; i < lines.length; i++) if (/^## /.test(lines[i])) return i; return lines.length; };
const setMeta = (lines, end, key, value) => {
  const i = lines.slice(0, end).findIndex((l) => l.startsWith(`${key}:`));
  if (i >= 0) lines[i] = `${key}: ${value}`; else { lines.splice(end, 0, `${key}: ${value}`); return end + 1; }
  return end;
};
const listOf = (v) => String(v ?? '').replace(/^\[|\]$/g, '').split(',').map((x) => x.trim()).filter(Boolean);

/**
 * Thêm quy tắc vào sợi có sẵn. rules = [{ text, sources }]; kind bắt buộc khi bảng có cột Loại / Kind.
 * Trả { path, before_version, after_version, added: ['R06', …], digest, receipt_path }.
 */
export function silkEvolve(repo, { id, rules = [], kind = null, contributors = [], from = [], origin = 'native', task = null, dir = 'docs/silk', today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10) }) {
  if (!ID_RE.test(String(id))) throw new Error('--id phải dạng nhóm.tên (chữ thường, số, -)');
  if (task !== null && !TASK_RE.test(String(task))) throw new Error('--task phải là mã việc (chữ, số, . _ -)');
  if (!['native', 'retrospective'].includes(origin)) throw new Error('--origin native | retrospective (nguồn gốc của các quy tắc thêm vào)');
  if (!rules.length) throw new Error('cần ít nhất một --rule "<quy tắc>|<đường/dẫn#symbol>"');
  const path = `${dir}/${id}.silk.md`;
  if (!existsSync(join(repo, path))) throw new Error(`không có ${path} — sợi mới là CREATE (silk new), không EVOLVE`);
  const head = tryGit(repo, ['rev-parse', 'HEAD'])?.trim();
  if (!head) throw new Error('không đọc được HEAD — chạy trong repo app');
  const before = readFileSync(join(repo, path), 'utf8');
  const crlf = before.includes('\r\n');
  const lines = before.replace(/\r\n/g, '\n').split('\n');
  if (lines[0] !== '---') throw new Error(`${path} không có frontmatter`);
  let fmEnd = lines.indexOf('---', 1);
  if (fmEnd < 0) throw new Error(`${path} frontmatter không đóng`);
  const meta = Object.fromEntries(lines.slice(1, fmEnd).map((l) => { const k = l.indexOf(':'); return [l.slice(0, k).trim(), l.slice(k + 1).trim()]; }));
  const owner = meta.repo || ownRepo(repo);
  const refs = credits(repo, owner, origin, contributors, from);
  checkRules(repo, head, rules);

  // Bảng quy tắc: cột theo dòng tiêu đề; Rnn kế tiếp; chèn sau dòng R cuối
  const rs = sectionAt(lines, HEADINGS.rules);
  if (rs < 0) throw new Error(`${path} không có mục "Quy tắc hiện hành"`);
  const re = sectionEnd(lines, rs);
  const headerAt = lines.slice(rs, re).findIndex((l) => /^\|\s*ID\s*\|/.test(l));
  if (headerAt < 0) throw new Error(`${path}: bảng quy tắc không có dòng tiêu đề | ID |`);
  const cols = lines[rs + headerAt].split('|').slice(1, -1).map((x) => x.trim());
  const hasKind = cols.length === 4;
  if (hasKind && !KIND_RE.test(String(kind ?? ''))) throw new Error(`bảng quy tắc của ${id} có cột ${cols[1]} — khai --kind (vd policy, invariant, decision, exception)`);
  const rowIdx = []; for (let i = rs; i < re; i++) if (/^\|\s*R\d+\s*\|/.test(lines[i])) rowIdx.push(i);
  const lastN = rowIdx.reduce((n, i) => Math.max(n, Number(/R(\d+)/.exec(lines[i])[1])), 0);
  const added = rules.map((_, i) => `R${String(lastN + i + 1).padStart(2, '0')}`);
  const rows = rules.map((r, i) => `| ${added[i]} |${hasKind ? ` ${kind} |` : ''} ${r.text} | ${r.sources.map((s) => `\`${s}\``).join(' · ')} |`);
  const insertAt = rowIdx.length ? rowIdx[rowIdx.length - 1] + 1 : rs + headerAt + 2;
  lines.splice(insertAt, 0, ...rows);

  // Frontmatter
  const beforeVersion = meta.version; const afterVersion = nextMinor(beforeVersion);
  fmEnd = setMeta(lines, fmEnd, 'version', afterVersion);
  fmEnd = setMeta(lines, fmEnd, 'commit', head);
  fmEnd = setMeta(lines, fmEnd, 'updated', today);
  const people = [...new Set([...listOf(meta.contributors), ...contributors])];
  if (people.length) fmEnd = setMeta(lines, fmEnd, 'contributors', `[${people.join(', ')}]`);

  const vi = (meta.language ?? 'vi') !== 'en';
  const span = added.length > 1 ? `${added[0]}–${added[added.length - 1]}` : added[0];
  const why = origin === 'retrospective'
    ? (vi ? ` — hồi cứu (retrospective) từ ${refs.join(', ')}; không tính là bằng chứng native (UIU-05b)` : ` — recovered retrospectively from ${refs.join(', ')}; not native evidence (UIU-05b)`)
    : (refs.length ? (vi ? ` — từ ${refs.join(', ')}` : ` — from ${refs.join(', ')}`) : '');
  const historyLine = vi ? `- ${today}: ${afterVersion}, thêm ${span}${why}. Ghim lại \`${head.slice(0, 9)}\`.` : `- ${today}: ${afterVersion}, added ${span}${why}. Re-pinned \`${head.slice(0, 9)}\`.`;
  const creditLine = contributors.length ? `- ${contributors.join(', ')} — ${vi ? 'làm ra' : 'authored'} ${span}${refs.length ? ` ${vi ? 'trong' : 'in'} ${refs.join(', ')}` : ''}` : null;

  // Lịch sử: dòng mới lên đầu mục; chưa có mục ⇒ tạo trước Ghi công / Nguồn / cuối tệp
  const before3 = () => { const c = sectionAt(lines, HEADINGS.credit); const s = sectionAt(lines, HEADINGS.sources); return [c, s].filter((x) => x >= 0).sort((a, b) => a - b)[0] ?? lines.length; };
  let hs = sectionAt(lines, HEADINGS.history);
  if (hs < 0) { const at = before3(); lines.splice(at, 0, `## ${vi ? 'Lịch sử' : 'History'}`, '', historyLine, ''); }
  else { let at = hs + 1; while (at < lines.length && lines[at] === '') at++; lines.splice(at, 0, historyLine); }
  // Ghi công: thêm cuối mục; chưa có ⇒ tạo trước Nguồn / cuối tệp
  if (creditLine) {
    const cs = sectionAt(lines, HEADINGS.credit);
    if (cs < 0) { const s = sectionAt(lines, HEADINGS.sources); const at = s >= 0 ? s : lines.length; lines.splice(at, 0, `## ${vi ? 'Ghi công' : 'Credits'}`, '', creditLine, ''); }
    else { let at = sectionEnd(lines, cs); while (at > cs + 1 && lines[at - 1] === '') at--; lines.splice(at, 0, ...(lines[at - 1]?.startsWith('- ') ? [] : ['']), creditLine); }
  }
  // Nguồn: chỉ thêm khi mục là danh sách "- `đường`"
  const ss = sectionAt(lines, HEADINGS.sources);
  if (ss >= 0) {
    const se = sectionEnd(lines, ss); const body = lines.slice(ss + 1, se).filter((l) => l.trim());
    if (body.length && body.every((l) => /^- `[^`]+`$/.test(l))) {
      const have = new Set(body.map((l) => l.slice(3, -1)));
      const add = [...new Set(rules.flatMap((r) => r.sources.map((s) => s.split('#')[0])))].filter((p) => !have.has(p));
      let at = se; while (at > ss + 1 && lines[at - 1] === '') at--;
      lines.splice(at, 0, ...add.map((p) => `- \`${p}\``));
    }
  }

  const text = lines.join('\n');
  writeFileSync(join(repo, path), crlf ? text.replace(/\n/g, '\r\n') : text);
  const bad = check(repo, dir).findings.filter((f) => f.where === path);
  if (bad.length) { writeFileSync(join(repo, path), before); throw new Error(`sợi sửa ra không qua silk.check, đã trả lại bản cũ: ${bad.map((f) => `${f.code} ${f.msg}`).join('; ')}`); }
  const digest = sha(text);
  let receipt_path = null;
  if (task) {
    receipt_path = evolvePath(task, id, dir);
    mkdirSync(dirname(join(repo, receipt_path)), { recursive: true });
    writeFileSync(join(repo, receipt_path), JSON.stringify({ schema_version: EVOLVE_SCHEMA, task_id: task, id, tool: 'silk.evolve', base_sha: head, before_version: beforeVersion, after_version: afterVersion, rules_added: added, origin, digest }, null, 2) + '\n');
  }
  return { path, before_version: beforeVersion, after_version: afterVersion, added, digest, receipt_path };
}

/** Tự kiểm (silk.mjs --self-test). */
export function evolveSelfTest(want) {
  const dir = mkdtempSync(join(tmpdir(), 'silk-evolve-'));
  const run = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' });
  const put = (p, s) => { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), s); };
  const file = (id) => readFileSync(join(dir, `docs/silk/${id}.silk.md`), 'utf8');
  const refused = (f) => { try { f(); return false; } catch { return true; } };
  try {
    run('init', '-q'); run('config', 'user.email', 't@example.invalid'); run('config', 'user.name', 't'); run('config', 'core.autocrlf', 'false');
    put('src/a.ts', 'export function canChange() { return true; }\n'); run('add', '-A'); run('commit', '-qm', 'a');
    silkNew(dir, { id: 'inventory.lot-pick', title: 'Chọn lô', intent: 'chọn lô khi chuyển hàng giữa kho', repo_name: 'o/r', rules: [{ text: 'chỉ đổi khi chờ duyệt', sources: ['src/a.ts#canChange'] }] });
    put('src/b.ts', 'export function lotOf() { return 1; }\nexport function lotOver() { return 2; }\n'); run('add', '-A'); run('commit', '-qm', 'b');
    const r1 = silkEvolve(dir, { id: 'inventory.lot-pick', rules: [{ text: 'lô phải còn tồn', sources: ['src/b.ts#lotOf'] }, { text: 'không vượt tồn lô', sources: ['src/b.ts#lotOver'] }], today: '2026-12-19' });
    const t1 = file('inventory.lot-pick');
    want('SCG-9 silk evolve: thêm R02–R03 sau R01, tăng bản phụ 0.1.0 → 0.2.0, ghim HEAD, một dòng Lịch sử, check sạch',
      r1.added.join() === 'R02,R03' && r1.after_version === '0.2.0' && /\| R01 \|[^\n]*\n\| R02 \| lô phải còn tồn \| `src\/b\.ts#lotOf` \|\n\| R03 \|/.test(t1)
      && /\nversion: 0\.2\.0\n/.test(t1) && t1.includes(`commit: ${run('rev-parse', 'HEAD').trim()}`) && /## Lịch sử\n\n- 2026-12-19: 0\.2\.0, thêm R02–R03\. Ghim lại/.test(t1)
      && /- `src\/b\.ts`/.test(t1) && check(dir).findings.length === 0);
    const sha1 = run('rev-parse', 'HEAD').trim();
    const same = () => file('inventory.lot-pick') === t1;
    want('SCG-9 silk evolve: hồi cứu thiếu người / nguồn gốc, nguồn không có, symbol không có, sợi không có, không quy tắc ⇒ từ chối, tệp không đổi',
      refused(() => silkEvolve(dir, { id: 'inventory.lot-pick', origin: 'retrospective', rules: [{ text: 'r', sources: ['src/a.ts#canChange'] }] }))
      && refused(() => silkEvolve(dir, { id: 'inventory.lot-pick', rules: [{ text: 'r', sources: ['src/khong-co.ts#x'] }] }))
      && refused(() => silkEvolve(dir, { id: 'inventory.lot-pick', rules: [{ text: 'r', sources: ['src/a.ts#khongCo'] }] }))
      && refused(() => silkEvolve(dir, { id: 'inventory.khong-co', rules: [{ text: 'r', sources: ['src/a.ts#canChange'] }] }))
      && refused(() => silkEvolve(dir, { id: 'inventory.lot-pick', rules: [] })) && same());
    const r2 = silkEvolve(dir, { id: 'inventory.lot-pick', origin: 'retrospective', contributors: ['gh:alice'], from: [`#1974@${sha1}`], task: 'NT-1', rules: [{ text: 'hạn dùng theo lô', sources: ['src/b.ts#lotOf'] }], today: '2026-12-19' });
    const t2 = file('inventory.lot-pick');
    const rec = JSON.parse(readFileSync(join(dir, r2.receipt_path), 'utf8'));
    want('SCG-9 silk evolve hồi cứu: R04, 0.3.0, contributors + Ghi công + Lịch sử dẫn PR@commit, không đổi origin của sợi; biên nhận evolve băm đúng nội dung',
      r2.added.join() === 'R04' && /\ncontributors: \[gh:alice\]\n/.test(t2) && /\norigin: native\n/.test(t2)
      && new RegExp(`## Ghi công\\n\\n- gh:alice — làm ra R04 trong o/r#1974@${sha1}`).test(t2)
      && /- 2026-12-19: 0\.3\.0, thêm R04 — hồi cứu \(retrospective\)[^\n]*UIU-05b/.test(t2)
      && rec.schema_version === EVOLVE_SCHEMA && rec.before_version === '0.2.0' && rec.digest === sha(t2) && check(dir).findings.length === 0);
    // bảng có cột Loại ⇒ bắt buộc --kind
    put('docs/silk/inventory.lot-pick.silk.md', t2.replace('| ID | Quy tắc | Nguồn |\n|---|---|---|', '| ID | Loại | Quy tắc | Nguồn |\n|---|---|---|---|').replace(/^\| (R\d\d) \| /gm, '| $1 | policy | '));
    const t3 = file('inventory.lot-pick');
    const noKind = refused(() => silkEvolve(dir, { id: 'inventory.lot-pick', rules: [{ text: 'r', sources: ['src/a.ts#canChange'] }] })) && file('inventory.lot-pick') === t3;
    const r4 = silkEvolve(dir, { id: 'inventory.lot-pick', kind: 'invariant', rules: [{ text: 'lô không âm', sources: ['src/b.ts#lotOver'] }] });
    want('SCG-9 silk evolve: bảng có cột Loại ⇒ thiếu --kind bị từ chối; có --kind ⇒ dòng mang loại', noKind && r4.added.join() === 'R05' && /\| R05 \| invariant \| lô không âm \|/.test(file('inventory.lot-pick')));
    want('SCG-9 nextMinor', nextMinor('0.1.2') === '0.2.0' && nextMinor('1.9.9') === '1.10.0' && refused(() => nextMinor('x')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
