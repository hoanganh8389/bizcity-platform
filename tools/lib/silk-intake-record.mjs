// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-16 01:24 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b — ghi bằng chứng Native Intake không phải viết tay:
//   `intake start` tra Silk (find, dupes, thư viện) TRƯỚC khi viết mã và ghi biên nhận docs/silk/intake/<task>.json — contributor commit nó trước commit mã;
//   `intake report` dựng native-intake-report.json từ Git (thứ tự commit là thứ tự thật: biên nhận phải là tổ tiên của commit mã đầu tiên), silk.gate, silk.check, reconcile.
//   Không gọi mạng, không ghi sổ bằng chứng (lượt acceptance do bộ ghi sổ của OpenSilk lưu), không tự commit.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { buildIndex, check, find, parse, reconcile } from '../silk.mjs';
import { gate } from './silk-gate.mjs';
import { contentOf } from './silk-content.mjs';
import { similarSilks } from './silk-ledger.mjs';
import { findLibrary, ownRepo } from './silk-library.mjs';
import { REPORT_SCHEMA } from './silk-intake-gate.mjs';
import { handAuthored, silkNew } from './silk-new.mjs'; // [2026-12-16 02:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-AT-20

export const START_SCHEMA = 'bizcity_native_intake_start@1';
const DECISIONS = ['CREATE', 'EVOLVE', 'REUSE', 'NO-OP'];
const TASK_RE = /^[A-Za-z0-9][\w.-]{0,79}$/;
const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const tryGit = (repo, args) => { try { return git(repo, args); } catch { return null; } };
const digest = (v) => 'sha256:' + createHash('sha256').update(JSON.stringify(v)).digest('hex');
export const receiptPath = (task, dir = 'docs/silk') => `${dir}/intake/${task}.json`;
// [2027-01-01 06:19 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK-LANES — phần lane của biên nhận mở việc: cha phải có biên nhận trong cây làm việc; tổ tiên = tổ tiên của cha + cha; không vòng
const LANE_TEXT = /^[A-Za-z0-9][\w.:@/-]{0,79}$/;
function laneOf(repo, task, { parent, lane, owner, module, dir }) {
  if (!parent && !lane && !owner && !module) return null;
  for (const [k, v] of Object.entries({ parent, lane, owner, module })) if (v && !LANE_TEXT.test(String(v))) throw new Error(`--${k} không hợp lệ`);
  let ancestry = [];
  if (parent) {
    if (!TASK_RE.test(String(parent))) throw new Error('--parent phải là mã việc (chữ, số, . _ -)');
    let p = null; try { p = JSON.parse(readFileSync(join(repo, receiptPath(parent, dir)), 'utf8')); } catch { p = null; }
    if (!p || p.schema_version !== START_SCHEMA || p.task_id !== parent) throw new Error(`PARENT_NOT_FOUND: chưa có biên nhận mở việc cha ${parent} (${receiptPath(parent, dir)}) — mở việc cha trước`);
    ancestry = [...(Array.isArray(p.lane?.ancestry) ? p.lane.ancestry : []), parent];
    if (ancestry.includes(task)) throw new Error(`việc ${task} đã là tổ tiên của chính nó`);
  }
  return { parent_task_id: parent ?? null, ancestry, ...(lane ? { lane } : {}), ...(owner ? { owner } : {}), ...(module ? { module } : {}) };
}

