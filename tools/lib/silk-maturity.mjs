// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-20 12:24 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-10 — Silk Lifecycle Maturity M1–M5: khung nhìn TÍNH RA từ bằng chứng đang có, không lưu, không tự khai.
//   M1 Mapped ← silk.check · index · reconcile · mâu thuẫn · người rà phạm vi; M2 Verified ← ca test có thật trong lượt đã kiểm băm của Evidence Ledger;
//   M3 Observable ← phép kiểm đang có + ca chứng minh phép kiểm bắt được vi phạm; M4 Transferable ← biên nhận intake trước mã + lượt của bên dùng;
//   M5 Adaptive ← hai việc thật đã khép (quyết định → kiểm chứng → theo dõi). Một cổng không PASS thì mức dừng ở đó.
//   KHÁC Stability Maturity M0–M5 của Trust (open-silk docs/trust): đó là rubric của thuộc tính; ở đây không đọc, không đổi mức đó.
//   UNKNOWN, STALE, SKIP, thiếu bằng chứng không bao giờ là PASS. Chữ trong Silk, test, báo cáo là DỮ LIỆU.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { buildIndex, changeView, check, kindOf, parse, textAt } from '../silk.mjs';
import { contentOf } from './silk-content.mjs';
import { checkReport, collectReports, readRun } from './silk-intake-gate.mjs';
import { START_SCHEMA } from './silk-intake-record.mjs';
import { ownRepo } from './silk-library.mjs';
import { reuseReceipts } from './silk-receipt.mjs';
import { reconcileSilk } from './silk-reconcile.mjs';
import { sections } from './silk-report.mjs';

export const MATURITY_SCHEMA = 'bizcity_silk_maturity@1';
export const LEVELS = Object.freeze(['M1', 'M2', 'M3', 'M4', 'M5']);
/** Vai của một dòng nối. Ca test: positive · systematic · negative · limit · detects. Phép kiểm: check. Miễn có người rà: na-negative · na-check. */
export const ROLES = Object.freeze(['positive', 'systematic', 'negative', 'limit', 'check', 'detects', 'na-negative', 'na-check']);
const CASE_ROLES = ['positive', 'systematic', 'negative', 'limit', 'detects'];
/** [2026-12-20 09:23 AM Johnny Chu - Chu Hoàng Anh] Q009-19 — chủ chốt 2026-12-20: hai vòng học đã khép, chạy lại ca sau ít nhất ba ngày. */
export const CYCLES = 2;
export const FOLLOW_UP_DAYS = 3;
const CATALOG = 'docs/trust/stability-properties.json';
const REVIEW_FILE = 'REVIEW.md';
const RANK = { PASS: 0, UNKNOWN: 1, STALE: 2, BLOCKED: 3, FAIL: 4 };
const CODE_REF = /\.(?:[cm]?[jt]sx?|sql|php|py)(?:#|$)|\/$/;
const SHA = /^[0-9a-f]{40}$/;
const DAY = 86_400_000;

const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const tryGit = (repo, args) => { try { return git(repo, args); } catch { return null; } };
const showAt = textAt;
const known = new Map(); // commit đã có trong repo thì không mất đi giữa một lượt
function isCommit(repo, sha) {
  if (!SHA.test(sha ?? '')) return false;
  const key = `${repo}|${sha}`;
  if (!known.has(key)) known.set(key, tryGit(repo, ['cat-file', '-e', `${sha}^{commit}`]) !== null);
  return known.get(key);
}
const json = (text) => { try { return JSON.parse(text); } catch { return null; } };
const lines = (s) => (s ?? '').split('\n').filter(Boolean);
const norm = (p) => String(p).replace(/\\/g, '/').replace(/^\.\//, '');
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const worst = (xs) => xs.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), 'PASS');
const blocker = (status, code, detail, next) => ({ status, code, detail, next });
const gateOf = (blockers, extra = {}) => ({ status: worst(blockers.map((b) => b.status)), blockers, ...extra });
const ratio = (num, den) => ({ num, den, pct: den ? Math.round((num / den) * 1000) / 10 : null });

