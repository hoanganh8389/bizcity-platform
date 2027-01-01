// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-13 06:30 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — Less Rediscovery: nạp tăng dần (show), sợi bị ảnh hưởng bởi diff (impact), khối README (readme), delta theo ngày (daily).
//   Chỉ đọc repo được kiểm; lệnh readme --write chỉ sửa đúng phần giữa hai dấu trong README. Không gọi mạng, không tạo sổ mới.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildIndex, parse, refsOf } from '../silk.mjs';

const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const tryGit = (repo, args) => { try { return git(repo, args); } catch { return null; } };
const lf = (s) => s.replace(/\r\n/g, '\n');

/** Các mục "## " của thân sợi: [{ head, text }]. */
export function sections(body) {
  return lf(body).split(/^(?=## )/m).filter((p) => p.startsWith('## ')).map((p) => ({ head: p.slice(3, p.indexOf('\n') < 0 ? p.length : p.indexOf('\n')).trim(), text: p.trimEnd() }));
}
// L1 giữ TOÀN BỘ quy tắc: thà dài hơn ngân sách còn hơn mất bất biến.
// [2026-12-14 07:40 PM Johnny Chu - Chu Hoàng Anh] MAT-12 — câu chưa quyết cũng là cốt lõi: thiếu nó thì agent sau tưởng đã chốt
// [2026-12-14 08:07 PM Johnny Chu - Chu Hoàng Anh] SILK-LOOP — màn và mockup: yêu cầu sau vẽ tiếp, không vẽ lại
// [2026-12-15 03:14 PM Johnny Chu - Chu Hoàng Anh] ON-02 — xuất ESSENCE để Open Neuralese dùng đúng một định nghĩa L1
export const ESSENCE = /^(Ý định|Intent|Quy tắc hiện hành|Current rules|Quyết định|Decisions|Ngoại lệ|Exceptions|Phạm vi áp dụng|Applicability|Mâu thuẫn chưa giải|Open conflicts|Chưa quyết|Open questions|Cảnh báo|Warnings|Dùng lại|Reuse|Màn và mockup|Screens)\b/;

export function show(repo, id, level = 'essence', dir = 'docs/silk') {
  if (!/^[a-z0-9.-]+$/.test(id)) return null;
  const file = join(repo, dir, `${id}.silk.md`);
  if (!existsSync(file)) return null;
  const text = readFileSync(file, 'utf8');
  if (level === 'context') return text;
  const s = parse(text);
  if (!s) return null;
  const m = s.meta;
  const card = `# ${m.id} — ${m.title}\n${m.intent}\nspec: ${m.spec} · mã: ${m.implementation} · kiểm: ${m.verification} · nghiệm thu: ${m.acceptance} · ghim ${String(m.commit).slice(0, 9)}`;
  if (level === 'card') return card + '\n';
  return [card, ...sections(s.body).filter((x) => ESSENCE.test(x.head)).map((x) => x.text)].join('\n\n') + '\n';
}

/** Sợi nào dẫn tới tệp đã đổi giữa `base` và cây đang làm (hoặc `head`). Đổi tên / xoá tính theo đường cũ. */
export function impact(repo, base, head = null, dir = 'docs/silk') {
  const out = git(repo, ['diff', '--name-status', '-M', base, ...(head ? [head] : []), '--']);
  const changed = new Map();
  for (const line of out.split('\n').filter(Boolean)) {
    const [status, from, to] = line.split('\t');
    changed.set(from, status[0] === 'R' ? { state: 'RENAMED', to } : { state: status[0] === 'D' ? 'GONE' : 'CHANGED' });
  }
  const hits = [];
  for (const it of buildIndex(repo, dir).items) {
    const s = parse(readFileSync(join(repo, it.path), 'utf8'));
    const files = [];
    for (const ref of new Set(refsOf(s.body).map((r) => r.split('#')[0]))) {
      for (const [path, c] of changed) if (ref.endsWith('/') ? path.startsWith(ref) : path === ref) files.push({ path, ...c });
    }
    if (files.length) hits.push({ id: it.id, files });
  }
  return { changed: changed.size, impacted: hits };
}

/* ── Khối README ── */
export const START = '<!-- bizcity:silk-value:start -->';
export const END = '<!-- bizcity:silk-value:end -->';
const safe = (s) => String(s).replace(/[\r\n]+/g, ' ').replace(/[<>|`[\]]/g, '').slice(0, 200).trim();
const TEXT = {
  vi: { head: '## Nghiệp vụ và Silk Thread', lead: 'Tri thức nghiệp vụ của repo được lập chỉ mục theo Silk ID: quy tắc, mã, test, bằng chứng.', count: 'Chỉ số', value: 'Số', rows: ['Silk ID đã lập chỉ mục', 'Đã hiện thực (khai theo nguồn)', 'Hiện thực một phần', 'Mới có đặc tả', 'Có báo cáo kiểm thử (tài liệu ghi)', 'Kiểm chứng bằng run_id', 'Đã nghiệm thu', 'Đã giải quyết (kiểm chứng + nghiệm thu)'], cols: ['Silk ID', 'Nghiệp vụ', 'Mã', 'Kiểm', 'Nghiệm thu'], all: 'Danh mục đầy đủ', index: 'Index cho máy', bench: '**Hiệu quả:** chưa đo. Không suy ra tiết kiệm token hay chi phí từ số sợi.', none: 'Chưa có Silk Thread nào và chưa kiểm kê nghiệp vụ: số nghiệp vụ là UNKNOWN, không phải 0.', big: 'Nhóm' },
  en: { head: '## Business capabilities and Silk Threads', lead: 'Business knowledge in this repository is indexed by Silk ID: rules, code, tests, evidence.', count: 'Measure', value: 'Count', rows: ['Indexed Silk IDs', 'Implemented (as declared by sources)', 'Partially implemented', 'Specification only', 'Test reports recorded in docs', 'Verified with run_id', 'Accepted', 'Solved (verified and accepted)'], cols: ['Silk ID', 'Capability', 'Code', 'Verification', 'Acceptance'], all: 'Full list', index: 'Machine-readable index', bench: '**Efficiency:** not measured. Thread counts say nothing about token or cost savings.', none: 'No Silk Thread yet and no capability inventory: the number of capabilities is UNKNOWN, not zero.', big: 'Group' },
};
const LIST_LIMIT = 25;

export function readmeBlock(repo, { lang, dir = 'docs/silk', linkBase = '' } = {}) {
  const items = buildIndex(repo, dir).items;
  const own = items.length ? parse(readFileSync(join(repo, items[0].path), 'utf8')).meta.language : 'en';
  const t = TEXT[lang ?? own] ?? TEXT.en;
  const n = (f) => items.filter(f).length;
  const counts = [items.length, n((i) => i.implementation === 'implemented'), n((i) => i.implementation === 'partial'), n((i) => i.implementation === 'spec-only'), n((i) => i.verification === 'reported'), n((i) => i.verification === 'run'), n((i) => i.acceptance === 'accepted'), n((i) => i.verification === 'run' && i.acceptance === 'accepted')];
  const out = [START, t.head, ''];
  if (!items.length) out.push(t.none);
  else {
    out.push(t.lead, '', `| ${t.count} | ${t.value} |`, '|---|---:|', ...t.rows.map((r, i) => `| ${r} | ${counts[i]} |`), '');
    if (items.length > LIST_LIMIT) {
      const groups = new Map();
      for (const i of items) { const g = i.id.split('.')[0]; groups.set(g, (groups.get(g) ?? 0) + 1); }
      out.push(`| ${t.big} | ${t.value} |`, '|---|---:|', ...[...groups].sort().map(([g, c]) => `| ${g} | ${c} |`));
    } else {
      out.push(`| ${t.cols.join(' | ')} |`, '|---|---|---|---|---|', ...items.map((i) => `| [${i.id}](${linkBase}${i.path}) | ${safe(i.title)} | ${i.implementation} | ${i.verification} | ${i.acceptance} |`));
    }
    out.push('', `[${t.all}](${linkBase}${dir}/README.md) · [${t.index}](${linkBase}${dir}/index.json)`);
  }
  out.push('', t.bench, END);
  return out.join('\n');
}

/** Trả { status: 'ok' | 'stale' | 'written' | 'no-marker' | 'no-block' }. Không có dấu ⇒ không ghi; `init` mới thêm khối, trước khối liên hệ nếu có.
 *  [2027-01-01 05:51 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — trước đây --write tự chèn bảng vào README của repo Owner First (open-kiot, open-cake, open-ketoan đã bỏ khối này có chủ đích). */
export function syncReadme(repo, { write = false, init = false, file = 'README.md', ...opts } = {}) {
  const path = join(repo, file);
  const raw = readFileSync(path, 'utf8');
  const nl = raw.includes('\r\n') ? '\r\n' : '\n';
  const text = lf(raw);
  const block = readmeBlock(repo, opts);
  const a = text.indexOf(START);
  const b = text.indexOf(END);
  if ((a < 0) !== (b < 0) || b < a) return { status: 'no-marker' };
  if (a < 0 && write && !init) return { status: 'no-block' };
  let next;
  if (a >= 0) next = text.slice(0, a) + block + text.slice(b + END.length);
  else {
    const tail = ['<!-- opensilk:ecosystem:start', '<!-- opensilk:footer:start', '<!-- opensilk:contact:start'].map((m) => text.indexOf(m)).filter((i) => i >= 0);
    const at = tail.length ? Math.min(...tail) : text.length;
    next = `${text.slice(0, at).replace(/\n*$/, '\n\n')}${block}\n\n${text.slice(at)}`.replace(/\n*$/, '\n');
  }
  if (next === text) return { status: 'ok' };
  if (!write) return { status: 'stale' };
  writeFileSync(path, next.replace(/\n/g, nl));
  return { status: 'written' };
}

/* ── Delta theo ngày ── */
function snapshot(repo, sha, dir) {
  const names = tryGit(repo, ['ls-tree', '--name-only', sha, `${dir}/`]);
  const map = new Map();
  for (const path of (names ?? '').split('\n').filter((p) => p.endsWith('.silk.md'))) {
    const s = parse(git(repo, ['show', `${sha}:${path}`]));
    if (s?.meta.id) map.set(s.meta.id, s);
  }
  return map;
}
/** Phần tri thức: ý định + chữ của quy tắc / quyết định / ngoại lệ, bỏ đường dẫn, dấu, khoảng trắng — đổi ref không phải tri thức mới. */
export function knowledge(s) {
  const rows = sections(s.body).filter((x) => /^(Quy tắc hiện hành|Current rules|Quyết định|Decisions|Ngoại lệ|Exceptions)\b/.test(x.head))
    .flatMap((x) => x.text.split('\n')).filter((l) => /^\|\s*R\d{2}\s*\||^- /.test(l))
    .map((l) => l.replace(/`[^`\n]*[/][^`\n]*`/g, ''))
    .map((l) => l.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/^r \d+ |^r\d+ /, '').trim()).filter(Boolean);
  return JSON.stringify([s.meta.intent, rows.sort()]);
}
const staleAt = (repo, sha, s) => [...new Set(refsOf(s.body).map((r) => r.split('#')[0]))]
  .some((p) => tryGit(repo, ['rev-parse', `${s.meta.commit}:${p.replace(/\/$/, '')}`]) !== tryGit(repo, ['rev-parse', `${sha}:${p.replace(/\/$/, '')}`]));

export function diffSnapshots(repo, base, head, dir = 'docs/silk') {
  for (const sha of [base, head]) if (!tryGit(repo, ['cat-file', '-e', `${sha}^{commit}`]) && tryGit(repo, ['cat-file', '-t', sha]) === null) return { status: 'UNKNOWN', reason: `không đọc được commit ${sha}` };
  const before = snapshot(repo, base, dir);
  const after = snapshot(repo, head, dir);
  const baseline = before.size === 0 && after.size > 0;
  const events = [];
  const add = (event, id) => events.push({ event, id, origin: (after.get(id) ?? before.get(id)).meta.origin ?? 'unknown' });
  for (const [id, s] of after) {
    const old = before.get(id);
    if (!old) { if (/^\|\s*R\d{2}\s*\|.*`/m.test(s.body)) add('NEW', id); }
    else {
      if (knowledge(old) !== knowledge(s)) add('ENRICHED', id);
      if (s.meta.verification === 'run' && old.meta.verification !== 'run') add('VERIFIED', id);
      if (s.meta.acceptance === 'accepted' && old.meta.acceptance !== 'accepted') add('ACCEPTED', id);
    }
    if (staleAt(repo, head, s) && !(old && staleAt(repo, base, old))) add('STALE', id);
  }
  for (const id of before.keys()) if (!after.has(id)) add('RETIRED', id);
  events.sort((a, b) => a.id.localeCompare(b.id) || a.event.localeCompare(b.event));
  const valuable = new Set(events.filter((e) => ['NEW', 'ENRICHED', 'VERIFIED', 'ACCEPTED'].includes(e.event) && !(baseline && e.event === 'NEW')).map((e) => e.id));
  const of = (name, origin) => events.filter((e) => e.event === name && (!origin || e.origin === origin)).length;
  return {
    status: 'OK', schema_version: 'bizcity_silk_daily@1', base, head, baseline, indexed: after.size,
    new_native: baseline ? 0 : of('NEW', 'native'), new_retrospective: baseline ? 0 : of('NEW', 'retrospective'), baseline_count: baseline ? of('NEW') : 0,
    enriched: of('ENRICHED'), verified: of('VERIFIED'), accepted: of('ACCEPTED'), reused: 'UNKNOWN', stale: of('STALE'), retired: of('RETIRED'),
    distinct_valuable: valuable.size, events,
  };
}