/** Tra trước mã. Ghi biên nhận (không commit). Trả { path, receipt }. */
export function intakeStart(repo, { task, ref, target, query, decision, ids = [], assets = [], dir = 'docs/silk', library = null, now = new Date().toISOString(), parent = null, lane = null, owner = null, module = null } = {}) {
  if (!TASK_RE.test(String(task))) throw new Error('--task phải là mã việc (chữ, số, . _ -)');
  if (!ref || !target || !query) throw new Error('cần --ref (mã việc / phiếu), --target (nhánh đích), --query (ý định)');
  if (!DECISIONS.includes(decision)) throw new Error(`--decision phải là ${DECISIONS.join(' | ')}`);
  const base = tryGit(repo, ['rev-parse', 'HEAD'])?.trim();
  if (!base) throw new Error('không đọc được HEAD — chạy trong repo app');
  const index = buildIndex(repo, dir);
  const hits = find(index, query).map((h) => h.id);
  const dupes = similarSilks(index.items, query).map((h) => h.id);
  const discovery = [
    { op: 'silk.find', query, status: hits.length ? 'OK' : 'NOT_FOUND', ids: hits, result_digest: digest(hits), at: now },
    { op: 'silk.dupes', query, status: dupes.length ? 'DUPLICATES' : 'OK', ids: dupes, result_digest: digest(dupes), at: now },
  ];
  // [2026-12-27 09:38 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 G10 — luôn tra thư viện đã ký, kể cả khi sợi của mình đã khớp: trước đây chỉ tra khi không có kết quả tại chỗ, nên app có sợi riêng (open-kiot retail.line-money) không bao giờ thấy sợi gốc ở repo khác (open-ketoan sales.pos-line-money) ⇒ Less Rediscovery không xảy ra, M4 xuyên repo không có đường vào. Có cả hai ⇒ ALSO_IN_LIBRARY
  if (library) { const lib = findLibrary(library, query, ownRepo(repo)).map((h) => `${h.repo}:${h.id}`); discovery.push({ op: 'library.search', query, status: lib.length ? (hits.length ? 'ALSO_IN_LIBRARY' : 'LIBRARY_ONLY') : 'NOT_FOUND', ids: lib, result_digest: digest(lib), at: now }); }
  // [2026-12-17 09:26 AM Johnny Chu - Chu Hoàng Anh] ONE-SILK B — quyết định đầu theo từng tài sản (Business / Trust Silk); khoá thêm, vắng khi không khai: biên nhận cũ giữ nguyên từng byte
  // [2027-01-01 06:19 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK-LANES — việc con: cha + tổ tiên (L-401); khoá thêm, vắng khi không khai (không cha = việc gốc; biên nhận cũ giữ nguyên từng byte)
  const laneRec = laneOf(repo, task, { parent, lane, owner, module, dir });
  const receipt = { schema_version: START_SCHEMA, task_id: task, ref, target_branch: target, base_sha: base, discovery, initial_decision: { decision, ids }, ...(assets.length ? { asset_decisions: assets } : {}), ...(laneRec ? { lane: laneRec } : {}) };
  const path = receiptPath(task, dir);
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), JSON.stringify(receipt, null, 2) + '\n');
  return { path, receipt };
}

function commitsBetween(repo, base, head) {
  return (tryGit(repo, ['log', '--reverse', '--format=%H %cI', `${base}..${head}`]) ?? '').split('\n').filter(Boolean).map((l) => { const [sha, at] = l.split(' '); return { sha, at }; });
}