// ── nối quy tắc → ca test / phép kiểm ────────────────────────────────────────────
/** Bảng ở mục "Kiểm chứng" / "Verification" của chính Silk: | Quy tắc | Vai | Tệp | Ca |. Một nguồn, không có tệp nối riêng. */
export function bindingsOf(body) {
  const sec = sections(body).find((s) => /^(Kiểm chứng|Verification)\s*$/.test(s.head));
  if (!sec) return [];
  return sec.text.split('\n').filter((l) => /^\|\s*R\d{1,3}\s*\|/.test(l)).map((l) => {
    const c = l.trim().slice(1, -1).split(/(?<!\\)\|/).map((x) => x.trim().replace(/\\\|/g, '|'));
    return { rule: c[0], role: c[1] ?? '', file: (c[2] ?? '').replace(/`/g, ''), name: c[3] ?? '', prefix: false };
  });
}
/** Trust Silk sinh từ catalog: verifier đã khai ở catalog (role / file / names) — đọc thẳng, không chép vào Silk. */
const catalogBindings = (catalog, refs) => (catalog?.properties ?? []).filter((p) => refs.includes(p.id))
  .flatMap((p) => [...(p.verifiers ?? []), ...(p.observers ?? [])].flatMap((v) => v.names.map((name) => ({ rule: 'R01', role: v.role, file: v.file, name, prefix: true }))));

// ── đọc lượt test ────────────────────────────────────────────────────────────────
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** Các ca trong JUnit: [{ name, file, status }]. node:test ghi `file`, vitest ghi đường dẫn ở `classname`. */
export function junitCases(xml) {
  return [...String(xml).matchAll(/<testcase\b((?:[^>"]|"[^"]*")*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)].map((m) => {
    const at = Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], decode(a[2])]));
    const body = m[2] ?? '';
    const file = at.file ?? (/[./\\]/.test(at.classname ?? '') ? at.classname : null);
    return { name: at.name ?? '', file: file && norm(file), status: /<(failure|error)\b/.test(body) ? 'fail' : /<skipped\b/.test(body) ? 'skip' : 'pass' };
  });
}
/** Mọi lượt trong sổ đã kiểm khuôn và băm, mới nhất trước. Lượt hỏng vào `bad`, không được dùng làm bằng chứng. */
export function ledgerRuns(root) {
  const runs = [], bad = [];
  const dir = root ? join(root, 'runs') : null;
  for (const id of dir && existsSync(dir) ? readdirSync(dir).sort().reverse() : []) {
    if (!existsSync(join(dir, id, 'manifest.json'))) continue;
    const r = readRun(root, id);
    if (r.state !== 'OK') { bad.push({ run_id: id, state: r.state, why: r.why }); continue; }
    const cases = (r.run.artifacts ?? []).filter((a) => a.availability === 'present' && a.path.endsWith('.xml')).flatMap((a) => junitCases(readFileSync(join(r.dir, a.path), 'utf8')));
    runs.push({ id, at: r.run.started_at, status: r.run.status, repo: r.run.repo, commit: r.run.source?.commit, dirty: r.run.source?.dirty !== false, env: r.run.environment?.type ?? 'unknown', command: (r.run.recipe?.command ?? []).map(norm), cases });
  }
  return { runs, bad };
}
const sameCase = (b, name) => name === b.name || name.endsWith(` > ${b.name}`) || (b.prefix && name.split(' > ').some((s) => s.startsWith(b.name)));
const sameFile = (b, c, run) => (c.file ? b.file === c.file || b.file.endsWith(`/${c.file}`) || c.file.endsWith(`/${b.file}`) : run.command.some((x) => x.endsWith(basename(b.file))));
/** Vì sao một lượt có chứa ca vẫn không dùng được; null = dùng được. */
function unusable(run, ctx) {
  if (run.dirty) return `run ${run.id} was on a dirty tree`;
  if (run.repo && run.repo.split('/').at(-1) !== ctx.repoName.split('/').at(-1)) return `run ${run.id} is for ${run.repo}`;
  return isCommit(ctx.repo, run.commit) ? null : `run ${run.id}: commit is not in this repo`;
}
/** Kết quả của ca trong sổ. Lượt mới nhất CÒN HIỆU LỰC ở commit đích quyết định; lượt cũ xanh không che được lượt mới đỏ. */
function judgeCase(b, ctx) {
  let stale = null, why = 'no verified run contains this case';
  for (const run of ctx.runs) {
    const hit = run.cases.filter((c) => sameCase(b, c.name) && sameFile(b, c, run));
    if (!hit.length) continue;
    const no = unusable(run, ctx);
    if (no) { why = no; continue; }
    const base = { run_id: run.id, commit: run.commit, at: run.at, scope: run.env };
    if (!ctx.fresh(b, run.commit)) { stale ??= { ...base, status: 'STALE', why: 'the sources or the test changed after the run' }; continue; }
    if (hit.some((c) => c.status === 'fail')) return { ...base, status: 'FAIL', why: 'the case failed' };
    if (hit.some((c) => c.status !== 'pass')) return { ...base, status: 'UNKNOWN', why: 'the case was skipped' };
    return run.status === 'PASS' ? { ...base, status: 'PASS' } : { ...base, status: 'UNKNOWN', why: `the run ended ${run.status}` };
  }
  return stale ?? { status: 'UNKNOWN', why };
}
/**
 * Lượt ở `commit` còn đúng cho đích không. Tệp test phải y nguyên; vùng ký hiệu mà quy tắc dẫn không bị chạm (cùng phép đối chiếu của `silk reconcile`).
 * Ca của catalog: thuộc tính (revision, bất biến, phạm vi, oracle) và cả mã `src` của gói chứa test phải y nguyên, vì catalog không dẫn từng hàm.
 */
function freshness(repo, head, silk) {
  const memo = new Map();
  const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
  const property = (ref) => JSON.stringify((json(showAt(repo, ref, CATALOG))?.properties ?? []).filter((p) => silk.props.includes(p.id)).map((p) => [p.id, p.revision, p.invariant, p.scope, p.oracle]));
  return (b, commit) => commit === head || once(`${commit}|${b.rule}|${b.file}|${b.prefix}`, () => {
    const v = once(`v${commit}`, () => changeView(repo, commit, head));
    if (v.changed(b.file) !== 'SAME') return false;
    if (b.prefix) return v.changed(`${b.file.split('/').slice(0, 2).join('/')}/src`) === 'SAME' && property(commit) === property(head);
    return once(`r${commit}`, () => reconcileSilk({ ...silk.meta, commit }, silk.body, v)).rules.find((r) => r.id === b.rule)?.state !== 'review';
  });
}

/** Phép kiểm đã khai có thật ở đích: tệp có, và mã phép kiểm nằm trong tệp đó. */
function judgeCheck(b, ctx) {
  const text = showAt(ctx.repo, ctx.head, b.file);
  if (text === null) return { status: 'FAIL', why: 'the file does not exist at the target commit' };
  return b.name && new RegExp(`(^|[^\\w-])${escapeRe(b.name)}([^\\w-]|$)`, 'm').test(text) ? { status: 'PASS' } : { status: 'FAIL', why: 'the file does not declare this check code' };
}
/** Miễn: cần lý do và PR nơi người rà đồng ý, dạng `owner/repo#N@sha`, commit phải có trong repo. */
function judgeNa(b, ctx) {
  const m = /^[\w.-]+\/[\w.-]+#\d+@([0-9a-f]{40})$/.exec(b.file);
  return m && isCommit(ctx.repo, m[1]) && b.name.length >= 10 ? { status: 'PASS' } : { status: 'FAIL', why: 'an exemption needs a reason and the reviewed PR as owner/repo#N@sha' };
}
const judge = (b, s, ctx) => (CASE_ROLES.includes(b.role) ? judgeCase(b, s.caseCtx) : b.role === 'check' ? judgeCheck(b, ctx) : judgeNa(b, ctx));

// ── từng cổng ────────────────────────────────────────────────────────────────────
/** Người rà phạm vi: dòng `silk-review: <id>@<version> gh:<người> <ngày>` ở docs/silk/REVIEW.md, hoặc ô `review` của catalog cho sợi trust gốc. Đổi version ⇒ rà lại. */
export function reviewOf(meta, reviewText, props) {
  const m = new RegExp(`^silk-review:\\s*${escapeRe(meta.id)}@${escapeRe(meta.version)}\\s+(gh:[A-Za-z0-9-]+)\\s+(\\d{4}-\\d{2}-\\d{2})\\s*$`, 'm').exec((reviewText ?? '').replace(/\r\n/g, '\n'));
  if (m) return { by: m[1], at: m[2], source: REVIEW_FILE };
  return props.length && props.every((p) => p.review) ? { by: 'catalog review', at: null, source: CATALOG } : null;
}
const bodyText = (sec) => sec.text.split('\n').slice(1).join('\n').replace(/<!--[\s\S]*?-->/g, '').trim();
function gateM1(s, ctx) {
  const b = ctx.findings.filter((x) => x.where === s.path).map((f) => blocker('FAIL', f.code, f.msg, 'fix the Silk so that `silk check` passes'));
  if (!s.content.rules.length) b.push(blocker('FAIL', 'NO_RULES', 'no readable rule table', 'add the rule table'));
  if (!ctx.indexFresh.has(s.meta.id)) b.push(blocker('STALE', 'INDEX_STALE', 'index.json does not match this Silk', 'run `silk index`'));
  if (s.reconcile.verdict === 'REVIEW') {
    const ids = s.reconcile.rules.filter((r) => r.state === 'review').map((r) => r.id);
    b.push(blocker('STALE', 'SOURCE_CHANGED', ids.length ? `the sources of ${ids.join(', ')} changed since the pin` : 'a cited file is gone', 'read these rules again, then pin the Silk again'));
  }
  const conflict = sections(s.body).find((x) => /^(Mâu thuẫn chưa giải|Open conflicts|Unresolved conflicts)/.test(x.head));
  if (conflict && bodyText(conflict)) b.push(blocker('BLOCKED', 'OPEN_CONFLICT', 'documents and code still disagree', 'the business owner settles the conflict'));
  if (!ctx.clean) b.push(blocker('UNKNOWN', 'TREE_DIRTY', 'the working tree has uncommitted changes', 'commit, or use a clean worktree'));
  const mapping = worst(b.map((x) => x.status));
  if (!s.review) b.push(blocker('UNKNOWN', 'SCOPE_NOT_REVIEWED', `no person has reviewed the scope of version ${s.meta.version}`, s.fromCatalog ? 'the owner fills `review` of the property in the catalog' : `a reviewer adds a silk-review line to ${ctx.dir}/${REVIEW_FILE}`));
  return gateOf(b, { mapping });
}
const RERUN = 'run the case through `bizcity-evidence run --report-file <junit.xml>` on a clean commit (without a JUnit report the ledger keeps only totals)';
function needM2(r, own, coded) {
  const b = [];
  if (!coded) b.push(blocker('BLOCKED', 'RULE_NOT_IMPLEMENTED', `${r.id}: no code source`, 'implement the rule, or cite its code'));
  if (!own('positive', 'systematic').length) b.push(blocker('UNKNOWN', 'CASE_NOT_BOUND', `${r.id}: no positive case bound`, '`silk bind` an existing test case, or write one'));
  if (!own('negative', 'na-negative').length) b.push(blocker('UNKNOWN', 'NEGATIVE_NOT_BOUND', `${r.id}: no negative case bound`, '`silk bind` a case that must be refused'));
  return [...b, ...own('positive', 'systematic', 'negative', 'limit', 'na-negative').filter((x) => x.status !== 'PASS').map((x) => blocker(x.status, `CASE_${x.status}`, `${r.id} ${x.role}: ${x.name} — ${x.why}`, RERUN))];
}
function needM3(r, own) {
  const b = [];
  if (!own('na-check').length && !own('check').length) b.push(blocker('UNKNOWN', 'CHECK_NOT_BOUND', `${r.id}: no conformance check or diagnostic bound`, 'bind the existing check; add one to the app only if none exists'));
  if (!own('na-check').length && !own('detects').length) b.push(blocker('UNKNOWN', 'DETECTION_NOT_PROVEN', `${r.id}: no case shows that the check catches a violation`, 'bind a case that plants a violation and expects the finding'));
  return [...b, ...own('check', 'detects', 'na-check').filter((x) => x.status !== 'PASS').map((x) => blocker(x.status, `${x.role === 'detects' ? 'DETECT' : 'CHECK'}_${x.status}`, `${r.id} ${x.role}: ${x.name} — ${x.why}`, x.role === 'detects' ? RERUN : 'fix the binding'))];
}
function ruleEvidence(s, ctx) {
  return s.content.rules.map((r) => {
    const bindings = s.bindings.filter((b) => b.rule === r.id && ROLES.includes(b.role)).map((b) => ({ role: b.role, file: b.file, name: b.name, ...judge(b, s, ctx) }));
    const own = (...roles) => bindings.filter((b) => roles.includes(b.role));
    const coded = s.fromCatalog || r.sources.some((x) => CODE_REF.test(x.label));
    const m2 = needM2(r, own, coded), m3 = needM3(r, own);
    return { id: r.id, type: r.type, class: coded ? 'implemented' : 'spec-only', sources: r.sources.map((x) => x.label), source_state: s.reconcile.rules.find((x) => x.id === r.id)?.state ?? 'unknown', bindings, verified: worst(m2.map((x) => x.status)), observed: worst(m3.map((x) => x.status)), m2, m3 };
  });
}
/** Dòng nối trỏ quy tắc hay vai không có ⇒ FAIL, không lặng lẽ bỏ qua. */
const badBindings = (s) => s.bindings.filter((b) => !ROLES.includes(b.role) || !s.content.rules.some((r) => r.id === b.rule))
  .map((b) => blocker('FAIL', 'BINDING_INVALID', `${b.rule} ${b.role}: unknown rule or role`, `use an existing rule and one of ${ROLES.join(', ')}`));

// ── dùng lại và vòng học ─────────────────────────────────────────────────────────
/** Mọi việc có biên nhận intake ở các repo đưa vào, ghép với báo cáo đã kiểm băm trong sổ của repo đó. */
function tasksOf(repos) {
  return repos.flatMap((ctx) => {
    const starts = lines(tryGit(ctx.repo, ['ls-tree', '--name-only', ctx.head, `${ctx.dir}/intake/`])).map((p) => json(showAt(ctx.repo, ctx.head, p))).filter((j) => j?.schema_version === START_SCHEMA);
    const reports = ctx.evidence ? collectReports(ctx.evidence).reports.filter((r) => !checkReport(r.report).length) : [];
    return starts.map((start) => ({ ctx, start, found: reports.filter((r) => r.report.task.task_id === start.task_id).at(-1) ?? null }));
  });
}
const sameRef = (full, x, own) => String(x).toLowerCase() === full.toLowerCase() || (own && x === full.split(':')[1]);
/** Vì sao việc chưa được tính: thiếu báo cáo, lượt giả lập, tra sau mã, lượt test không có thật. Rỗng = đã kiểm chứng. */
function taskProblems(t, rep) {
  if (!rep) return ['no verified task report in the ledger'];
  const why = [];
  if (['fixture', 'owner-retrospective'].includes(rep.task.mode)) why.push(`mode ${rep.task.mode} does not count`);
  if (!rep.initial_decision.ancestor_of_code) why.push('the Silk was not looked up before the code');
  if (!rep.tests.runs.length) why.push('no test run');
  for (const id of rep.tests.runs) {
    const r = t.ctx.runs.find((x) => x.id === id);
    if (!r || r.status !== 'PASS' || r.dirty || !isCommit(t.ctx.repo, r.commit)) why.push(`run ${id} is missing, dirty or not PASS`);
  }
  return why;
}
/** Một việc đối với một Silk; null khi việc không nhắc tới Silk đó. */
function taskFor(t, s, home) {
  const ref = `${home.name}:${s.meta.id}`, own = t.ctx === home, rep = t.found?.report;
  const ids = [...t.start.initial_decision.ids, ...(rep?.final_decision.ids ?? []), ...(t.start.asset_decisions ?? []).map((a) => a.ref ?? a.id)];
  if (!ids.some((x) => sameRef(ref, x, own))) return null;
  const why = taskProblems(t, rep);
  // Bản Silk đã có trước việc: cùng repo đọc ở base_sha; repo khác lấy bản ghi trong báo cáo
  const before = own ? showAt(t.ctx.repo, t.start.base_sha, s.path) : null;
  const version = own ? (before && parse(before)?.meta.version) || null : rep?.knowledge.silks.find((x) => sameRef(ref, x.ref, false))?.version ?? null;
  return { task: t.start.task_id, repo: t.ctx.name, cross_repo: !own, observation: t.start.ref, decision: rep?.final_decision.decision ?? t.start.initial_decision.decision, version, runs: rep?.tests.runs ?? [], at: t.found?.started_at ?? null, verified: !why.length, why };
}
function gateM4(s, tasks, library) {
  const uses = tasks.filter((t) => ['REUSE', 'EVOLVE'].includes(t.decision));
  const proven = uses.filter((t) => t.verified && t.version);
  const said = uses.map((t) => `${t.task} (${t.why.join('; ') || 'the Silk did not exist before the task'})`).join(', ');
  const b = proven.length ? [] : [blocker('UNKNOWN', 'NO_VERIFIED_REUSE', uses.length ? `reuse not verified: ${said}` : 'no later task used this Silk with a receipt', 'start the next real task with `intake start`, reuse this Silk, then record `intake report`')];
  return gateOf(b, { uses, proven: proven.length, proven_cross_repo: proven.filter((t) => t.cross_repo).length, declared: s.declared, library });
}
function gateM5(s, tasks) {
  const cases = s.rules.flatMap((r) => r.bindings.filter((b) => CASE_ROLES.includes(b.role)));
  const cycles = tasks.map((t) => {
    const due = Date.parse(t.at ?? '') + FOLLOW_UP_DAYS * DAY;
    const again = t.verified && cases.length > 0 && cases.every((c) => c.status === 'PASS' && Date.parse(c.at) >= due);
    return { ...t, follow_up: again ? [...new Set(cases.map((c) => c.run_id))] : [], closed: again };
  });
  const closed = cycles.filter((c) => c.closed);
  const b = closed.length < CYCLES
    ? [blocker('UNKNOWN', 'LEARNING_LOOP_OPEN', `${closed.length}/${CYCLES} closed loops, ${cycles.length} started`, `record real tasks, then run the cases again at least ${FOLLOW_UP_DAYS} days later`)]
    : closed.some((c) => c.decision !== 'NO-OP') ? [] : [blocker('UNKNOWN', 'NO_IMPROVEMENT', 'every closed loop is NO-OP', 'one loop must reuse or improve the Silk')];
  return gateOf(b, { cycles, closed: closed.length, opened: cycles.length });
}

// ── một repo, rồi cả bảng ────────────────────────────────────────────────────────
/** Silk được đọc ở cây làm việc, nên đích luôn là HEAD và cây phải sạch; cây bẩn ⇒ không Silk nào của repo được PASS M1. */
function openRepo({ dir: repo, evidence, name }, dir) {
  const head = tryGit(repo, ['rev-parse', 'HEAD'])?.trim();
  if (!head) throw new Error(`${repo}: không đọc được HEAD`);
  const local = join(repo, '.bizcity', 'evidence');
  const ctx = { repo, dir, head, name: name ?? ownRepo(repo) ?? basename(repo), clean: tryGit(repo, ['status', '--porcelain', '--untracked-files=no']) === '', evidence: evidence ?? (existsSync(local) ? local : null) };
  Object.assign(ctx, ledgerRuns(ctx.evidence), { catalog: json(showAt(repo, head, CATALOG)), findings: check(repo, dir).findings });
  const saved = new Map((json(showAt(repo, head, `${dir}/index.json`))?.items ?? []).map((i) => [i.id, JSON.stringify(i)]));
  ctx.indexFresh = new Set(buildIndex(repo, dir).items.filter((i) => saved.get(i.id) === JSON.stringify(i)).map((i) => i.id));
  const review = showAt(repo, head, `${dir}/${REVIEW_FILE}`), base = join(repo, dir);
  ctx.silks = (existsSync(base) ? readdirSync(base) : []).filter((f) => f.endsWith('.silk.md')).sort().map((f) => openSilk(ctx, f, review)).filter(Boolean);
  return ctx;
}
function openSilk(ctx, file, reviewText) {
  const path = `${ctx.dir}/${file}`, p = parse(readFileSync(join(ctx.repo, path), 'utf8'));
  if (!p) return null;
  const s = { path, meta: p.meta, body: p.body, content: contentOf(p.meta, p.body), kind: kindOf(p.meta), props: [].concat(p.meta.property_refs ?? []) };
  const fromCatalog = catalogBindings(ctx.catalog, s.props);
  s.bindings = [...fromCatalog, ...bindingsOf(p.body)]; s.fromCatalog = fromCatalog.length > 0;
  s.review = reviewOf(p.meta, reviewText, (ctx.catalog?.properties ?? []).filter((x) => s.props.includes(x.id)));
  s.reconcile = isCommit(ctx.repo, p.meta.commit) ? reconcileSilk(p.meta, p.body, changeView(ctx.repo, p.meta.commit, ctx.head)) : { verdict: 'REVIEW', rules: [] };
  s.caseCtx = { repo: ctx.repo, repoName: ctx.name, runs: ctx.runs, fresh: freshness(ctx.repo, ctx.head, s) };
  s.rules = ruleEvidence(s, ctx);
  return s;
}
/** Lịch sử version theo Git: mỗi lần dòng `version:` đổi. Đọc log một lần cho cả thư mục Silk. */
function versionLog(ctx) {
  const out = new Map();
  let at = null;
  for (const l of lines(tryGit(ctx.repo, ['log', '--reverse', '--no-merges', '-G^version:', '--name-only', '--format=@%H %cs', ctx.head, '--', ctx.dir]))) {
    if (l.startsWith('@')) { const [commit, date] = l.slice(1).split(' '); at = { commit, date }; } else out.set(l, [...(out.get(l) ?? []), at]);
  }
  return out;
}
function evolution(ctx, path) {
  ctx.versions ??= versionLog(ctx);
  return (ctx.versions.get(path) ?? [])
    .map(({ commit, date }) => ({ version: parse(showAt(ctx.repo, commit, path) ?? '')?.meta.version ?? null, date, commit }))
    .filter((x, i, all) => x.version && x.version !== all[i - 1]?.version);
}
const RELATIONS = ['derived_from', 'extends', 'composed_of', 'requires'];
function assess(s, ctx, { tasks, receipts, all }) {
  const ref = `${ctx.name}:${s.meta.id}`;
  s.declared = all.filter((c) => c !== ctx).flatMap((c) => c.silks.filter((x) => RELATIONS.some((k) => [].concat(x.meta[k] ?? []).some((v) => sameRef(ref, v, false)))).map((x) => `${c.name}:${x.meta.id}`));
  const mine = tasks.map((t) => taskFor(t, s, ctx)).filter(Boolean);
  const library = receipts.filter((r) => r.uses.toLowerCase() === ref.toLowerCase()).map((r) => ({ by: r.by, evidence: r.evidence, receipt_id: r.receipt_id }));
  const none = s.rules.length ? [] : [blocker('FAIL', 'NO_RULES', 'no readable rule table', 'add the rule table')]; // không có quy tắc ⇒ không được PASS vì danh sách rỗng
  const gates = { M1: gateM1(s, ctx), M2: gateOf([...none, ...badBindings(s), ...s.rules.flatMap((r) => r.m2)]), M3: gateOf([...none, ...s.rules.flatMap((r) => r.m3)]), M4: gateM4(s, mine, library), M5: gateM5(s, mine) };
  const stop = LEVELS.findIndex((l) => gates[l].status !== 'PASS');
  const level = stop < 0 ? LEVELS.length : stop;
  return {
    ref, id: s.meta.id, kind: s.kind, title: s.meta.title, version: s.meta.version, path: s.path, pinned: s.meta.commit, property_refs: s.props, review: s.review,
    level, level_name: LEVELS[level - 1] ?? null, next_level: LEVELS[level] ?? null, gates,
    rules: s.rules.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'm2' && k !== 'm3'))), history: evolution(ctx, s.path),
  };
}
function summarize(silks) {
  const rules = silks.flatMap((s) => s.rules), runs = rules.flatMap((r) => r.bindings.filter((b) => b.run_id));
  const count = (f) => silks.filter(f).length, total = (f) => silks.reduce((n, s) => n + f(s), 0);
  return {
    silks: silks.length, business: count((s) => s.kind === 'business'), trust: count((s) => s.kind === 'trust'), rules: rules.length,
    level_distribution: Object.fromEntries([['below M1', count((s) => s.level === 0)], ...LEVELS.map((l, i) => [l, count((s) => s.level === i + 1)])]),
    gate_pass: Object.fromEntries(LEVELS.map((l) => [l, count((s) => s.gates[l].status === 'PASS')])),
    mapping_pass: count((s) => s.gates.M1.mapping === 'PASS'),
    rule_verification_coverage: ratio(rules.filter((r) => r.verified === 'PASS').length, rules.length),
    conformance_coverage: ratio(rules.filter((r) => r.observed === 'PASS').length, rules.length),
    evidence_freshness: ratio(runs.filter((b) => b.status !== 'STALE').length, runs.length),
    verified_reuse: total((s) => s.gates.M4.proven), verified_cross_repo_reuse: total((s) => s.gates.M4.proven_cross_repo),
    learning_loop_closure: ratio(total((s) => s.gates.M5.closed), total((s) => s.gates.M5.opened)),
  };
}
/** repos = [{ dir, name?, evidence? }]; `only` = Silk ID hoặc owner/repo:id. Không có giờ chạy trong đầu ra: cùng đầu vào ⇒ cùng kết quả, cùng digest. */
export function maturity(repos, { dir = 'docs/silk', library = null, only = null } = {}) {
  const all = repos.map((r) => openRepo(r, dir));
  const shared = { all, tasks: tasksOf(all), receipts: library ? reuseReceipts(library).receipts : [] };
  const out = all.map((ctx) => ({
    repo: ctx.name, commit: ctx.head, clean: ctx.clean, evidence: { given: Boolean(ctx.evidence), runs: ctx.runs.length, rejected: ctx.bad },
    silks: ctx.silks.filter((s) => !only || s.meta.id === only || `${ctx.name}:${s.meta.id}` === only).map((s) => assess(s, ctx, shared)),
  }));
  const body = { schema_version: MATURITY_SCHEMA, thresholds: { closed_loops: CYCLES, follow_up_days: FOLLOW_UP_DAYS, state: 'approved' }, summary: summarize(out.flatMap((r) => r.silks)), repos: out };
  return { ...body, digest: 'sha256:' + createHash('sha256').update(JSON.stringify(body)).digest('hex') };
}

// ── in ra ────────────────────────────────────────────────────────────────────────
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\s+/g, ' ');
const pct = (r) => (r.den ? `${r.num}/${r.den} (${r.pct} %)` : 'UNKNOWN (no data)');
export function maturityText(r) {
  const s = r.summary;
  const row = (k) => {
    const b = k.next_level ? k.gates[k.next_level].blockers : [];
    return [`  ${(k.level_name ?? '—').padEnd(3)} ${k.id}@${k.version}  ${LEVELS.map((l) => `${l}:${k.gates[l].status}`).join(' ')}`,
      ...(b[0] ? [`      ${k.next_level} needs: ${b[0].detail} → ${b[0].next}${b.length > 1 ? ` (+${b.length - 1} more)` : ''}`] : [])];
  };
  return [`Silk Lifecycle Maturity — ${s.silks} Silks, ${s.rules} rules`, `levels: ${Object.entries(s.level_distribution).map(([k, v]) => `${k} ${v}`).join(' · ')}`,
    `rules verified ${pct(s.rule_verification_coverage)} · observed ${pct(s.conformance_coverage)} · evidence fresh ${pct(s.evidence_freshness)}`,
    ...r.repos.flatMap((x) => [`\n${x.repo} @ ${x.commit.slice(0, 9)}${x.clean ? '' : ' (dirty)'} — ${x.evidence.runs} runs read, ${x.evidence.rejected.length} rejected`, ...x.silks.flatMap(row)])].join('\n');
}
const reuseLine = (g) => [...g.uses.map((u) => `${u.repo} ${u.task} ${u.decision} (${u.verified ? 'verified' : 'not verified'})`), ...g.library.map((l) => `library receipt ${l.by} (${l.evidence})`), ...g.declared.map((d) => `${d} (declared only)`)].join('; ') || 'no receipt';
function silkDetails(k, at) {
  const need = k.next_level ? k.gates[k.next_level].blockers : [];
  const proof = (b) => `${b.role} ${b.status}: ${cell(b.name)}${b.run_id ? ` (\`${b.run_id}\`, ${b.scope})` : ''}`;
  return [`<details><summary><b>${k.id}</b> — ${k.level_name ?? 'below M1'}</summary>`, '', cell(k.title), '',
    ...(need.length ? [`To reach ${k.next_level}:`, '', ...need.slice(0, 12).map((b) => `- ${b.status} \`${b.code}\`: ${cell(b.detail)} → ${cell(b.next)}`), ...(need.length > 12 ? [`- ${need.length - 12} more`] : []), ''] : []),
    '| Rule | Source | Source state | Verified | Observed | Cases, checks and runs |', '|---|---|---|---|---|---|',
    ...k.rules.map((q) => `| ${q.id} | ${q.sources.map((z) => `[${cell(z.replace(/\/$/, '').split('/').at(-1))}](${at(z)})`).join('<br>')} | ${q.source_state} | ${q.verified} | ${q.observed} | ${q.bindings.map(proof).join('<br>') || 'none bound'} |`), '',
    `Versions: ${k.history.map((h) => `${h.version} (${h.date}, ${h.commit.slice(0, 9)})`).join(' → ') || 'UNKNOWN'}`, '', `Reuse: ${reuseLine(k.gates.M4)}`, '', '</details>', ''];
}
/** Markdown mở được từng lớp: repo → Silk → quy tắc → bằng chứng. */
export function maturityMarkdown(r) {
  const s = r.summary;
  return ['| Metric | Value |', '|---|---|', `| Silks | ${s.silks} (${s.business} Business, ${s.trust} Trust) |`, ...Object.entries(s.level_distribution).map(([k, v]) => `| Level ${k} | ${v} |`),
    `| M1 mapping clean, before human review | ${s.mapping_pass}/${s.silks} |`, `| Rule verification coverage | ${pct(s.rule_verification_coverage)} |`, `| Conformance coverage | ${pct(s.conformance_coverage)} |`,
    `| Evidence freshness | ${pct(s.evidence_freshness)} |`, `| Verified reuse, of which cross-repo | ${s.verified_reuse}, ${s.verified_cross_repo_reuse} |`, `| Learning loop closure | ${pct(s.learning_loop_closure)} |`, '',
    ...r.repos.flatMap((x) => {
      const at = (p) => `https://github.com/${x.repo}/blob/${x.commit}/${p.split('#')[0]}`;
      return [`## ${x.repo} @ ${x.commit.slice(0, 9)}`, '', '| Silk | Kind | Version | Level | M1 | M2 | M3 | M4 | M5 |', '|---|---|---|---|---|---|---|---|---|',
        ...x.silks.map((k) => `| [${k.id}](${at(k.path)}) | ${k.kind} | ${k.version} | ${k.level_name ?? '—'} | ${LEVELS.map((l) => k.gates[l].status).join(' | ')} |`), '', ...x.silks.flatMap((k) => silkDetails(k, at))];
    })].join('\n');
}

