#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-12 03:45 PM Johnny Chu - Chu Hoàng Anh] MAT-07a — tập PR tái lập được để đo việc tra thư viện trước khi viết (PHASE-007 · 10). Công cụ ĐO, không phải cổng: không chặn PR nào.
//   Chỉ giữ dữ liệu suy ra (số PR, SHA merge, vai, loại, trạng thái biên nhận); không giữ tên người, tiêu đề hay thân PR. Không xếp hạng cá nhân.
//   Loại PR:  eligible = thêm tệp mã hoặc thêm symbol xuất / action; unknown = sửa mã cũ, SQL, test, cấu hình (người phân loại);  not_applicable = chỉ tài liệu / tệp sinh / PR rỗng.
//   Biên nhận: missing (không có trường) · blank · na (không áp dụng) · declared (tự khai chữ) · replayed (có dòng máy sinh, chạy lại ra đúng kết quả) — chỉ replayed là kiểm được.
//   node tools/pr-cohort.mjs fetch --repo <owner/tên> [--n 50] [--until <ISO>] --out <tệp.json>   # gọi GitHub REST chỉ đọc (GITHUB_TOKEN tuỳ chọn)
//   … fetch --since <ISO>                                                                        # chỉ PR merge SAU mốc (đợt thử MAT-07b)
//   node tools/pr-cohort.mjs branch [--repo <thư mục>] [--base origin/main] [--body <tệp>]          # nhắc trước khi mở PR; luôn thoát 0
//   node tools/pr-cohort.mjs report <tệp.json …>                                                  # bảng Markdown, tất định
//   node tools/pr-cohort.mjs check <tệp.json …> · --self-test                                     # SC-MAT-1 tổng khớp từng dòng · SC-MAT-0 vector
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseReceipts, replayReceipt } from './library-agent.mjs';

export const SCHEMA = 'bizcity_pr_cohort@1';
const CLASSES = ['eligible', 'unknown', 'not_applicable'];
const RECEIPTS = ['missing', 'blank', 'na', 'declared', 'replayed'];
const ROLES = ['owner', 'contributor', 'bot'];
const sha = (s) => `sha256:${createHash('sha256').update(s).digest('hex')}`;