/** Ngày theo Asia/Ho_Chi_Minh trên một nhánh: commit cuối trước 00:00 ngày đó và trước 00:00 ngày sau (giờ commit, tức giờ gộp). */
export function daily(repo, date, ref = 'origin/main', dir = 'docs/silk', now = new Date()) {
  const start = new Date(`${date}T00:00:00+07:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(start.getTime())) return { status: 'UNKNOWN', reason: 'ngày phải dạng YYYY-MM-DD' };
  const end = new Date(start.getTime() + 86_400_000);
  const before = (d) => tryGit(repo, ['rev-list', '-1', '--first-parent', `--before=${new Date(d.getTime() - 1000).toISOString()}`, ref])?.trim();
  const head = before(end);
  if (!head) return { status: 'UNKNOWN', reason: `không có commit trên ${ref} trước hết ngày ${date}` };
  const base = before(start) || git(repo, ['hash-object', '-t', 'tree', '--stdin']).trim();
  return { date, timezone: 'Asia/Ho_Chi_Minh', ref, partial: now < end, ...diffSnapshots(repo, base, head, dir) };
}

export function reportSelfTest(want) {
  const dir = mkdtempSync(join(tmpdir(), 'silk-rep-'));
  try {
    const at = (date) => ({ ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
    const run = (args, date = '2026-01-01T10:00:00+07:00') => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', env: at(date), stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    run(['init', '-q', '-b', 'main']); run(['config', 'user.email', 't@example.invalid']); run(['config', 'user.name', 't']);
    mkdirSync(join(dir, 'src')); mkdirSync(join(dir, 'docs/silk'), { recursive: true });
    writeFileSync(join(dir, 'README.md'), '# app\n\nchữ riêng\n\n<!-- opensilk:contact:start -->\nx\n<!-- opensilk:contact:end -->\n');
    writeFileSync(join(dir, 'src/a.ts'), 'export function canChange() {}\n');
    run(['add', '-A']); run(['commit', '-qm', 'base']);
    const src = run(['rev-parse', 'HEAD']);
    const silkFile = join(dir, 'docs/silk/inventory.transfer-request.silk.md');
    const write = (rule, extra = {}, ref = 'src/a.ts#canChange') => {
      const meta = { silk: 'bizcity_silk_thread@1', id: 'inventory.transfer-request', title: 'Đề | nghị <x>', intent: 'xin chuyển hàng', language: 'vi', commit: src, origin: 'native', spec: 'decided', implementation: 'implemented', verification: 'none', acceptance: 'pending', ...extra };
      writeFileSync(silkFile, `---\n${Object.entries(meta).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n## Ý định\nx\n\n## Quy tắc hiện hành\n\n| ID | Quy tắc | Nguồn |\n|---|---|---|\n| R01 | ${rule} | \`${ref}\` |\n\n## Luồng\nbí mật luồng\n\n## Nguồn\n- \`src/\`\n`);
    };
    const commit = (msg, date) => { run(['add', '-A'], date); run(['commit', '-qm', msg], date); return run(['rev-parse', 'HEAD']); };
    write('chỉ sửa khi chờ duyệt');
    const added = commit('new', '2026-01-02T23:30:00+07:00');
    want('L0 gọn', !show(dir, 'inventory.transfer-request', 'card').includes('R01'));
    want('L1 giữ quy tắc, bỏ luồng', show(dir, 'inventory.transfer-request').includes('R01') && !show(dir, 'inventory.transfer-request').includes('bí mật luồng'));
    { const keep = readFileSync(silkFile, 'utf8'); writeFileSync(silkFile, `${keep}\n## Chưa quyết\nQ1 thuế\n`); want('L1 giữ câu chưa quyết', show(dir, 'inventory.transfer-request').includes('Q1 thuế')); writeFileSync(silkFile, keep); }
    want('L2 đủ', show(dir, 'inventory.transfer-request', 'context').includes('bí mật luồng'));
    want('id lạ', show(dir, '../x') === null);
    const first = diffSnapshots(dir, src, added);
    want('mốc đầu không tính là mới', first.baseline && first.baseline_count === 1 && first.new_native === 0 && first.distinct_valuable === 0);
    write('chỉ sửa khi chờ duyệt', {}, 'src/a.ts');
    const rebound = commit('rebind', '2026-01-03T09:00:00+07:00');
    want('đổi ref không phải tri thức mới', diffSnapshots(dir, added, rebound).distinct_valuable === 0);
    write('chỉ sửa khi CHỜ DUYỆT và cùng ngày', { verification: 'run', acceptance: 'accepted' });
    const enriched = commit('enrich', '2026-01-03T15:00:00+07:00');
    const d = diffSnapshots(dir, rebound, enriched);
    want('enrich + verify + accept đếm một id', d.enriched === 1 && d.verified === 1 && d.accepted === 1 && d.distinct_valuable === 1 && d.reused === 'UNKNOWN');
    want('chạy lại ra cùng kết quả', JSON.stringify(diffSnapshots(dir, rebound, enriched)) === JSON.stringify(d));
    const day = daily(dir, '2026-01-03', 'main', 'docs/silk', new Date('2026-01-05T00:00:00Z'));
    want('biên ngày giờ Việt Nam', day.base === added && day.head === enriched && !day.partial);
    want('ngày sai ⇒ UNKNOWN', daily(dir, 'hôm nay', 'main').status === 'UNKNOWN');
    want('commit lạ ⇒ UNKNOWN', diffSnapshots(dir, '0'.repeat(40), enriched).status === 'UNKNOWN');
    writeFileSync(join(dir, 'src/a.ts'), 'export function canChange() { return 1; }\n');
    want('impact trên cây đang làm', impact(dir, enriched).impacted[0]?.files[0]?.state === 'CHANGED');
    const moved = commit('src', '2026-01-04T09:00:00+07:00');
    want('nguồn đổi ⇒ STALE', diffSnapshots(dir, enriched, moved).stale === 1);
    run(['mv', 'src/a.ts', 'src/b.ts']);
    want('impact khi đổi tên', impact(dir, moved).impacted[0]?.files.some((f) => f.state === 'RENAMED'));
    run(['mv', 'src/b.ts', 'src/a.ts']);
    want('thiếu dấu ⇒ stale', syncReadme(dir).status === 'stale');
    want('OSFL-A chưa có khối ⇒ --write không tự chèn vào README', syncReadme(dir, { write: true }).status === 'no-block' && !readFileSync(join(dir, 'README.md'), 'utf8').includes(START));
    syncReadme(dir, { write: true, init: true });
    const readme = readFileSync(join(dir, 'README.md'), 'utf8');
    want('giữ chữ riêng, chèn trước liên hệ', readme.includes('chữ riêng') && readme.indexOf(START) < readme.indexOf('opensilk:contact:start'));
    want('chạy lần hai không đổi', syncReadme(dir, { write: true }).status === 'ok');
    want('khử ký tự phá bảng', !readme.includes('<x>') && readme.includes('Đề  nghị x'));
    writeFileSync(join(dir, 'README.md'), `# app\n${START}\n`);
    want('dấu lẻ ⇒ không ghi', syncReadme(dir, { write: true }).status === 'no-marker');
    rmSync(silkFile);
    want('retire', diffSnapshots(dir, enriched, commit('retire', '2026-01-05T09:00:00+07:00')).retired === 1);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