// ── nối bằng lệnh, không sửa Silk bằng tay ───────────────────────────────────────
function bindTarget(repo, role, target) {
  const at = String(target ?? '').indexOf('::'), where = norm(String(target).slice(0, at)), name = String(target).slice(at + 2).trim();
  if (at < 1 || !name || /[\n\r]/.test(target)) throw new Error('--case phải là <tệp>::<tên ca hoặc mã phép kiểm>');
  if (role.startsWith('na-')) return { where, name };
  const src = where.split('/').includes('..') ? null : showAt(repo, 'HEAD', where);
  if (src === null) throw new Error(`không có ${where} ở HEAD`);
  if (!src.includes(name.split(' > ').at(-1))) throw new Error(`${where} không chứa "${name}"`);
  return { where, name };
}
/** Chèn dòng vào bảng Kiểm chứng; chưa có mục thì tạo ngay trước mục Nguồn. */
function insertRow(text, row, vi) {
  const ls = text.split('\n'), head = ls.findIndex((l) => /^## (Kiểm chứng|Verification)\s*$/.test(l));
  if (head < 0) {
    const src = ls.findLastIndex((l) => /^## (Nguồn|Sources)\s*$/.test(l));
    ls.splice(src < 0 ? ls.length : src, 0, `## ${vi ? 'Kiểm chứng' : 'Verification'}`, '', vi ? '| Quy tắc | Vai | Tệp | Ca |' : '| Rule | Role | File | Case |', '|---|---|---|---|', row, '');
    return ls.join('\n');
  }
  let end = head;
  for (let i = head + 1; i < ls.length && !ls[i].startsWith('## '); i++) if (ls[i].startsWith('|')) end = i;
  ls.splice(end + 1, 0, row);
  return ls.join('\n');
}
/** Nối một quy tắc với ca test hoặc phép kiểm có thật ở HEAD. Không đổi tri thức, version hay trạng thái của Silk. */
export function silkBind(repo, { id, rule, role, target, dir = 'docs/silk' } = {}) {
  if (!/^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/.test(id ?? '')) throw new Error('--id phải là mã Silk');
  const path = `${dir}/${id}.silk.md`, file = join(repo, path);
  if (!existsSync(file)) throw new Error(`không có ${path}`);
  const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), p = parse(text);
  if (!p) throw new Error(`${path} sai khuôn`);
  if (/<!-- SINH TỰ ĐỘNG/.test(p.body)) throw new Error('sợi này sinh từ catalog — khai ở catalog');
  if (!contentOf(p.meta, p.body).rules.some((r) => r.id === rule)) throw new Error(`không có quy tắc ${rule}`);
  if (!ROLES.includes(role)) throw new Error(`--role phải là ${ROLES.join(' | ')}`);
  const { where, name } = bindTarget(repo, role, target);
  if (bindingsOf(p.body).some((b) => b.rule === rule && b.role === role && b.file === where && b.name === name)) return { path, added: false };
  writeFileSync(file, insertRow(text, `| ${rule} | ${role} | \`${where}\` | ${name.replace(/\|/g, '\\|')} |`, p.meta.language !== 'en'));
  return { path, added: true };
}