/** Dựng báo cáo một việc từ Git + công cụ Silk. HEAD của cây làm việc phải đúng `head` (silk.check đọc cây làm việc). */
export function intakeReport(repo, o = {}) {
  // [2026-12-26 11:05 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 G9 — `library` (mục thư viện đã ký, như silk.gate): REUSE xuyên repo giải được mới vào báo cáo
  const { task, base, head, pr, contributor, attribution = 'pr-author', mode, runs = [], compare, required_skipped = [], review = [], manual, body = '', rules_used = [], profile_digest = 'unknown', agent = 'unknown', platform_commit = 'unknown', dir = 'docs/silk', library = null } = o;
  for (const [k, v] of Object.entries({ task, base, head, pr, contributor, mode, compare })) if (v === undefined || v === null || v === '') throw new Error(`thiếu --${k}`);
  if (!manual || !['routine_silk_authoring', 'approvals', 'clarifications'].every((k) => Number.isInteger(manual[k]) && manual[k] >= 0)) throw new Error('thiếu --manual <viết sợi tay>,<lần duyệt>,<lần hỏi lại> (khai thật, kể cả 0)');
  const headSha = tryGit(repo, ['rev-parse', `${head}^{commit}`])?.trim(), baseSha = tryGit(repo, ['rev-parse', `${base}^{commit}`])?.trim();
  if (!headSha || !baseSha) throw new Error('không đọc được base / head');
  if (tryGit(repo, ['rev-parse', 'HEAD'])?.trim() !== headSha) throw new Error('cây làm việc phải đứng ở --head (silk.check đọc cây làm việc)');
  const from = tryGit(repo, ['merge-base', baseSha, headSha])?.trim();
  const commits = commitsBetween(repo, from, headSha);
  const files = (sha) => (tryGit(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', sha]) ?? '').split('\n').filter(Boolean);
  const isCode = (p) => !p.startsWith(`${dir}/`) && !p.endsWith('.md');
  const code = commits.find((c) => files(c.sha).some(isCode)) ?? null;
  // Biên nhận: commit đầu tiên thêm docs/silk/intake/<task>.json; chỉ tính khi là tổ tiên thật của commit mã đầu tiên và khác commit đó
  const rp = receiptPath(task, dir);
  const added = (tryGit(repo, ['log', '--reverse', '--diff-filter=A', '--format=%H %cI', `${from}..${headSha}`, '--', rp]) ?? '').split('\n').filter(Boolean)[0]?.split(' ');
  let rec = null; try { rec = added ? JSON.parse(git(repo, ['show', `${added[0]}:${rp}`])) : null; } catch { rec = null; }
  if (rec && (rec.schema_version !== START_SCHEMA || rec.task_id !== task)) rec = null;
  const precode = !!(rec && code && added[0] !== code.sha && tryGit(repo, ['merge-base', '--is-ancestor', added[0], code.sha]) !== null);
  const recAt = precode ? added[1] : (code?.at ?? added?.[1] ?? new Date(0).toISOString());
  const discovery = (rec?.discovery ?? []).map((d) => ({ op: d.op, query: d.query, status: d.status, ids: d.ids, result_digest: d.result_digest, at: precode ? added[1] : (code?.at ?? recAt) }));
  const initial = rec?.initial_decision ?? { decision: 'NO-OP', ids: [] };
  // Quyết định cuối: sợi thêm / sửa trong diff trước, rồi dòng Silk: đã khai
  const g = gate(repo, { base: baseSha, head: headSha, body, dir, library });
  const pick = g.decisions.find((d) => d.from === 'diff') ?? g.decisions[0] ?? null;
  const final = pick ? { decision: pick.decision === 'ID' ? 'REUSE' : pick.decision, ids: pick.ids, reason: pick.reason || `${pick.decision} ${pick.ids.join(', ')}`.trim() } : { decision: initial.decision, ids: initial.ids, reason: '' };
  if (final.decision !== initial.decision) final.changed_reason = o.changed_reason || '';
  if (!final.changed_reason) delete final.changed_reason;
  const at = (ref, id) => { const s = parse(tryGit(repo, ['show', `${ref}:${dir}/${id}.silk.md`]) ?? ''); return s ? { meta: s.meta, rules: contentOf(s.meta, s.body).rules } : null; };
  const silks = g.decisions.filter((d) => d.decision !== 'NO-OP').flatMap((d) => d.ids).filter((id) => !id.includes(':')).map((id) => {
    const a = at(from, id), b = at(headSha, id);
    const before = new Map((a?.rules ?? []).map((r) => [r.id, `${r.type}|${r.text}|${r.sources.join(',')}`]));
    const changed = (b?.rules ?? []).filter((r) => before.get(r.id) !== `${r.type}|${r.text}|${r.sources.join(',')}`).map((r) => r.id);
    for (const id2 of before.keys()) if (!(b?.rules ?? []).some((r) => r.id === id2)) changed.push(id2);
    return { ref: `${b?.meta.repo ?? a?.meta.repo ?? ''}:${id}`, version: String(b?.meta.version ?? ''), before_version: a ? String(a.meta.version ?? '') : null, rules_changed: [...new Set(changed)].sort(), rules_used: final.decision === 'REUSE' ? [...rules_used].sort() : [] };
  });
  // [2026-12-26 11:05 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 G9 — REUSE xuyên repo (`owner/repo:id@x.y.z R01`) vào `knowledge.silks` với version + quy tắc đã khai (trước đây bị lọc bỏ ⇒ M4 xuyên repo không bao giờ "proven"); không ghim version ⇒ version rỗng, không được tính
  const cross = [...new Map(g.decisions.filter((d) => d.decision === 'REUSE').flatMap((d) => d.ids.filter((id) => id.includes(':')).map((id) => [id, { ref: id, version: String(d.versions?.[id] ?? ''), before_version: null, rules_changed: [], rules_used: [...new Set(d.rules ?? [])].sort() }]))).values()];
  const findings = check(repo, dir).findings;
  const order = ['FRESH', 'REPIN', 'REVIEW'];
  const ids = silks.map((s) => s.ref.split(':').pop());
  const verdicts = ids.flatMap((id) => (tryGit(repo, ['cat-file', '-e', `${headSha}:${dir}/${id}.silk.md`]) === null ? [] : reconcile(repo, headSha, dir, id).items.map((x) => x.verdict)));
  const dupes = rec?.discovery?.find((d) => d.op === 'silk.dupes');
  // [2026-12-16 02:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-AT-20 — sợi mới không do `silk new` dựng (thiếu biên nhận / lần commit đầu khác băm) ⇒ viết tay; khai thấp hơn cũng không che được
  const created = silks.filter((x) => x.before_version === null).map((x) => x.ref.split(':').pop());
  const byHand = created.length ? handAuthored(repo, { task, from, head: headSha, ids: created, dir }).length : 0;
  const manualOut = { ...manual, routine_silk_authoring: Math.max(manual.routine_silk_authoring, byHand) };
  return {
    schema_version: REPORT_SCHEMA,
    task: { task_id: task, repo: ownRepo(repo) ?? 'unknown/unknown', ref: rec?.ref ?? o.ref ?? task, pr: Number(pr), target_branch: rec?.target_branch ?? o.target ?? 'unknown', base_sha: from, reviewed_head_sha: headSha, contributor, attribution, mode },
    environment: { platform_commit, profile_digest, instructions_digest: existsSync(join(repo, 'AGENTS.md')) ? 'sha256:' + createHash('sha256').update(readFileSync(join(repo, 'AGENTS.md'))).digest('hex') : 'unknown', agent },
    discovery,
    initial_decision: { decision: initial.decision, ids: initial.ids, at: recAt, recorded_in: added?.[0] ?? '0'.repeat(40), ancestor_of_code: precode },
    first_code: { commit: code?.sha ?? headSha, at: code?.at ?? recAt },
    final_decision: final,
    knowledge: { silks: [...silks, ...cross], gate: { state: g.status, rules_touched: g.rules_touched.flatMap((r) => r.rules.map((x) => `${r.id} ${x}`)) }, check_findings: findings.length, reconcile: verdicts.length ? order[Math.max(...verdicts.map((v) => order.indexOf(v)))] ?? 'UNKNOWN' : 'NOT_APPLICABLE', duplicates: !dupes ? 'UNKNOWN' : dupes.ids.length ? 'DUPLICATES' : 'NONE', unresolved_required: findings.filter((f) => /^SILK-[67]$/.test(f.code)).length },
    tests: { runs, compare, required_skipped },
    review,
    manual: manualOut,
    safety: { published: o.published === true, production_write: o.production_write === true },
  };
}

// [2026-12-16 01:24 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b — đi trọn: start → commit biên nhận → commit mã → sửa sợi → report → intake-gate chấm
export function intakeRecordSelfTest(want, { evaluateTask, SCHEMA }) {
  const dir = mkdtempSync(join(tmpdir(), 'silk-rec-')), led = mkdtempSync(join(tmpdir(), 'silk-rec-led-'));
  try {
    const run = (...a) => git(dir, a);
    const put = (f, t) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t); };
    run('init', '-q'); run('config', 'user.email', 't@example.invalid'); run('config', 'user.name', 't'); run('config', 'core.autocrlf', 'false'); run('remote', 'add', 'origin', 'https://github.com/o/r.git');
    put('README.md', 'x\n'); put('src/a.ts', 'export function canChange() { return 1; }\n'); run('add', '-A'); run('commit', '-qm', 'base');
    const sha0 = run('rev-parse', 'HEAD').trim();
    const doc = (commit, v, text) => `---\nsilk: ${SCHEMA}\nid: inventory.transfer-request\ntitle: Đề nghị điều chuyển\nintent: cửa hàng xin chuyển hàng\nversion: ${v}\nlanguage: vi\nrepo: o/r\ncommit: ${commit}\nupdated: 2026-12-16\norigin: native\nspec: decided\nimplementation: implemented\nverification: reported\nacceptance: pending\nsharing: repo\n---\n\n## Ý định\nx\n\n## Quy tắc hiện hành\n\n| ID | Quy tắc | Nguồn |\n|---|---|---|\n| R01 | ${text} | \`src/a.ts#canChange\` |\n\n## Nguồn\n- \`src/\`\n`;
    put('docs/silk/inventory.transfer-request.silk.md', doc(sha0, '0.1.0', 'chỉ sửa khi chờ duyệt')); run('add', '-A'); run('commit', '-qm', 'silk'); run('branch', 'base');
    const flow = (name, order) => {
      run('checkout', '-q', '-B', name, 'base');
      const start = () => intakeStart(dir, { task: name, ref: `NT-${name}`, target: 'dev', query: 'cửa hàng xin chuyển hàng', decision: 'EVOLVE', ids: ['inventory.transfer-request'] });
      const codeEdit = () => put('src/a.ts', `export function canChange() { return 2; } // ${name}\n`);
      if (order === 'start-first') { start(); run('add', '-A'); run('commit', '-qm', 'intake'); codeEdit(); run('add', '-A'); run('commit', '-qm', 'code'); }
      if (order === 'same-commit') { start(); codeEdit(); run('add', '-A'); run('commit', '-qm', 'intake + code'); }
      if (order === 'start-after') { codeEdit(); run('add', '-A'); run('commit', '-qm', 'code'); start(); run('add', '-A'); run('commit', '-qm', 'intake'); }
      if (order === 'no-start') { codeEdit(); run('add', '-A'); run('commit', '-qm', 'code'); }
      const code = run('log', '-1', '--format=%H', '--', 'src/a.ts').trim();
      put('docs/silk/inventory.transfer-request.silk.md', doc(code, '0.2.0', 'chỉ sửa khi chờ duyệt hoặc đã trả lại')); run('add', '-A'); run('commit', '-qm', 'silk\n\nSilk: EVOLVE inventory.transfer-request');
      return run('rev-parse', 'HEAD').trim();
    };
    const ledgerRun = (commit) => {
      const base = JSON.parse(readFileSync(new URL('../../schema/verification-run/vectors/verification-run.vectors.json', import.meta.url), 'utf8')).bases.pass;
      const id = '20261216T010000000Z-' + createHash('sha256').update(commit).digest('hex').slice(0, 16);
      mkdirSync(join(led, 'runs', id), { recursive: true });
      writeFileSync(join(led, 'runs', id, 'manifest.json'), JSON.stringify({ ...structuredClone(base), run_id: id, started_at: '2026-12-16T01:00:00.000Z', finished_at: '2026-12-16T01:00:30.000Z', duration_ms: 30000, source: { ...base.source, commit }, artifacts: [] }));
      return id;
    };
    const rep = (name, head, extra = {}) => intakeReport(dir, { task: name, base: 'base', head, pr: 7, contributor: 'H-Joyy', mode: 'native-contributor', runs: [ledgerRun(head)], compare: 'CLEAR', review: [{ reviewer: 'kiennt', head_sha: head, verdict: 'approve', decision_confirmed: true, rules_meaning_reviewed: true }], manual: { routine_silk_authoring: 0, approvals: 1, clarifications: 0 }, ...extra });
    const task = (name) => ({ task_id: name, repo: 'o/r', ref: `NT-${name}`, kind: 'business', target_branch: 'dev', status: 'eligible' });
    const ev = (name, r) => evaluateTask(task(name), r, { owners: ['hoanganh8389'], ledger: led });
    const h1 = flow('t1', 'start-first'); const r1 = rep('t1', h1); const e1 = ev('t1', r1);
    want('UIU-05b intake: start trước mã ⇒ report dựng từ Git đủ khuôn, EVOLVE đúng bản, việc QUALIFIED', e1.state === 'QUALIFIED' && r1.final_decision.decision === 'EVOLVE' && r1.knowledge.silks[0]?.before_version === '0.1.0' && r1.knowledge.silks[0]?.rules_changed.join() === 'R01' && r1.task.repo === 'o/r');
    // [2026-12-26 11:05 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 G9 — việc EVOLVE sợi của mình + REUSE sợi repo khác (`o/other:shared.money@0.3.0 R02`): báo cáo giữ sợi xuyên repo kèm version + quy tắc, việc vẫn QUALIFIED; không ghim version ⇒ version rỗng (M4 không tính)
    const lib = [{ repo: 'o/other', id: 'shared.money', version: '0.3.0' }], crossOf = (r) => r.knowledge.silks.find((s) => s.ref === 'o/other:shared.money');
    const hx = flow('x1', 'start-first'), rx = rep('x1', hx, { body: 'Silk: REUSE o/other:shared.money@0.3.0 R02', library: lib }), ex = ev('x1', rx);
    want('G9 REUSE xuyên repo có ghim ⇒ knowledge.silks giữ version + quy tắc, EVOLVE sợi riêng vẫn QUALIFIED', crossOf(rx)?.version === '0.3.0' && crossOf(rx)?.rules_used.join() === 'R02' && crossOf(rx)?.before_version === null && ex.state === 'QUALIFIED');
    const ry = rep('x1', hx, { body: 'Silk: REUSE o/other:shared.money R02', library: lib });
    want('G9 REUSE xuyên repo không ghim version ⇒ version rỗng; không nạp thư viện ⇒ không vào báo cáo', crossOf(ry)?.version === '' && !crossOf(rep('x1', hx, { body: 'Silk: REUSE o/other:shared.money@0.3.0 R02' })));
    // [2026-12-27 09:38 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 G10 — sợi tại chỗ đã khớp vẫn phải tra thư viện; không nạp thư viện ⇒ không có dòng library.search (biên nhận cũ giữ nguyên)
    const libRoot = mkdtempSync(join(tmpdir(), 'silk-rec-lib-'));
    try {
      mkdirSync(join(libRoot, 'library', '_silk'), { recursive: true });
      writeFileSync(join(libRoot, 'library', '_silk', 'other.json'), JSON.stringify({ items: [{ id: 'shared.transfer', version: '0.4.0', title: 'Đề nghị điều chuyển', intent: 'cửa hàng xin chuyển hàng', url: `https://github.com/o/other/blob/${'a'.repeat(40)}/docs/silk/shared.transfer.silk.md` }] }));
      run('checkout', '-q', '-B', 'g10', 'base');
      const both = intakeStart(dir, { task: 'g10', ref: 'NT-g10', target: 'dev', query: 'cửa hàng xin chuyển hàng', decision: 'EVOLVE', ids: ['inventory.transfer-request'], library: libRoot }).receipt.discovery;
      const lib = both.find((d) => d.op === 'library.search');
      const none = intakeStart(dir, { task: 'g10', ref: 'NT-g10', target: 'dev', query: 'cửa hàng xin chuyển hàng', decision: 'EVOLVE', ids: ['inventory.transfer-request'] }).receipt.discovery;
      want('G10 sợi tại chỗ khớp vẫn tra thư viện ⇒ library.search ALSO_IN_LIBRARY với sợi repo khác; không nạp thư viện ⇒ không có dòng đó',
        both.find((d) => d.op === 'silk.find')?.ids.includes('inventory.transfer-request') && lib?.status === 'ALSO_IN_LIBRARY' && lib.ids.join() === 'o/other:shared.transfer' && !none.some((d) => d.op === 'library.search'));
      run('checkout', '-q', '--', '.'); run('clean', '-qfd');
    } finally { rmSync(libRoot, { recursive: true, force: true }); }
    const pre = (h, name) => ev(name, rep(name, h)).reasons.some((x) => x.code === 'PRE_CODE_MISSING');
    want('UIU-05b intake: biên nhận cùng commit mã / sau mã / không có ⇒ PRE_CODE_MISSING', pre(flow('t2', 'same-commit'), 't2') && pre(flow('t3', 'start-after'), 't3') && pre(flow('t4', 'no-start'), 't4'));
    want('UIU-05b intake: biên nhận ghi tra cứu thật (find thấy sợi; dupes gần ý định), không tự commit', r1.discovery.some((d) => d.op === 'silk.find' && d.ids.includes('inventory.transfer-request')) && JSON.parse(run('show', `${h1}:docs/silk/intake/t1.json`)).schema_version === START_SCHEMA);
    let thrown = 0;
    try { rep('t1', h1, { manual: undefined }); } catch { thrown++; }
    try { run('checkout', '-q', 'base'); rep('t1', h1); } catch { thrown++; }
    try { intakeStart(dir, { task: '../x', ref: 'a', target: 'dev', query: 'q', decision: 'EVOLVE' }); } catch { thrown++; }
    want('UIU-05b intake: thiếu khai manual / cây không ở head / mã việc lạ ⇒ từ chối, không đoán', thrown === 3);
    // [2026-12-16 02:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-AT-20 — CREATE bằng `silk new` đạt; sợi viết tay / sửa trước lần commit đầu ⇒ MANUAL_AUTHORING dù khai 0
    const create = (name, how) => {
      run('checkout', '-q', '-B', name, 'base');
      intakeStart(dir, { task: name, ref: `NT-${name}`, target: 'dev', query: 'trả nhà cung cấp phần nhận thiếu', decision: 'CREATE' });
      run('add', '-A'); run('commit', '-qm', 'intake');
      put('src/b.ts', `export function returnShort() { return '${name}'; }\n`); run('add', '-A'); run('commit', '-qm', 'code');
      const id = 'purchasing.short-return';
      if (how === 'hand') put(`docs/silk/${id}.silk.md`, doc(run('rev-parse', 'HEAD').trim(), '0.1.0', 'x').replace(/inventory\.transfer-request/g, id).replace('cửa hàng xin chuyển hàng', 'trả nhà cung cấp phần nhận thiếu').replace('Đề nghị điều chuyển', 'Trả phần nhận thiếu').replace('src/a.ts#canChange', 'src/b.ts#returnShort'));
      else {
        silkNew(dir, { id, title: 'Trả phần nhận thiếu', intent: 'trả nhà cung cấp phần nhận thiếu', keywords: ['nhận thiếu'], rules: [{ text: 'chỉ trả phần thiếu đã ghi nhận', sources: ['src/b.ts#returnShort'] }], task: name });
        if (how === 'edited') put(`docs/silk/${id}.silk.md`, readFileSync(join(dir, `docs/silk/${id}.silk.md`), 'utf8').replace('chỉ trả phần thiếu đã ghi nhận', 'chỉ trả phần thiếu đã ghi nhận, viết lại tay'));
      }
      run('add', '-A'); run('commit', '-qm', `silk\n\nSilk: CREATE ${id}`);
      return run('rev-parse', 'HEAD').trim();
    };
    const hc = create('c1', 'tool'); const rc = rep('c1', hc); const ec = ev('c1', rc);
    want('UIU-AT-20 silk new: CREATE dựng bằng lệnh ⇒ sợi mới qua check, không tính viết tay, việc QUALIFIED', ec.state === 'QUALIFIED' && rc.final_decision.decision === 'CREATE' && rc.knowledge.silks[0]?.before_version === null && rc.manual.routine_silk_authoring === 0 && rc.knowledge.check_findings === 0);
    const manualOf = (name, how) => { const h = create(name, how); const r = rep(name, h); return [r.manual.routine_silk_authoring, ev(name, r).reasons.some((x) => x.code === 'MANUAL_AUTHORING')]; };
    want('UIU-AT-20 silk new: sợi CREATE viết tay khai 0 ⇒ bộ ghi nâng lên 1, MANUAL_AUTHORING', manualOf('c2', 'hand').join() === '1,true');
    want('UIU-AT-20 silk new: sửa tay trước lần commit đầu (khác băm biên nhận) ⇒ MANUAL_AUTHORING', manualOf('c3', 'edited').join() === '1,true');
    run('checkout', '-q', 'base');
    let refused = 0;
    const tryNew = (o) => { try { silkNew(dir, { id: 'purchasing.x', title: 'T', intent: 'gom hàng trả lại', rules: [{ text: 'r', sources: ['src/a.ts#canChange'] }], ...o }); } catch { refused++; } };
    tryNew({ id: 'inventory.transfer-request' }); // đã có
    tryNew({ intent: 'cửa hàng xin chuyển hàng' }); // trùng ý định
    tryNew({ rules: [{ text: 'r', sources: ['src/khong-co.ts#x'] }] }); // nguồn không có
    tryNew({ rules: [{ text: 'r', sources: ['src/a.ts#khongCo'] }] }); // symbol không có
    tryNew({ rules: [] }); // không quy tắc
    tryNew({ title: 'a | b' }); // phá bảng
    tryNew({ repo_name: 'khac/repo' }); // [2026-12-16 03:08 PM Johnny Chu - Chu Hoàng Anh] UIU-AT-20 — --repo-name khác remote origin
    want('UIU-AT-20 silk new: id đã có / trùng ý định / nguồn hoặc symbol không có / thiếu quy tắc / chữ phá bảng / --repo-name khác remote ⇒ từ chối, không để lại tệp', refused === 7 && !existsSync(join(dir, 'docs/silk/purchasing.x.silk.md')));
    silkNew(dir, { id: 'purchasing.y', title: 'Giữ chuyển hàng', intent: 'cửa hàng xin chuyển hàng nhưng giữ lại', distinct_from: ['inventory.transfer-request'], rules: [{ text: 'r', sources: ['src/a.ts#canChange'] }] });
    want('UIU-AT-20 silk new: khai --distinct-from ⇒ được tạo, ghi thành related, check sạch', /related: \[inventory\.transfer-request\]/.test(readFileSync(join(dir, 'docs/silk/purchasing.y.silk.md'), 'utf8')) && check(dir).findings.length === 0);
    // [2026-12-16 02:53 PM Johnny Chu - Chu Hoàng Anh] DSG-LEAN — CREATE hồi cứu bằng lệnh giữ origin retrospective; origin lạ bị từ chối
    silkNew(dir, { id: 'purchasing.z', title: 'Hạn trả hàng cũ', intent: 'hạn trả nhà cung cấp đã có từ trước', origin: 'retrospective', contributors: ['gh:kiennt-dev'], from: ['#2014@' + git(dir, ['rev-parse', 'HEAD']).trim()], rules: [{ text: 'r', sources: ['src/a.ts#canChange'] }] });
    let badOrigin = false; try { silkNew(dir, { id: 'purchasing.w', title: 'T', intent: 'hoá đơn đỏ gộp tháng', origin: 'imported', rules: [{ text: 'r', sources: ['src/a.ts#canChange'] }] }); } catch { badOrigin = true; }
    want('DSG-LEAN silk new --origin retrospective: sợi hồi cứu dựng bằng lệnh, check sạch; origin lạ ⇒ từ chối', /\norigin: retrospective\n/.test(readFileSync(join(dir, 'docs/silk/purchasing.z.silk.md'), 'utf8')) && check(dir).findings.length === 0 && badOrigin && !existsSync(join(dir, 'docs/silk/purchasing.w.silk.md')));
    // [2026-12-18 03:46 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-3 — hồi cứu phải ghi công + nguồn gốc; commit lạ / người không dạng gh: bị từ chối
    const z = readFileSync(join(dir, 'docs/silk/purchasing.z.silk.md'), 'utf8');
    let retroRefused = 0; const tryRetro = (o) => { try { silkNew(dir, { id: 'purchasing.v', title: 'Hạn đổi trả cũ', intent: 'phụ cấp ca đêm cho thủ kho tính theo giờ', origin: 'retrospective', rules: [{ text: 'r', sources: ['src/a.ts#canChange'] }], ...o }); } catch { retroRefused++; } };
    tryRetro({}); tryRetro({ contributors: ['gh:a'] }); tryRetro({ contributors: ['kiennt'], from: ['#1'] }); tryRetro({ contributors: ['gh:a'], from: ['@' + 'f'.repeat(40)] }); tryRetro({ contributors: ['gh:a'], from: ['nonsense'] });
    const okRetro = (() => { try { silkNew(dir, { id: 'purchasing.u', title: 'Phụ cấp ca đêm', intent: 'phụ cấp ca đêm cho thủ kho tính theo giờ', origin: 'retrospective', contributors: ['gh:a'], from: ['#7'], rules: [{ text: 'r', sources: ['src/a.ts#canChange'] }] }); return true; } catch { return false; } })();
    want('SCG-3 silk new hồi cứu: ghi contributors + Ghi công + Lịch sử dẫn PR / commit; thiếu người / nguồn gốc, login sai dạng, commit không có ⇒ từ chối', /\ncontributors: \[gh:kiennt-dev\]\n/.test(z) && /## Ghi công\n\n- gh:kiennt-dev — làm ra luật trong [\w.-]+\/[\w.-]+#2014@[0-9a-f]{40}/.test(z) && /## Lịch sử\n\n- .*hồi cứu.*không tính là bằng chứng native/.test(z) && retroRefused === 5 && !existsSync(join(dir, 'docs/silk/purchasing.v.silk.md')) && okRetro);
  } finally { rmSync(dir, { recursive: true, force: true }); rmSync(led, { recursive: true, force: true }); }
}
