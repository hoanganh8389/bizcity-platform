// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-14 05:05 PM Johnny Chu - Chu Hoàng Anh] MAT-12 — Silk Coverage Gate (mức nhắc) và bảng đo tiếp nhận nghiệp vụ: thay đổi chạm nghiệp vụ đã có quyết định Silk chưa.
//   Quyết định suy từ chính diff (thêm sợi = CREATE, sửa sợi = EVOLVE); chỉ REUSE và NO-OP mới cần một dòng `Silk:` trong commit hoặc mô tả PR.
//   Chỉ đọc Git, không gọi mạng, không lập sổ. Cổng đoán theo đường dẫn nên có thể sai: vì vậy mặc định chỉ nhắc.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parse, refsOf } from '../silk.mjs';
import { reconcileSilk } from './silk-reconcile.mjs';

const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const tryGit = (repo, args) => { try { return git(repo, args); } catch { return null; } };
const lines = (s) => (s ?? '').split('\n').filter(Boolean);
const ID = /^(?:[\w.-]+\/[\w.-]+:)?[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/;

// Dấu hiệu nghiệp vụ theo đường dẫn. Giao diện, kiểm thử, cấu hình, tài liệu khác không phải dấu hiệu.
const isTest = (f) => /(^|\/)(tests?|__tests__)\/|\.(test|spec)\.[a-z]+$/.test(f);
const SIGNALS = [
  ['đặc tả', (f) => /(^|\/)BUSINESS-SPEC\.md$/.test(f) || /^docs\/nghiem-thu\/.+\/NT-[^/]+\.md$/.test(f)],
  ['quy tắc domain', (f) => /(^|\/)domain\/.+\.(ts|js|mjs|php)$/.test(f) && !isTest(f)],
];
const SMALL_EDIT = 5;
/** Migration đổi cấu trúc hay ràng buộc; migration chỉ có chú thích thì không tính. */
const changesSchema = (sql) => /\b(CREATE\s+(OR\s+REPLACE\s+)?(TABLE|VIEW|FUNCTION|TRIGGER)|ADD\s+COLUMN|ADD\s+CONSTRAINT|CHECK\s*\()/i.test(sql.replace(/--[^\n]*/g, '').replace(/'(?:[^']|'')*'/g, ''));

/** Đọc các dòng `Silk: …`. Nhận cả cách viết cũ (`Silk: <id>`, `Silk: không — lý do`, `Silk: dùng owner/repo:id`). */
export function parseDecisions(text) {
  const out = [];
  for (const m of String(text ?? '').matchAll(/^[ \t>*-]*\**Silk:\**[ \t]*(.+)$/gim)) {
    const raw = m[1].replace(/<!--.*?-->/g, '').replace(/[`*]/g, '').trim();
    if (!raw) continue;
    const no = /^(NO-?OP|không)(?![\p{L}\d])[\s—–:-]*(.*)$/iu.exec(raw);
    if (no) { out.push({ decision: 'NO-OP', ids: [], reason: no[2].trim() }); continue; }
    const kw = /^(CREATE|EVOLVE|REUSE|dùng)\s+(.+)$/i.exec(raw);
    const ids = (kw ? kw[2] : raw).split(/[\s,·;()]+/).filter((x) => ID.test(x));
    const word = kw?.[1].toUpperCase();
    out.push({ decision: !word ? 'ID' : word === 'DÙNG' ? 'REUSE' : word, ids, reason: '' });
  }
  return out;
}

// Sợi theo mã cây docs/silk: nhiều merge dùng chung một cây, chỉ đọc một lần.
const citedCache = new Map();
function citedAt(repo, ref, dir) {
  const key = `${repo}|${tryGit(repo, ['rev-parse', `${ref}:${dir}`])?.trim() ?? 'none'}`;
  if (!citedCache.has(key)) citedCache.set(key, silkFiles(repo, ref, dir).flatMap((p) => { const s = parse(tryGit(repo, ['show', `${ref}:${p}`]) ?? ''); return s ? refsOf(s.body).map((r) => ({ id: s.meta.id, ref: r.split('#')[0] })) : []; }));
  return citedCache.get(key);
}
const silkFiles = (repo, ref, dir) => lines(tryGit(repo, ['ls-tree', '--name-only', ref, `${dir}/`])).filter((p) => p.endsWith('.silk.md'));

/**
 * Xét thay đổi base...head. status: NOT_BUSINESS | COVERED | MISSING | INVALID | UNKNOWN (không đọc được Git).
 * `body` là mô tả PR nếu có; thông điệp commit luôn được đọc.
 */
export function gate(repo, { base = 'origin/main', head = 'HEAD', body = '', dir = 'docs/silk' } = {}) {
  const from = tryGit(repo, ['merge-base', base, head])?.trim();
  const names = from && tryGit(repo, ['diff', '--name-status', '--no-renames', from, head, '--']);
  if (names === null || names === undefined) return { status: 'UNKNOWN', signals: [], decisions: [], problems: [`không đọc được ${base}...${head}`] };
  const changed = lines(names).map((l) => { const [state, path] = l.split('\t'); return { state, path }; });
  const at = (ref, path) => tryGit(repo, ['show', `${ref}:${path}`]) ?? '';

  const signals = new Map();
  const mark = (path, why) => { if (!signals.has(path)) signals.set(path, why); };
  const cited = citedAt(repo, from, dir);
  for (const { state, path } of changed) {
    if (path.startsWith(`${dir}/`)) continue;
    // Phiếu cũ chỉ sửa vài dòng (đổi trạng thái, giữ chỗ) không phải nghiệp vụ mới
    if (state === 'M' && /^docs\/nghiem-thu\//.test(path) && Number((tryGit(repo, ['diff', '--numstat', from, head, '--', path]) ?? '').split('\t')[0]) <= SMALL_EDIT) continue;
    for (const [why, hit] of SIGNALS) if (hit(path)) mark(path, why);
    const c = isTest(path) ? null : cited.find((x) => (x.ref.endsWith('/') ? path.startsWith(x.ref) : x.ref === path));
    if (c) mark(path, `sợi ${c.id} đang dẫn`);
    if (state === 'A' && /migrations?\/.+\.sql$/.test(path) && changesSchema(at(head, path))) mark(path, 'migration đổi cấu trúc');
  }

  // [2026-12-16 11:51 AM Johnny Chu - Chu Hoàng Anh] MAT-12 — quy tắc bị chạm: đọc như silk reconcile (vùng ký hiệu × diff -U0) trên các sợi dẫn tệp đổi.
  //   Ca thật open-ketoan #1893: mô tả ghi "Silk NO-OP" trong khi diff đổi hàm mà 9 quy tắc của sợi giá bán đang dẫn.
  const state = new Map(changed.map((c) => [c.path, c.state]));
  const view = { changed: (p) => (!state.has(p) ? 'SAME' : state.get(p) === 'D' ? 'GONE' : 'CHANGED'), show: (p) => at(head, p), diff: (p) => tryGit(repo, ['diff', '-U0', from, head, '--', p]) ?? '' };
  const hit = (ref) => (ref.endsWith('/') ? [...state.keys()].some((p) => p.startsWith(ref)) : state.has(ref));
  const rulesTouched = [];
  for (const id of [...new Set(cited.filter((c) => hit(c.ref)).map((c) => c.id))].sort()) {
    const s = parse(at(from, `${dir}/${id}.silk.md`)); if (!s) continue;
    const rules = reconcileSilk(s.meta, s.body, view).rules.filter((r) => r.state === 'review').map((r) => r.id);
    if (rules.length) rulesTouched.push({ id, rules });
  }

  const decisions = []; const problems = []; const warnings = [];
  for (const { state, path } of changed) if (path.startsWith(`${dir}/`) && path.endsWith('.silk.md') && state !== 'D') {
    decisions.push({ decision: state === 'A' ? 'CREATE' : 'EVOLVE', ids: [path.slice(dir.length + 1, -'.silk.md'.length)], from: 'diff' });
  }
  const own = new Set(silkFiles(repo, head, dir).map((p) => p.slice(dir.length + 1, -'.silk.md'.length)));
  const touched = new Set(decisions.flatMap((d) => d.ids));
  const text = `${tryGit(repo, ['log', '--format=%B', `${from}..${head}`]) ?? ''}\n${body}`;
  for (const d of parseDecisions(text)) {
    if (d.decision === 'NO-OP') {
      if (d.reason.length < 8) problems.push('NO-OP phải kèm lý do'); else decisions.push({ ...d, from: 'khai' });
      continue;
    }
    if (!d.ids.length) { problems.push(`dòng "Silk:" ${d.decision} không có Silk ID hợp lệ`); continue; }
    for (const id of d.ids) {
      const local = !id.includes(':');
      if (local && !own.has(id)) problems.push(`không có sợi "${id}" trong ${dir}`);
      else if (['CREATE', 'EVOLVE'].includes(d.decision) && !touched.has(id)) problems.push(`khai ${d.decision} ${id} nhưng thay đổi này không sửa sợi đó`);
      else if (!touched.has(id)) decisions.push({ decision: 'REUSE', ids: [id], from: 'khai' });
    }
  }
  // [2026-12-16 11:51 AM Johnny Chu - Chu Hoàng Anh] MAT-12 — NO-OP mà chạm quy tắc của sợi không được sửa ⇒ nhắc đọc lại (không đổi trạng thái: đổi mã không đổi luật vẫn là NO-OP đúng)
  if (decisions.some((d) => d.decision === 'NO-OP')) for (const r of rulesTouched) if (!touched.has(r.id)) warnings.push(`khai NO-OP nhưng thay đổi chạm ${r.rules.join(', ')} của sợi ${r.id} — luật đổi thì sửa sợi (EVOLVE), không đổi thì ghi rõ trong lý do`);
  // Viết "Silk NO-OP" mà thiếu dấu hai chấm thì máy không đọc được
  if (!decisions.length && /(^|[^\p{L}])Silk\s+(NO-?OP|CREATE|EVOLVE|REUSE)\b/imu.test(text)) warnings.push('có chữ "Silk NO-OP / EVOLVE…" nhưng không đúng dòng máy đọc — viết một dòng riêng: Silk: NO-OP — <lý do> (hoặc Silk: EVOLVE <Silk ID>)');
  const status = problems.length ? 'INVALID' : decisions.length ? 'COVERED' : signals.size ? 'MISSING' : 'NOT_BUSINESS';
  return { status, business: signals.size > 0, signals: [...signals].map(([path, why]) => ({ path, why })), decisions, problems, warnings, rules_touched: rulesTouched };
}

export function gateReport(r) {
  const out = [];
  const what = { COVERED: '✔ đã có quyết định Silk', MISSING: '! chạm nghiệp vụ, chưa có quyết định Silk', INVALID: '! quyết định Silk chưa khớp', NOT_BUSINESS: '· không thấy dấu hiệu nghiệp vụ, không cần Silk', UNKNOWN: '· CHƯA ĐO' }[r.status];
  out.push(`${what}${r.decisions.length ? `: ${[...new Set(r.decisions.map((d) => `${d.decision}${d.ids.length ? ` ${d.ids.join(', ')}` : ` (${d.reason})`}`))].join(' · ')}` : ''}`);
  for (const p of r.problems) out.push(`  ${p}`);
  for (const w of r.warnings ?? []) out.push(`  ! ${w}`);
  if (r.status === 'MISSING') for (const x of r.rules_touched ?? []) out.push(`  quy tắc bị chạm: ${x.id} ${x.rules.join(', ')} — đọc lại, sửa sợi (EVOLVE) nếu luật đổi`);
  if (r.status === 'MISSING') {
    for (const s of r.signals.slice(0, 5)) out.push(`  ${s.path} (${s.why})`);
    if (r.signals.length > 5) out.push(`  … còn ${r.signals.length - 5}`);
    out.push('  agent làm: skills/business-silk-intake ở bizcity-platform; không có tri thức mới thì thêm vào commit "Silk: NO-OP — <lý do>"');
  }
  return out.join('\n');
}

/** Gộp cổng qua các PR đã merge (mỗi merge commit một lượt). Chỉ đọc được thứ nằm trong Git: dòng `Silk:` chỉ có ở mô tả PR thì không thấy. */
export function intake(repo, { ref = 'origin/main', since, dir = 'docs/silk', match = 'Merge pull request', skip = /from [^\s/]+\/((dev|main|master)$|sync\/)/ } = {}) {
  const raw = tryGit(repo, ['log', '--merges', `--grep=${match}`, ...(since ? [`--since=${since}`] : []), '--format=%H%x09%P%x09%s', ref]);
  if (raw === null) return { status: 'UNKNOWN' };
  const sum = { merges: 0, business: 0, covered: 0, invalid: 0, create: 0, evolve: 0, reuse: 0, no_op: 0 };
  const missing = []; const seen = new Set();
  for (const row of lines(raw)) {
    const [sha, parents, subject] = row.split('\t');
    const [p1, p2] = parents.split(' ');
    if (!p2 || skip.test(subject)) continue;
    for (const c of lines(tryGit(repo, ['rev-list', `${p1}..${p2}`]))) seen.add(c);
    const r = gate(repo, { base: p1, head: p2, dir });
    sum.merges++;
    const kinds = new Set(r.decisions.map((d) => d.decision));
    for (const [k, f] of [['CREATE', 'create'], ['EVOLVE', 'evolve'], ['REUSE', 'reuse'], ['NO-OP', 'no_op']]) if (kinds.has(k)) sum[f]++;
    if (!r.business) continue;
    sum.business++;
    if (r.status === 'COVERED') sum.covered++;
    else { if (r.status === 'INVALID') sum.invalid++; missing.push({ commit: sha.slice(0, 9), subject, why: r.signals.slice(0, 3).map((s) => `${s.path} (${s.why})`) }); }
  }
  // Commit nghiệp vụ không nằm trong PR nào ở trên (đẩy thẳng lên nhánh chung): báo riêng, không trộn vào tỉ lệ theo PR
  const direct = { business_commits: 0, covered: 0 };
  for (const c of lines(tryGit(repo, ['rev-list', '--no-merges', ...(since ? [`--since=${since}`] : []), ref]))) {
    if (seen.has(c)) continue;
    const r = gate(repo, { base: `${c}^`, head: c, dir });
    if (r.business) { direct.business_commits++; if (r.status === 'COVERED') direct.covered++; }
  }
  return { status: 'OK', since: since ?? null, ...sum, outside_pr: direct, missing };
}

/** Chất lượng sợi đang có, tính từ tệp: quy tắc có nguồn và trạng thái cao có bằng chứng. `findings` lấy từ check(). */
export function quality(repo, findings, { ref = 'origin/main', dir = 'docs/silk' } = {}) {
  let rules = 0; let claims = 0;
  for (const p of silkFiles(repo, ref, dir)) {
    const s = parse(tryGit(repo, ['show', `${ref}:${p}`]) ?? '');
    if (!s) continue;
    rules += lines(s.body).filter((l) => /^\|\s*R\d{2}\s*\|/.test(l)).length;
    claims += (s.meta.verification === 'run') + (s.meta.acceptance === 'accepted');
  }
  const bad = (code) => findings.filter((f) => code.test(f.code)).length;
  return { rules, rules_without_source: bad(/^SILK-5$/), broken_refs: bad(/^SILK-[67]$/), proof_claims: claims, claims_without_proof: bad(/^SILK-2$/) };
}

export function gateSelfTest(want) {
  const dir = mkdtempSync(join(tmpdir(), 'silk-gate-'));
  try {
    const run = (...a) => git(dir, a);
    const put = (f, t) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t); };
    const on = (name, files, msg = 'x') => {
      run('checkout', '-q', '-B', name, 'base');
      for (const [f, t] of Object.entries(files)) put(f, t);
      run('add', '-A'); run('commit', '-qm', msg);
      return gate(dir, { base: 'base', head: name });
    };
    run('init', '-q'); run('config', 'user.email', 't@example.invalid'); run('config', 'user.name', 't'); run('config', 'core.autocrlf', 'false');
    const silk = (id, v = '1') => `---\nid: ${id}\nversion: ${v}\n---\n\n## Quy tắc hiện hành\n| R01 | x | \`src/gia.ts#a\` |\n`;
    put('src/gia.ts', '1\n'); put('docs/silk/a.one.silk.md', silk('a.one')); run('add', '-A'); run('commit', '-qm', 'base'); run('branch', 'base');
    const rule = { 'modules/x/domain/rules.ts': 'x\n' };
    want('gate: giao diện, chữ, kiểm thử không bị nhắc', on('t1', { 'web/a.css': 'x', 'docs/x.md': 'x', 'modules/x/domain/rules.test.ts': 'x', 'db/migrations/1.sql': "COMMENT ON TABLE a IS 'CREATE TABLE'; -- ADD COLUMN\n" }).status === 'NOT_BUSINESS');
    want('gate: quy tắc domain chưa có quyết định', on('t2', rule).status === 'MISSING');
    want('gate: phiếu nghiệp vụ là dấu hiệu', on('t3', { 'docs/nghiem-thu/kho/NT-KHO-1.md': 'x' }).status === 'MISSING');
    run('checkout', '-q', '-B', 'base2', 'base'); put('docs/nghiem-thu/kho/NT-KHO-1.md', 'a\n'); run('add', '-A'); run('commit', '-qm', 'phiếu');
    put('docs/nghiem-thu/kho/NT-KHO-1.md', 'a\nđạt\n'); run('commit', '-qam', 'trạng thái');
    want('gate: phiếu cũ chỉ đổi trạng thái không bị nhắc', gate(dir, { base: 'base2~1', head: 'base2' }).status === 'NOT_BUSINESS');
    want('gate: tệp sợi đang dẫn là dấu hiệu', on('t4', { 'src/gia.ts': '2\n' }).signals[0]?.why.includes('a.one'));
    want('gate: migration đổi cấu trúc là dấu hiệu', on('t5', { 'db/migrations/2.sql': 'CREATE TABLE a (id int);' }).status === 'MISSING');
    want('gate: thêm sợi là CREATE, không cần khai', on('t6', { ...rule, 'docs/silk/a.two.silk.md': silk('a.two') }).decisions[0]?.decision === 'CREATE');
    want('gate: sửa sợi là EVOLVE', on('t7', { ...rule, 'docs/silk/a.one.silk.md': silk('a.one', '2') }).decisions[0]?.decision === 'EVOLVE');
    want('gate: REUSE sợi có thật', on('t8', rule, 'x\n\nSilk: REUSE a.one').decisions[0]?.decision === 'REUSE');
    want('gate: REUSE sợi không có là INVALID', on('t9', rule, 'x\n\nSilk: REUSE a.khong').status === 'INVALID');
    want('gate: khai CREATE mà không có tệp là INVALID', on('t10', rule, 'x\n\nSilk: CREATE a.one').status === 'INVALID');
    want('gate: NO-OP có lý do', on('t11', rule, 'x\n\nSilk: NO-OP — đổi tên biến, không đổi luật').status === 'COVERED');
    want('gate: NO-OP thiếu lý do', on('t12', rule, 'x\n\nSilk: NO-OP').status === 'INVALID');
    // [2026-12-16 11:51 AM Johnny Chu - Chu Hoàng Anh] MAT-12 — quy tắc bị chạm (ca open-ketoan #1893)
    const code2 = 'export function a(n) {\n  return n + 1;\n}\n\nexport function b(n) {\n  return n;\n}\n';
    const ruled = '---\nid: a.gia\nversion: 1\n---\n\n## Quy tắc hiện hành\n\n| ID | Quy tắc | Nguồn |\n|---|---|---|\n| R01 | cộng một | `src/ma.ts#a` |\n';
    run('checkout', '-q', '-B', 'base3', 'base'); put('src/ma.ts', code2); put('docs/silk/a.gia.silk.md', ruled); run('add', '-A'); run('commit', '-qm', 'sợi');
    const on3 = (name, src, msg) => { run('checkout', '-q', '-B', name, 'base3'); put('src/ma.ts', src); run('add', '-A'); run('commit', '-qm', msg); return gate(dir, { base: 'base3', head: name }); };
    const n1 = on3('t13', code2.replace('n + 1', 'n + 2'), 'x\n\nSilk: NO-OP — chỉ đổi cách viết');
    want('gate: NO-OP mà đổi vùng hàm quy tắc dẫn ⇒ nhắc đúng mã quy tắc, vẫn COVERED', n1.status === 'COVERED' && n1.warnings.some((w) => w.includes('R01') && w.includes('a.gia')));
    const n2 = on3('t14', code2.replace('return n;', 'return n * 1;'), 'x\n\nSilk: NO-OP — chỉ đổi hàm b');
    want('gate: NO-OP đổi hàm khác trong cùng tệp ⇒ không nhắc', n2.status === 'COVERED' && n2.warnings.length === 0 && n2.rules_touched.length === 0);
    const n3 = on3('t15', code2.replace('n + 1', 'n + 2'), 'x\n\nOpenSilk: không đụng lõi. Silk NO-OP.');
    want('gate: chưa có quyết định ⇒ MISSING, báo quy tắc bị chạm và cách viết dòng Silk', n3.status === 'MISSING' && n3.rules_touched[0]?.rules.join() === 'R01' && n3.warnings.some((w) => w.includes('Silk: NO-OP')) && gateReport(n3).includes('quy tắc bị chạm: a.gia R01'));
    want('gate: không đọc được Git là UNKNOWN', gate(dir, { base: 'khong-co' }).status === 'UNKNOWN');
    const d = parseDecisions('- **Silk:** `a.one`\nSilk: không — chỉ giao diện\nSilk: dùng o/r:a.b\nSilk: <!-- điền -->\nSilk Thread là gì');
    want('gate: đọc cách viết cũ, bỏ dòng mẫu trống', d.length === 3 && d[0].ids[0] === 'a.one' && d[1].decision === 'NO-OP' && d[1].reason === 'chỉ giao diện' && d[2].ids[0] === 'o/r:a.b');
    run('checkout', '-q', '-B', 'main', 'base');
    for (const b of ['t1', 't2', 't6', 't9']) { run('checkout', '-q', '-B', `m-${b}`, b); run('checkout', '-q', 'main'); run('merge', '-q', '--no-ff', '-X', 'ours', '-m', `Merge pull request #1 from o/${b}`, b); }
    run('checkout', '-q', '-B', 'dev', 'main'); put('z.css', 'x'); run('add', '-A'); run('commit', '-qm', 'z'); run('checkout', '-q', 'main'); run('merge', '-q', '--no-ff', '-m', 'Merge pull request #2 from o/dev', 'dev');
    const k = intake(dir, { ref: 'main' });
    run('checkout', '-q', 'main'); put('modules/y/domain/r.ts', 'x'); run('add', '-A'); run('commit', '-qm', 'đẩy thẳng');
    want('gate: commit nghiệp vụ ngoài PR được báo riêng', intake(dir, { ref: 'main' }).outside_pr.business_commits === 1);
    want('gate: gộp theo merge, bỏ PR dồn nhánh', k.merges === 4 && k.business === 3 && k.covered === 1 && k.invalid === 1 && k.missing.length === 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