/** Loại của một đường dẫn trong PR. */
export function pathKind(p) {
  if (/(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|CHANGELOG\.md|bang-viec\.json|BANG-VIEC\.md|baseline\.json)$/i.test(p) || /(^|\/)dist\//.test(p)) return 'generated';
  if (/\.(md|txt|png|jpe?g|svg|webp|pdf)$/i.test(p) || /(^|\/)LICENSE$/.test(p)) return 'docs';
  if (/(^|\/)(tests?|__tests__|fixtures)\//.test(p) || /\.(test|spec)\.[a-z]+$/.test(p)) return 'test';
  if (/\.sql$/i.test(p)) return 'sql';
  if (/\.(ts|tsx|js|jsx|mjs|cjs|php|css)$/i.test(p)) return 'code';
  return 'config';
}
const NEW_SYMBOL = /^\+\s*(export\s+(default\s+)?(async\s+)?(function|class|const|interface|type|enum)\b|.*\bdefineAction\()/m;

/** files: [{ filename, status, patch? }] ⇒ { class, reason }. */
export function classify(files) {
  const kinds = new Set(files.map((f) => pathKind(f.filename)));
  if (!files.length) return { class: 'not_applicable', reason: 'empty' };
  if ([...kinds].every((k) => k === 'docs' || k === 'generated')) return { class: 'not_applicable', reason: 'docs_only' };
  const code = files.filter((f) => pathKind(f.filename) === 'code');
  if (code.some((f) => f.status === 'added')) return { class: 'eligible', reason: 'new_code_file' };
  if (code.some((f) => NEW_SYMBOL.test(f.patch ?? ''))) return { class: 'eligible', reason: 'new_symbol' };
  if (code.some((f) => f.status !== 'removed' && f.patch === undefined)) return { class: 'unknown', reason: 'patch_unavailable' }; // GitHub bỏ patch khi quá lớn: không đoán
  if (code.length) return { class: 'unknown', reason: 'existing_code' };
  return { class: 'unknown', reason: kinds.has('sql') ? 'sql' : kinds.has('test') ? 'test_only' : 'config' };
}

/** Thân PR ⇒ trạng thái biên nhận. replay: hàm kiểm một biên nhận ⇒ 'REPLAYED' | khác. */
export function receiptState(body, replay = replayReceipt) {
  const text = String(body ?? '').replace(/<!--[\s\S]*?-->/g, '');
  if (parseReceipts(text).some((r) => replay(r).status === 'REPLAYED')) return 'replayed';
  const m = /Tra th[ưu] vi[ệe]n[ \t]*(?:\*\*)?[ \t]*:[ \t]*(?:\*\*)?([^\r\n]*(?:\r?\n[ \t]+[^\r\n]+)*)/i.exec(text); // gồm cả các dòng thụt vào ngay dưới
  if (!m) return 'missing';
  const v = m[1].replace(/[`*_\s.…<>-]/g, '');
  if (!v) return 'blank';
  return /^(kh[ôo]ng ?[áa]p ?d[ụu]ng|n\/?a\b)/i.test(m[1].trim().replace(/^[`*_]+/, '')) ? 'na' : 'declared';
}

const zero = (keys) => Object.fromEntries(keys.map((k) => [k, 0]));
const tally = (rows, key, keys) => rows.reduce((o, r) => ({ ...o, [r[key]]: o[r[key]] + 1 }), zero(keys));
/** Số tổng hợp từ từng dòng; mẫu số 0 ⇒ null, không phải 0 %. */
export function summarize(rows) {
  const side = (list) => {
    const el = list.filter((r) => r.class === 'eligible');
    return { total: list.length, by_class: tally(list, 'class', CLASSES), eligible_receipts: tally(el, 'receipt', RECEIPTS), discovery_coverage: el.length ? { numerator: el.filter((r) => r.receipt === 'replayed').length, denominator: el.length } : null };
  };
  return { all: side(rows), owner: side(rows.filter((r) => r.role === 'owner')), contributor: side(rows.filter((r) => r.role === 'contributor')), bot: side(rows.filter((r) => r.role === 'bot')) };
}

export function checkCohort(d) {
  const e = [];
  if (d.schema_version !== SCHEMA) e.push(`schema_version phải là ${SCHEMA}`);
  const seen = new Set();
  for (const r of d.rows ?? []) {
    if (!Number.isInteger(r.pr) || seen.has(r.pr)) e.push(`PR ${r.pr} trùng hoặc sai`);
    seen.add(r.pr);
    if (!CLASSES.includes(r.class) || !RECEIPTS.includes(r.receipt) || !ROLES.includes(r.role) || !/^[0-9a-f]{40}$/.test(r.merge_sha ?? '')) e.push(`PR ${r.pr}: trường sai khuôn`);
    if (Object.keys(r).some((k) => !['pr', 'merged_at', 'merge_sha', 'base', 'role', 'files', 'class', 'reason', 'receipt', 'body_sha256'].includes(k))) e.push(`PR ${r.pr}: có trường ngoài danh sách (không lưu tên, tiêu đề, thân PR)`);
  }
  if (JSON.stringify(summarize(d.rows ?? [])) !== JSON.stringify(d.summary)) e.push('summary không khớp từng dòng');
  return e;
}

async function fetchCohort({ repo, n, until, since = null }) {
  const early = since && new Date(Date.parse(since) - 60 * 864e5).toISOString(); // PR mở trước mốc vẫn có thể merge sau mốc: xem lùi 60 ngày
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'pr-cohort', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) };
  const api = async (p) => { const r = await fetch(`https://api.github.com/repos/${repo}${p}`, { headers }); if (!r.ok) throw new Error(`GET ${p} → ${r.status}`); return r.json(); };
  // Sắp theo số PR (bất biến). KHÔNG theo `updated`: một bình luận mới làm đổi trang ⇒ chạy lại ra tập khác. Lấy dư một trang rồi cắt theo merged_at.
  const merged = []; let done = false;
  for (let page = 1; !done && page <= 30; page++) {
    const list = await api(`/pulls?state=closed&sort=created&direction=desc&per_page=100&page=${page}`);
    merged.push(...list.filter((p) => p.merged_at && p.merged_at <= until && (!since || p.merged_at > since)));
    done = list.length < 100 || (since ? list.at(-1).created_at < early : merged.length >= n + 100);
  }
  merged.sort((a, b) => (a.merged_at < b.merged_at ? 1 : a.merged_at > b.merged_at ? -1 : b.number - a.number));
  const rows = [];
  for (const p of merged.slice(0, n)) {
    const files = [];
    for (let page = 1; page <= 30; page++) { const l = await api(`/pulls/${p.number}/files?per_page=100&page=${page}`); files.push(...l); if (l.length < 100) break; }
    const c = classify(files);
    rows.push({
      pr: p.number, merged_at: p.merged_at, merge_sha: p.merge_commit_sha, base: p.base.ref,
      role: p.user.type === 'Bot' ? 'bot' : p.user.login === repo.split('/')[0] ? 'owner' : 'contributor',
      files: files.length, class: c.class, reason: c.reason, receipt: receiptState(p.body), body_sha256: sha(p.body ?? ''),
    });
  }
  return { schema_version: SCHEMA, repo, ...(since ? { since } : {}), until, requested: n, rules: 'PHASE-007 · 10 §3', summary: summarize(rows), rows };
}

