// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-16 02:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b / UIU-AT-20 — tạo sợi mới bằng lệnh, không viết tay:
//   `silk.mjs new` dựng tệp .silk.md từ ý định + quy tắc + nguồn (mỗi nguồn phải có thật ở HEAD), chặn trùng ý định,
//   chạy silk.check trên tệp vừa dựng (lỗi ⇒ xoá, không để lại tệp hỏng) và ghi biên nhận nguồn gốc
//   docs/silk/intake/<task>.scaffold.<id>.json (băm đúng nội dung đã sinh). `intake report` dùng biên nhận này:
//   sợi mới (CREATE) không có biên nhận khớp ⇒ tính là viết tay, dù người làm khai 0.
//   Không gọi mạng, không commit.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildIndex, check } from '../silk.mjs';
import { similarSilks } from './silk-ledger.mjs';
import { ownRepo } from './silk-library.mjs';
import { canonicalSlug } from './repo-alias.mjs'; // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4
import { GH_RE } from './silk-content.mjs';

// [2026-12-18 03:46 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-3 — ghi công và nguồn gốc: `--contributor gh:<login>` (lặp), `--from [owner/repo]#<PR>[@<sha>]` hoặc `@<sha>` (lặp).
//   Sợi hồi cứu BẮT BUỘC có cả hai (Never Waste Discovery ghi công đúng người, dẫn PR / commit gốc); commit của chính repo phải có thật.
const FROM_RE = /^(?:([\w.-]+\/[\w.-]+))?(?:#(\d+))?(?:@([0-9a-f]{7,40}))?$/;
export function credits(repo, owner, origin, contributors, from) { // [2026-12-19 05:17 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-9 — dùng chung với silk evolve
  for (const c of contributors) if (!GH_RE.test(c)) throw new Error(`--contributor ${c} phải dạng gh:<login>`);
  const refs = from.map((f) => {
    const m = FROM_RE.exec(String(f));
    if (!m || (!m[2] && !m[3])) throw new Error(`--from ${f} phải dạng [owner/repo]#<PR>[@<sha>] hoặc @<sha>`);
    const same = !m[1] || m[1].toLowerCase() === String(owner).toLowerCase();
    if (m[3] && same && tryGit(repo, ['cat-file', '-e', `${m[3]}^{commit}`]) === null) throw new Error(`--from ${f}: commit ${m[3]} không có trong repo`);
    return `${m[1] ?? owner}${m[2] ? `#${m[2]}` : ''}${m[3] ? `@${m[3]}` : ''}`;
  });
  if (origin === 'retrospective' && (!contributors.length || !refs.length)) throw new Error('sợi hồi cứu cần --contributor gh:<người làm ra luật> và --from <PR / commit gốc>');
  return refs;
}

/** Mỗi quy tắc: chữ một dòng, có nguồn; nguồn là đường tương đối có thật ở HEAD, symbol có trong tệp. [2026-12-19 05:17 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-9 — dùng chung với silk evolve */
export function checkRules(repo, head, rules) {
for (const [i, r] of rules.entries()) {
  if (!r.text || !SAFE.test(r.text)) throw new Error(`quy tắc ${i + 1}: chữ bắt buộc, một dòng, không chứa | hay \``);
  if (!r.sources.length) throw new Error(`quy tắc ${i + 1}: thiếu nguồn`);
  for (const s of r.sources) {
    const [p, sym] = s.split('#');
    if (!p || p.startsWith('/') || p.split('/').includes('..') || !p.includes('/')) throw new Error(`nguồn "${s}" phải là đường dẫn tương đối trong repo`);
    const body = tryGit(repo, ['show', `${head}:${p}`]);
    if (body === null) throw new Error(`nguồn "${p}" không có ở HEAD — commit mã trước rồi tạo sợi`);
    if (sym && !new RegExp(`(^|[^\\w$])${ESC(sym)}([^\\w$]|$)`).test(body)) throw new Error(`"${p}" không chứa "${sym}"`);
  }
}
}

export const SCAFFOLD_SCHEMA = 'bizcity_silk_scaffold@1';
const SILK_SCHEMA = 'bizcity_silk_thread@1';
const ID_RE = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/;
const TASK_RE = /^[A-Za-z0-9][\w.-]{0,79}$/;
const SAFE = /^[^\n\r|`]+$/; // một dòng, không phá bảng / ô mã
const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const tryGit = (repo, args) => { try { return git(repo, args); } catch { return null; } };
export const sha = (text) => 'sha256:' + createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');
export const scaffoldPath = (task, id, dir = 'docs/silk') => `${dir}/intake/${task}.scaffold.${id}.json`;
const ESC = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Dựng sợi mới. rules = [{ text, sources: ['path#symbol', …] }]. Trả { path, scaffold_path, digest }. */
export function silkNew(repo, { id, title, intent, keywords = [], rules = [], related = [], distinct_from = [], task = null, repo_name = null, origin = 'native', contributors = [], from = [], language = 'vi', dir = 'docs/silk', today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10) } = {}) {
  if (!ID_RE.test(String(id))) throw new Error('--id phải dạng nhóm.tên (chữ thường, số, -)');
  if (task !== null && !TASK_RE.test(String(task))) throw new Error('--task phải là mã việc (chữ, số, . _ -)');
  for (const [k, v] of Object.entries({ title, intent })) if (!v || !SAFE.test(v)) throw new Error(`--${k} bắt buộc, một dòng, không chứa | hay \``);
  if (!['vi', 'en'].includes(language)) throw new Error('--language vi | en');
  // [2026-12-16 02:53 PM Johnny Chu - Chu Hoàng Anh] DSG-LEAN — Never Waste Discovery: tri thức cũ gặp trong task được tạo bằng lệnh với origin retrospective, không giả làm native
  if (!['native', 'retrospective'].includes(origin)) throw new Error('--origin native | retrospective');
  if (!rules.length) throw new Error('cần ít nhất một --rule "<quy tắc>|<đường/dẫn#symbol>"');
  const head = tryGit(repo, ['rev-parse', 'HEAD'])?.trim();
  if (!head) throw new Error('không đọc được HEAD — chạy trong repo app');
  // [2026-12-16 03:08 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-AT-20 — chủ sợi: owner/repo đọc từ remote origin; repo không có remote thì phải khai --repo-name, không ghi chủ "unknown" vào index
  const remote = ownRepo(repo);
  if (repo_name !== null && !/^[\w.-]+\/[\w.-]+$/.test(String(repo_name))) throw new Error('--repo-name phải dạng owner/tên');
  if (remote && repo_name && remote.toLowerCase() !== String(canonicalSlug(repo_name)).toLowerCase()) /* [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — bí danh = cùng repo */ throw new Error(`--repo-name ${repo_name} khác remote origin ${remote}`);
  const owner = remote ?? canonicalSlug(repo_name); // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — sợi mới luôn đứng tên khoá chuẩn (open-silk), không tạo Silk ID thứ hai
  if (!owner) throw new Error('không đọc được owner/repo từ remote origin — khai --repo-name owner/tên');
  const refs = credits(repo, owner, origin, contributors, from);
  const path = `${dir}/${id}.silk.md`;
  if (existsSync(join(repo, path))) throw new Error(`đã có ${path} — sửa sợi có sẵn là EVOLVE, không tạo mới`);
  const index = buildIndex(repo, dir);
  if (index.items.some((x) => x.id === id)) throw new Error(`id ${id} đã có`);
  // Trùng ý định: phải chứng minh khác bằng --distinct-from (ghi thành related), không thì dừng
  const near = similarSilks(index.items, `${intent} ${title}`).map((x) => x.id);
  const unexplained = near.filter((x) => !distinct_from.includes(x));
  if (unexplained.length) throw new Error(`ý định gần với ${unexplained.join(', ')} — dùng lại / EVOLVE sợi đó, hoặc khai --distinct-from ${unexplained.join(',')} nếu thật sự khác`);
  for (const r of related) if (!index.items.some((x) => x.id === r)) throw new Error(`--related ${r} không có trong repo`);
  // Nguồn có thật ở HEAD (đúng kiểm SILK-7 của check, chạy trước để báo lỗi rõ)
  checkRules(repo, head, rules);
  const rel = [...new Set([...related, ...distinct_from])];
  const H = language === 'vi' ? ['Ý định', 'Quy tắc hiện hành', 'Nguồn', 'Quy tắc', 'Nguồn'] : ['Intent', 'Current rules', 'Sources', 'Rule', 'Source'];
  const meta = [
    ['silk', SILK_SCHEMA], ['id', id], ['title', title], ['intent', intent], ['keywords', `[${keywords.join(', ')}]`], ['version', '0.1.0'], ['language', language],
    ['repo', owner], ['commit', head], ['updated', today], ['origin', origin],
    ['spec', 'proposed'], ['implementation', 'partial'], ['verification', 'none'], ['acceptance', 'not-recorded'], ['sharing', 'repo'],
    ...(rel.length ? [['related', `[${rel.join(', ')}]`]] : []),
    ...(contributors.length ? [['contributors', `[${contributors.join(', ')}]`]] : []),
  ];
  const L = language === 'vi'
    ? { credit: 'Ghi công', history: 'Lịch sử', by: 'làm ra luật trong', retro: `${today}: hồi cứu (origin retrospective) từ ${refs.join(', ')}; không tính là bằng chứng native (UIU-05b).` }
    : { credit: 'Credits', history: 'History', by: 'authored the rules in', retro: `${today}: recovered retrospectively from ${refs.join(', ')}; not native evidence (UIU-05b).` };
  const extra = (contributors.length || refs.length ? `\n## ${L.credit}\n\n- ${contributors.join(', ') || '—'}${refs.length ? ` — ${L.by} ${refs.join(', ')}` : ''}\n` : '')
    + (origin === 'retrospective' ? `\n## ${L.history}\n\n- ${L.retro}\n` : '');
  const srcs = [...new Set(rules.flatMap((r) => r.sources.map((s) => s.split('#')[0])))];
  const text = `---\n${meta.map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n`
    + `<!-- sinh bằng silk.mjs new${task ? ` (việc ${task})` : ''}; trạng thái để mức thấp nhất, nâng khi có bằng chứng -->\n\n`
    + `# Silk — ${title}\n\n## ${H[0]}\n\n${intent}\n\n## ${H[1]}\n\n| ID | ${H[3]} | ${H[4]} |\n|---|---|---|\n`
    + rules.map((r, i) => `| R${String(i + 1).padStart(2, '0')} | ${r.text} | ${r.sources.map((s) => `\`${s}\``).join(' · ')} |`).join('\n')
    + `\n${extra}\n## ${H[2]}\n\n${srcs.map((p) => `- \`${p}\``).join('\n')}\n`;
  mkdirSync(join(repo, dir), { recursive: true });
  writeFileSync(join(repo, path), text);
  const bad = check(repo, dir).findings.filter((f) => f.where === path);
  if (bad.length) { rmSync(join(repo, path)); throw new Error(`sợi dựng ra không qua silk.check: ${bad.map((f) => `${f.code} ${f.msg}`).join('; ')}`); }
  const digest = sha(text);
  let scaffold_path = null;
  if (task) {
    scaffold_path = scaffoldPath(task, id, dir);
    mkdirSync(dirname(join(repo, scaffold_path)), { recursive: true });
    writeFileSync(join(repo, scaffold_path), JSON.stringify({ schema_version: SCAFFOLD_SCHEMA, task_id: task, id, tool: 'silk.new', base_sha: head, rules: rules.length, digest }, null, 2) + '\n');
  }
  return { path, scaffold_path, digest };
}

/**
 * Sợi mới nào trong việc KHÔNG do `silk new` dựng: thiếu biên nhận, hoặc lần commit đầu của sợi khác băm biên nhận.
 * Sửa sau lần commit đầu (thêm luồng, ví dụ, nâng trạng thái) là bình thường, không tính viết tay.
 */
export function handAuthored(repo, { task, from, head, ids, dir = 'docs/silk' }) {
  return ids.filter((id) => {
    const sp = scaffoldPath(task, id, dir);
    let rec; try { rec = JSON.parse(git(repo, ['show', `${head}:${sp}`])); } catch { return true; }
    if (rec.schema_version !== SCAFFOLD_SCHEMA || rec.task_id !== task || rec.id !== id || rec.tool !== 'silk.new') return true;
    const p = `${dir}/${id}.silk.md`;
    const first = (tryGit(repo, ['log', '--reverse', '--diff-filter=A', '--format=%H', `${from}..${head}`, '--', p]) ?? '').split('\n').filter(Boolean)[0];
    const body = first ? tryGit(repo, ['show', `${first}:${p}`]) : null;
    return body === null || sha(body) !== rec.digest;
  });
}