/** Diff của nhánh ⇒ danh sách tệp cùng khuôn GitHub (filename, status, patch). */
export function diffFiles(text) {
  return text.split(/^diff --git /m).slice(1).map((c) => ({
    filename: /^\+\+\+ b\/(.+?)\r?$/m.exec(c)?.[1] ?? /^a\/(.+?) b\//.exec(c)[1],
    status: /^new file mode/m.test(c) ? 'added' : /^deleted file mode/m.test(c) ? 'removed' : 'modified', patch: c.slice(Math.max(0, c.indexOf('\n@@'))),
  }));
}
/** Câu nhắc cho người mở PR, '' khi không cần. Không bao giờ chặn (Q-MAT-3). */
export function reminder(cls, receipt) {
  if (cls.class !== 'eligible' || receipt === 'replayed') return '';
  return `NHẮC (không chặn): nhánh này thêm mã dùng lại được nhưng PR chưa có biên nhận tra thư viện chạy lại được (${receipt}).\n  node ../bizcity-platform/tools/library-agent.mjs search "<ý định>" --release <bản ghim> --receipt\n  Dán dòng in ra vào mục "Tra thư viện". Không thấy cũng dán.`;
}

const frac = (x) => (x ? `${x.numerator} / ${x.denominator}` : 'UNKNOWN (không có PR đủ điều kiện)');
export function report(list) {
  const o = ['| Repo | Nhóm | PR | Đủ điều kiện | Chưa rõ | Không áp dụng | Thiếu trường | Để trống | Không áp dụng (tự ghi) | Tự khai | Chạy lại được | Độ phủ tra cứu (CA01) |', '|---|---|---|---|---|---|---|---|---|---|---|---|'];
  for (const d of list) for (const [k, l] of [['owner', 'chủ'], ['contributor', 'người đóng góp'], ['bot', 'bot']]) {
    const s = d.summary[k]; if (!s.total) continue;
    const q = s.eligible_receipts;
    o.push(`| ${d.repo.split('/')[1]} | ${l} | ${s.total} | ${s.by_class.eligible} | ${s.by_class.unknown} | ${s.by_class.not_applicable} | ${q.missing} | ${q.blank} | ${q.na} | ${q.declared} | ${q.replayed} | ${frac(s.discovery_coverage)} |`);
  }
  return o.join('\n');
}

// ── tự kiểm ──
const F = (filename, status = 'modified', patch = '+ a = 1;') => ({ filename, status, patch });
const yes = () => ({ status: 'REPLAYED' }); const no = () => ({ status: 'DIFFERS' });
const LINE = `thu-vien open-silk@1.0.0 bol_search@2 sha256:${'a'.repeat(12)} q="làm tròn tiền" => p#x`;
const VEC = [
  ['tài liệu', classify([F('docs/a.md'), F('CHANGELOG.md')]).class, 'not_applicable'],
  ['PR rỗng', classify([]).class, 'not_applicable'],
  ['tệp mã mới', classify([F('a/b.ts', 'added')]).class, 'eligible'],
  ['symbol mới trong tệp cũ', classify([F('a/b.ts', 'modified', '@@\n+export function x() {')]).class, 'eligible'],
  ['action mới', classify([F('a/b.ts', 'modified', '@@\n+  defineAction({')]).class, 'eligible'],
  ['sửa mã cũ: không tự miễn', classify([F('a/b.ts')]).class, 'unknown'],
  ['patch quá lớn: không đoán', classify([{ filename: 'a/b.ts', status: 'modified' }]).reason, 'patch_unavailable'],
  ['bỏ symbol không phải symbol mới', classify([F('a/b.ts', 'modified', '@@\n-export function x() {')]).class, 'unknown'],
  ['chỉ test', classify([F('test/a.test.ts', 'added')]).reason, 'test_only'],
  ['migration', classify([F('db/1.sql', 'added')]).reason, 'sql'],
  ['thiếu trường', receiptState('xong', yes), 'missing'],
  ['mẫu để trống', receiptState('- Tra thư viện: <!-- câu tra -->\n- Tài sản đổi: x', yes), 'blank'],
  ['ghi ở dòng thụt dưới', receiptState('- Tra thư viện:\n  - đã tra round', yes), 'declared'],
  ['chấm lửng', receiptState('- Tra thư viện: …', yes), 'blank'],
  ['không áp dụng', receiptState('- Tra thư viện: không áp dụng — sửa chữ', yes), 'na'],
  ['tự khai', receiptState('- **Tra thư viện:** đã tra round, bản 0.8', yes), 'declared'],
  ['máy sinh, chạy lại đúng', receiptState(`- Tra thư viện:\n${LINE}`, yes), 'replayed'],
  ['máy sinh nhưng chạy lại khác', receiptState(`- Tra thư viện: ${LINE}`, no), 'declared'],
  ['biên nhận trong chú thích không tính', receiptState(`<!-- ${LINE} -->`, yes), 'missing'],
  ['diff: tệp mới', classify(diffFiles('diff --git a/x.ts b/x.ts\nnew file mode 100644\n--- /dev/null\n+++ b/x.ts\n@@ -0,0 +1 @@\n+a')).reason, 'new_code_file'],
  ['diff: hai tệp, chỉ tài liệu', classify(diffFiles('diff --git a/a.md b/a.md\n--- a/a.md\n+++ b/a.md\n@@ -1 +1 @@\n-a\n+b\ndiff --git a/b.md b/b.md\n--- a/b.md\n+++ b/b.md\n@@ -1 +1 @@\n-a\n+b')).reason, 'docs_only'],
  ['có biên nhận thì không nhắc', reminder({ class: 'eligible' }, 'replayed'), ''],
  ['chưa rõ thì không nhắc', reminder({ class: 'unknown' }, 'missing'), ''],
  ['đủ điều kiện, thiếu thì nhắc', /^NHẮC \(không chặn\)/.test(reminder({ class: 'eligible' }, 'blank')), true],
  ['mẫu số 0 ⇒ null', summarize([]).all.discovery_coverage, null],
];
function selfTest() {
  const bad = VEC.filter(([, a, b]) => a !== b).map(([n, a, b]) => `${n}: ${a} ≠ ${b}`);
  const row = { pr: 1, merged_at: 'x', merge_sha: 'a'.repeat(40), base: 'main', role: 'owner', files: 1, class: 'eligible', reason: 'x', receipt: 'missing', body_sha256: 'x' };
  const ok = { schema_version: SCHEMA, rows: [row], summary: summarize([row]) };
  if (checkCohort(ok).length) bad.push('tập đúng phải đạt');
  const evil = { 'tổng thổi phồng': { ...ok, summary: summarize([{ ...row, receipt: 'replayed' }]) }, 'PR đếm hai lần': { ...ok, rows: [row, row], summary: summarize([row, row]) }, 'lưu tên người': { ...ok, rows: [{ ...row, author: 'a' }] }, 'loại lạ': { ...ok, rows: [{ ...row, class: 'ok' }] } };
  for (const [k, d] of Object.entries(evil)) if (!checkCohort(d).length) bad.push(`phải bị bắt: ${k}`);
  for (const b of bad) console.error(`  ✘ ${b}`);
  console.log(`SC-MAT-0 pr-cohort --self-test: ${VEC.length} vector, ${Object.keys(evil).length} ca giả — ${bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
  return bad.length ? 1 : 0;
}

async function main(argv) {
  const opt = (k) => { const i = argv.indexOf(`--${k}`); return i < 0 ? undefined : argv[i + 1]; };
  const files = argv.slice(1).filter((x) => x.endsWith('.json')); const load = () => files.map((f) => JSON.parse(readFileSync(f, 'utf8')));
  if (argv[0] === '--self-test') return selfTest();
  if (argv[0] === 'fetch' && opt('repo') && opt('out')) {
    const d = await fetchCohort({ repo: opt('repo'), n: Number(opt('n') ?? 50), since: opt('since'), until: opt('until') ?? new Date().toISOString().replace(/\.\d+Z$/, 'Z') });
    const { rows, ...head } = d; writeFileSync(opt('out'), `${JSON.stringify(head, null, 1).slice(0, -2)},\n "rows": [\n${rows.map((r) => `  ${JSON.stringify(r)}`).join(',\n')}\n ]\n}\n`);
    console.log(report([d])); return 0;
  }
  if (argv[0] === 'branch') {
    const cwd = opt('repo') ?? '.'; const base = opt('base') ?? 'origin/main';
    let diff; try { diff = execFileSync('git', ['diff', '--no-ext-diff', '--no-renames', `${base}...HEAD`], { cwd, encoding: 'utf8', maxBuffer: 256 << 20 }); } catch { console.log(`BỎ QUA: không đọc được diff với ${base}`); return 0; }
    const c = classify(diffFiles(diff)); const r = receiptState(opt('body') ? readFileSync(opt('body'), 'utf8') : '');
    console.log(reminder(c, r) || `Không cần nhắc: ${c.class} (${c.reason}), biên nhận ${r}`); return 0;
  }
  if (argv[0] === 'report' && files.length) { console.log(report(load())); return 0; }
  if (argv[0] === 'check' && files.length) {
    let n = 0; load().forEach((d, i) => { for (const e of checkCohort(d)) { n++; console.error(`  ✘ ${files[i]}: ${e}`); } });
    console.log(`SC-MAT-1 tập PR (${files.length} tệp): ${n ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); return n ? 1 : 0;
  }
  console.error('lệnh: fetch | report | check | --self-test (xem đầu tệp)'); return 2;
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/pr-cohort.mjs')) process.exitCode = await main(process.argv.slice(2));
