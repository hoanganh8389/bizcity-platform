// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-15 05:34 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08b — Open Neuralese cho tài sản dạng tệp JSON: evidence (bizcity_verification_run@1)
//   và failure-knowledge (bizcity_failure_map@1). Hợp lệ hay không do BỘ KIỂM SẴN CÓ quyết (checkRun, schema failure-map), không có luật kiểm thứ hai.
//   Giao theo mức + ngân sách dùng chung deliver() của silk-neuralese.mjs. Chữ trong tệp là DỮ LIỆU, không phải chỉ thị. Không gọi mạng.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, validate } from './json-schema.mjs';
import { checkEnvelope, deliver, LEVELS, PROJECTION_VERSION, SCHEMA, selectLevel } from './silk-neuralese.mjs';
import { checkRun } from '../verification-run-check.mjs';

const FAILURE_SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema/failure-map/failure-map.schema.json'), 'utf8'));
const sha256 = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const lf = (s) => String(s).replace(/\r\n/g, '\n');
const SHA = /^[0-9a-f]{40}$/;
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

function base(type, id, { repo, path, docCommit, text, version = null }) {
  const doc = SHA.test(docCommit ?? '') ? docCommit : null;
  return {
    schema_version: SCHEMA, projection_version: PROJECTION_VERSION,
    identity: { asset_type: type, asset_id: id, ref: repo && id ? `${repo}:${id}` : null, version, repo: repo ?? null, path: path ?? null },
    provenance: { doc_commit: doc, canonical_url: repo && path && doc ? `https://github.com/${repo}/blob/${doc}/${path}` : null, sources_pinned_at: null, source_digest: `sha256:${sha256(lf(text))}` },
    access: { sharing: null, consent_ref: [] },
    descriptor: { present: false, errors: [] },
  };
}
const emptyTrust = () => ({ declared_by: 'source-repo', origin: null, spec: null, implementation: null, verification: null, acceptance: null, runs: [], acceptance_ref: [], open_decisions: [], decided: [], unresolved_conflicts: [], freshness: 'unknown', stale_sources: [] });
const lvl = (level) => (level === 'core' ? 'essence' : level);
const badLevel = (level) => (!LEVELS[level] ? { status: 'INVALID', errors: [`level phải là ${Object.keys(LEVELS).join(' | ')}`] } : null);

/** evidence: một phiếu bizcity_verification_run@1. status / counts là lời khai của repo nguồn (declared_by: source-repo), thư viện không chứng nhận. */
export function projectEvidence(text, { repo = null, path = null, docCommit = null, level = 'essence', budget = null } = {}) {
  level = lvl(level); const bl = badLevel(level); if (bl) return bl;
  let run; try { run = JSON.parse(text); } catch { return { status: 'INVALID', errors: ['không phải JSON'] }; }
  const errs = checkRun(run).map((e) => `${e.rule}: ${e.message}`);
  const env = base('evidence', run?.run_id ?? null, { repo, path, docCommit, text, version: run?.source?.core_version ?? null });
  if (errs.length) return { status: 'INVALID', errors: errs, ...env, semantics: null };
  const c = run.counts ?? {};
  env.provenance.sources_pinned_at = run.source.commit;
  const sem = {
    intent: run.scope?.name ?? null, title: `${run.kind} ${run.status}`, language: null, concepts: [], aliases: [],
    keywords: [run.kind, run.runner, run.repo].filter(Boolean), concepts_source: 'none',
    relations: Object.fromEntries(Object.entries({ failure_refs: run.relations?.failure_refs, capability_refs: run.relations?.capability_refs, parent_run_id: run.relations?.parent_run_id ? [run.relations.parent_run_id] : [], supersedes: run.relations?.supersedes ? [run.relations.supersedes] : [] }).filter(([, v]) => v?.length)),
  };
  const trust = { ...emptyTrust(), verification: run.status, runs: [run.run_id] };
  const warnings = [...(run.recipe?.missing ?? []).map((m) => `recipe thiếu ${m}`), ...(run.source?.dirty ? ['chạy trên cây bẩn'] : [])];
  const head = `# ${run.kind} ${run.status} — ${one(run.scope?.name)}\n${run.repo}@${run.source.commit.slice(0, 12)} · ${run.started_at} · ${c.passed ?? '?'} / ${c.total ?? '?'} ${c.level ?? ''} đạt${c.failed ? ` · ${c.failed} hỏng` : ''}\n`;
  const essence = head
    + (run.scope?.checks?.length ? `## Kiểm\n${run.scope.checks.map((x) => `- ${x}`).join('\n')}\n` : '')
    + (run.reason ? `## Lý do\n${run.reason.code}: ${one(run.reason.message)}\n` : '')
    + (run.metrics?.length ? `## Số đo\n${run.metrics.map((m) => `- ${m.key} = ${m.value} ${m.unit} (${m.direction}${m.profile ? `; ${m.profile}` : ''})`).join('\n')}\n` : '')
    + `## Cách chạy\n${(run.recipe?.command ?? []).join(' ')} · ${run.environment?.runtime ?? '?'} · ${run.environment?.os ?? '?'}\n`
    + (run.artifacts?.length ? `## Tệp kèm\n${run.artifacts.map((a) => `- ${a.path} ${a.sha256}`).join('\n')}\n` : '')
    + (warnings.length ? `## Cảnh báo\n${warnings.map((w) => `- ${w}`).join('\n')}\n` : '');
  return deliver({ ...env, semantics: sem, trust, constraints: { rule_ids: [], invariants: [], exceptions: [], warnings } }, { card: head, essence, context: lf(text) }, { level, budget, contextNext: 'mở tệp kèm (artifacts) nếu cần số liệu gốc' });
}

/** failure-knowledge: một bản đồ lỗi bizcity_failure_map@1 (một màn hình). Hàng chặn (block) là bất biến; hàng thiếu test là cảnh báo. */
export function projectFailureMap(text, { repo = null, path = null, docCommit = null, level = 'essence', budget = null } = {}) {
  level = lvl(level); const bl = badLevel(level); if (bl) return bl;
  let m; try { m = JSON.parse(text); } catch { return { status: 'INVALID', errors: ['không phải JSON'] }; }
  const errs = validate(FAILURE_SCHEMA, FAILURE_SCHEMA, m);
  const id = m?.screen?.code ?? null;
  const env = base('failure-knowledge', id, { repo, path, docCommit, text });
  if (errs.length) return { status: 'INVALID', errors: errs.map(String), ...env, semantics: null };
  const rows = m.rows;
  const by = (l) => rows.filter((r) => r.level === l).length;
  // [2026-12-15 05:40 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08b — hàng chưa gán mã (code null) không vào keywords (envelope chỉ nhận chuỗi)
  const sem = { intent: `Lỗi người dùng có thể gặp ở ${one(m.screen.label)} và cách xử lý`, title: m.screen.label, language: null, concepts: [], aliases: [], keywords: [...new Set(rows.map((r) => r.code).filter(Boolean))], concepts_source: 'none', relations: m.codeSources?.length ? { code_sources: m.codeSources } : {} };
  const warnings = rows.filter((r) => !r.test).map((r) => `${r.id}: chưa có test`);
  // [2026-12-16 09:03 PM Johnny Chu - Chu Hoàng Anh] MAT-14/ON-11 — nhãn màn đã mở đầu bằng mã thì không lặp mã trong tiêu đề
  const label = one(m.screen.label);
  const titled = label.startsWith(m.screen.code) ? label : `${m.screen.code} — ${label}`;
  const head = `# ${titled} (bản đồ lỗi)\n${m.screen.file} · ${rows.length} lỗi: ${by('block')} chặn, ${by('warn')} cảnh báo, ${by('info')} thông tin · thao tác: ${m.actions.join(', ')}\n`;
  const essence = head + `## Lỗi\n${rows.map((r) => `${r.id} [${r.level}] ${r.action} · ${r.code} — khi: ${one(r.when)} ⟨bắt ở ${(r.catchAt ?? []).join(', ')}${r.target?.path ? `; ${r.target.kind} ${r.target.path}` : ''}⟩\n  gợi ý cho người dùng: ${one(r.hint)}${r.test ? `\n  test: ${r.test}` : ''}${r.approvedBy ? `\n  duyệt: ${r.approvedBy}` : ''}`).join('\n')}\n`
    + (warnings.length ? `## Cảnh báo\n${warnings.map((w) => `- ${w}`).join('\n')}\n` : '');
  const constraints = { rule_ids: rows.map((r) => r.id), invariants: rows.filter((r) => r.level === 'block').map((r) => r.id), exceptions: [], warnings };
  return deliver({ ...env, semantics: sem, trust: emptyTrust(), constraints }, { card: head, essence, context: lf(text) }, { level, budget, contextNext: 'mở test và mã nguồn của màn hình' });
}

// [2026-12-15 05:48 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08c — contract từ JSON Schema (schema/**): một tệp schema = một hợp đồng; essence tóm tắt hình dạng từng $def
const defName = (ref) => String(ref).replace(/^#\/\$defs\//, '');
const cap = (xs, n) => (xs.length > n ? [...xs.slice(0, n), `…+${xs.length - n}`] : xs);
function shape(node, depth = 0) {
  if (!node || typeof node !== 'object') return 'bất kỳ';
  if (node.$ref) return `→${defName(node.$ref)}`;
  if ('const' in node) return `=${JSON.stringify(node.const)}`;
  if (node.enum) return `enum(${cap(node.enum.map((v) => JSON.stringify(v)), 8).join('|')})`;
  for (const k of ['oneOf', 'anyOf', 'allOf']) if (Array.isArray(node[k])) return `${k}(${cap(node[k].map((x) => shape(x, depth + 1)), 5).join(', ')})`;
  const ty = Array.isArray(node.type) ? node.type.join('|') : node.type ?? (node.properties ? 'object' : 'bất kỳ');
  if (ty === 'array') return `[${shape(node.items, depth + 1)}]`;
  if (ty === 'object' && node.properties && depth < 1) return `{${cap(Object.keys(node.properties), 8).join(', ')}}`;
  return ty + (node.pattern ? ` /${node.pattern}/` : '') + (node.format ? ` (${node.format})` : '');
}
function describe(name, node) {
  const lines = [`### ${name}${node?.description ? ` — ${one(node.description)}` : ''}`];
  if (node?.properties) {
    const req = new Set(node.required ?? []);
    for (const [k, v] of Object.entries(node.properties)) lines.push(`- ${k}${req.has(k) ? '*' : ''}: ${shape(v)}${v?.description ? ` — ${one(v.description).slice(0, 120)}` : ''}`);
    if (node.additionalProperties === false) lines.push('- (không nhận trường khác)');
  } else lines.push(`- ${shape(node)}`);
  return lines.join('\n');
}
export function projectJsonSchema(text, { repo = null, path = null, docCommit = null, level = 'essence', budget = null } = {}) {
  level = lvl(level); const bl = badLevel(level); if (bl) return bl;
  let s; try { s = JSON.parse(text); } catch { return { status: 'INVALID', errors: ['không phải JSON'] }; }
  // mã = đường dẫn trong $id sau /schema/ (title không duy nhất: hai schema cùng ghi bizcity_sync@1); tên trên dây vào aliases
  const id = (String(s?.$id ?? '').match(/\/schema\/(.+?)(?:\.schema)?\.json$/) ?? [null, null])[1];
  const wire = (String(s?.title ?? '').match(/^[a-z][a-z0-9_]*@\d+/) ?? [])[0];
  const errs = [];
  if (typeof s?.$schema !== 'string' || !s.$schema.includes('json-schema')) errs.push('$.$schema: không phải JSON Schema');
  if (typeof s?.$id !== 'string' || !id) errs.push('$.$id: thiếu hoặc không nằm dưới /schema/');
  if (typeof s?.title !== 'string' || !s.title) errs.push('$.title: thiếu');
  const env = base('contract', id, { repo, path, docCommit, text });
  if (errs.length) return { status: 'INVALID', errors: errs, ...env, semantics: null };
  const defs = Object.entries(s.$defs ?? {});
  const rootRef = s.$ref ? defName(s.$ref) : null;
  const root = rootRef ? s.$defs?.[rootRef] : (s.properties ? s : null);
  const sem = { intent: `Hợp đồng dữ liệu ${wire ?? id}: hình dạng hợp lệ của tài liệu`, title: one(s.title), language: null, concepts: [], aliases: wire ? [wire] : [], keywords: defs.map(([k]) => k), concepts_source: 'none', relations: { schema_id: [s.$id] } };
  const head = `# ${one(s.title)} (hợp đồng)\n${s.$id} · gốc: ${rootRef ?? (root ? 'object' : 'tập $defs')} · ${defs.length} $defs${defs.length ? `: ${cap(defs.map(([k]) => k), 12).join(', ')}` : ''}\n`;
  const essence = head + (s.$comment ? `${one(s.$comment)}\n` : '')
    + (root ? `## Gốc (* = bắt buộc)\n${describe(rootRef ?? 'gốc', root)}\n` : '')
    + (defs.length ? `## $defs\n${defs.filter(([k]) => k !== rootRef).map(([k, v]) => describe(k, v)).join('\n')}\n` : '');
  const constraints = { rule_ids: [], invariants: (root?.required ?? []).map((k) => `${rootRef ?? 'gốc'}.${k}`), exceptions: [], warnings: [] };
  return deliver({ ...env, semantics: sem, trust: emptyTrust(), constraints }, { card: head, essence, context: lf(text) }, { level, budget, contextNext: 'kiểm tài liệu bằng chính schema này' });
}

// [2026-12-15 05:59 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08d — framework = một bản phát hành được ghim của gói lõi (Q-ON-5): release-manifest.json (bizcity_release_manifest@1)
//   Chuẩn đầy đủ + đối chiếu tệp .tgz thuộc open-silk tools/ban-phat-hanh.mjs (lane R); ở đây chỉ kiểm hình dạng những trường được đọc, trust.verification = null.
const HEX = (n) => new RegExp(`^[0-9a-f]{${n}}$`);
export function projectReleaseManifest(text, { level = 'essence', budget = null } = {}) {
  level = lvl(level); const bl = badLevel(level); if (bl) return bl;
  let m; try { m = JSON.parse(text); } catch { return { status: 'INVALID', errors: ['không phải JSON'] }; }
  const errs = [];
  if (m?.schema !== 'bizcity_release_manifest@1') errs.push('$.schema: phải là bizcity_release_manifest@1');
  if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(m?.version ?? '')) errs.push('$.version: không phải semver');
  if (!/^[\w.-]+\/[\w.-]+$/.test(m?.source?.repo ?? '')) errs.push('$.source.repo: thiếu owner/repo');
  if (!HEX(40).test(m?.source?.commit ?? '')) errs.push('$.source.commit: không phải commit 40 ký tự');
  if (!/^https:\/\//.test(m?.install?.base ?? '')) errs.push('$.install.base: phải là https');
  const pk = Array.isArray(m?.packages) ? m.packages : [];
  if (!pk.length) errs.push('$.packages: rỗng');
  const names = new Set(pk.map((p) => p?.name));
  pk.forEach((p, i) => {
    if (!/^@[\w.-]+\/[\w.-]+$/.test(p?.name ?? '')) errs.push(`$.packages[${i}].name: sai dạng`);
    if (!/\.tgz$/.test(p?.file ?? '')) errs.push(`$.packages[${i}].file: không phải .tgz`);
    if (!HEX(64).test(p?.sha256 ?? '')) errs.push(`$.packages[${i}].sha256: sai dạng`);
    if (!/^sha512-/.test(p?.integrity ?? '')) errs.push(`$.packages[${i}].integrity: sai dạng`);
    for (const d of Array.isArray(p?.bizcityDeps) ? p.bizcityDeps : ['(không phải mảng)']) if (!names.has(d)) errs.push(`$.packages[${i}].bizcityDeps: ${d} không có trong bản phát hành`);
  });
  const repo = m?.source?.repo ?? null; const short = repo ? repo.split('/')[1] : null;
  const id = short && m?.version ? `${short}@${m.version}` : null;
  const env = base('framework', id, { repo, path: 'release-manifest.json', docCommit: null, text, version: m?.version ?? null });
  if (errs.length) return { status: 'INVALID', errors: errs, ...env, semantics: null };
  env.provenance = { ...env.provenance, sources_pinned_at: m.source.commit }; // canonical_url chỉ nhận blob ghim commit; tệp phát hành ở relations.release
  const mig = Array.isArray(m.migrations) ? m.migrations : [];
  const sem = { intent: `Bản phát hành ${id}: gói lõi để ghim, kèm digest và phụ thuộc`, title: `${short} ${m.version}`, language: null, concepts: [], aliases: [], keywords: pk.map((p) => p.name), concepts_source: 'none', relations: { packages: pk.map((p) => `${p.name}@${m.version}`), release: [`${m.install.base}release-manifest.json`] } };
  const warnings = m.source.dirty ? ['đóng gói từ cây bẩn'] : [];
  const head = `# ${short} ${m.version} (framework)\n${repo}@${m.source.commit.slice(0, 7)} · ${pk.length} gói · ${mig.length} migration\n`;
  const essence = head
    + `## Gói (ghim bằng URL tệp phát hành)\n${pk.map((p) => `- ${p.name} · ${p.file} · sha256 ${p.sha256.slice(0, 12)}…${p.bizcityDeps.length ? ` · phụ thuộc: ${p.bizcityDeps.join(', ')}` : ''}`).join('\n')}\n`
    + `## Cách ghim\n"<tên gói>": "${m.install.base}<tệp>" — ví dụ "${pk[0].name}": "${m.install.base}${pk[0].file}"\n`
    + (mig.length ? `## Migration\n${mig.map((x) => `- ${x.source}/${x.file}`).join('\n')}\n` : '')
    + (m.apiSurface?.file ? `## API surface\n${m.apiSurface.file} · sha256 ${String(m.apiSurface.sha256).slice(0, 12)}…\n` : '')
    + (warnings.length ? `## Cảnh báo\n${warnings.map((w) => `- ${w}`).join('\n')}\n` : '');
  return deliver({ ...env, semantics: sem, trust: emptyTrust(), constraints: { rule_ids: [], invariants: [], exceptions: [], warnings } }, { card: head, essence, context: lf(text) }, { level, budget, contextNext: 'tải tệp .tgz đúng sha256 và đọc README của gói' });
}

// [2026-12-15 08:00 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-10 — thư viện framework: open_neuralese_frameworks@1 (library/_neuralese/frameworks-<repo>.json), mỗi mục = một bản phát hành ổn định
export const FRAMEWORKS_SCHEMA = 'open_neuralese_frameworks@1';
const FW_ID = /^[a-z0-9][a-z0-9.-]{0,99}@\d+\.\d+\.\d+$/;
/** Một mục thư viện từ release-manifest.json của bản phát hành ổn định (không có hậu tố -beta). */
export function frameworkItem(text, { repo, tag }) {
  const r = projectReleaseManifest(text, { level: 'context' });
  if (r.status !== 'OK') return { ok: false, errors: r.errors };
  const m = JSON.parse(text);
  if (m.source.repo !== repo) return { ok: false, errors: [`manifest của ${m.source.repo}, không phải ${repo}`] };
  if (tag !== `v${m.version}`) return { ok: false, errors: [`tag ${tag} không khớp phiên bản ${m.version}`] };
  if (!FW_ID.test(r.identity.asset_id)) return { ok: false, errors: [`bản ${m.version} không phải bản ổn định`] };
  const t = r.delivery.tokens_by_level;
  const card = projectReleaseManifest(text, { level: 'card' }).payload, essence = projectReleaseManifest(text, { level: 'essence' }).payload;
  const base = `https://github.com/${repo}/releases`;
  return { ok: true, item: {
    ref: `${repo}:${r.identity.asset_id}`, id: r.identity.asset_id, version: m.version, scope: 'content',
    url: `${base}/tag/${tag}`, fetch_url: `${base}/download/${tag}/release-manifest.json`,
    source_commit: m.source.commit, source_digest: r.provenance.source_digest,
    trust: { declared_by: 'source-repo', verification: null }, tokens: { card: t.card, essence: t.essence, context: t.context }, card, essence,
  } };
}
/** Kiểm khuôn tệp framework. Cùng kết luận với TOL_Neuralese::parse_frameworks (vector chung schema/open-neuralese/frameworks.vectors.json). */
export function checkFrameworks(d) {
  const e = [];
  const keys = (o, want) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === [...want].sort().join();
  const str = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max && !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v);
  const nat = (v) => Number.isInteger(v) && v >= 0 && v <= 1e6;
  if (!keys(d, ['schema_version', 'repo', 'items']) || d.schema_version !== FRAMEWORKS_SCHEMA) return ['schema_version'];
  if (!/^[\w.-]+\/[\w.-]+$/.test(d.repo) || !Array.isArray(d.items) || d.items.length > 200) return ['đầu tệp sai'];
  const seen = new Set();
  d.items.forEach((it, n) => {
    const bad = (m) => e.push(`item ${n}: ${m}`);
    if (!keys(it, ['ref', 'id', 'version', 'scope', 'url', 'fetch_url', 'source_commit', 'source_digest', 'trust', 'tokens', 'card', 'essence'])) return bad('thiếu hoặc thừa trường');
    if (!FW_ID.test(it.id ?? '') || it.ref !== `${d.repo}:${it.id}` || it.id.split('@')[1] !== it.version) bad('ref / id / version sai');
    else if (seen.has(it.id)) bad('trùng'); else seen.add(it.id);
    if (it.scope !== 'content') bad('scope sai');
    const base = `https://github.com/${d.repo}/releases`;
    if (it.url !== `${base}/tag/v${it.version}` || it.fetch_url !== `${base}/download/v${it.version}/release-manifest.json`) bad('url không theo bản phát hành của repo');
    if (!/^[0-9a-f]{40}$/.test(it.source_commit ?? '') || !/^sha256:[0-9a-f]{64}$/.test(it.source_digest ?? '')) bad('commit / digest sai');
    if (!keys(it.trust, ['declared_by', 'verification']) || it.trust.declared_by !== 'source-repo' || it.trust.verification !== null) bad('trust sai (thư viện không chứng nhận)');
    const k = it.tokens; if (!keys(k, ['card', 'essence', 'context']) || !nat(k.card) || !nat(k.essence) || !nat(k.context)) bad('tokens sai');
    if (!str(it.card, 2000) || !str(it.essence, 60000)) bad('card / essence sai');
    else if (!it.essence.includes(it.source_commit.slice(0, 7))) bad('essence không nêu commit nguồn');
  });
  return e;
}

// [2026-12-15 09:17 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 — thư viện contract: open_neuralese_contracts@1 (library/_neuralese/contracts-<repo>.json), mỗi mục = một schema JSON ở commit ghim (Q-ON-6)
export const CONTRACTS_SCHEMA = 'open_neuralese_contracts@1';
const CT_ID = /^[a-z0-9][a-z0-9-]{0,48}(\/[a-z0-9][a-z0-9-]{0,48}){0,3}$/;
const CT_PATH = /^(?!.*\.\.)(?!\/)[\w./-]{1,200}\.schema\.json$/;
// [2026-12-15 10:48 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 — evidence + failure-knowledge vào thư viện (Q-ON-6 bước 2–3): CÙNG khuôn mục và CÙNG bộ kiểm với contract,
//   chỉ khác schema tệp, mã, đường dẫn và hàm chiếu. Một bảng loại thay vì ba bản chép (PHP TOL_Neuralese giữ cùng bảng).
export const EVIDENCE_SCHEMA = 'open_neuralese_evidence@1';
export const FAILURE_LIB_SCHEMA = 'open_neuralese_failure@1';
export const EVIDENCE_KEEP = 5; // Q-ON-6: N phiếu gần nhất cho mỗi (kind, scope)
const FM_SUFFIX = '.failure-map.json';
export const ASSET_KINDS = {
  contract: { schema: CONTRACTS_SCHEMA, id: CT_ID, path: CT_PATH, project: (t, o) => projectJsonSchema(t, o), idOf: (r) => r.identity.asset_id },
  evidence: { schema: EVIDENCE_SCHEMA, id: /^[0-9]{8}T[0-9]{9}Z-[0-9a-f]{16}$/, path: /^(?!.*\.\.)ledger\/[\w./-]{1,200}\.json$/, project: (t, o) => projectEvidence(t, o), idOf: (r) => r.identity.asset_id },
  failure: { schema: FAILURE_LIB_SCHEMA, id: /^[A-Za-z0-9][\w-]{0,63}(\/[A-Za-z0-9][\w-]{0,63}){0,7}$/, path: /^(?!.*\.\.)(?!\/)[\w./-]{1,200}\.failure-map\.json$/,
    project: (t, o) => projectFailureMap(t, o), idOf: (r, path) => path.slice(0, -FM_SUFFIX.length) },
};
/** Một mục thư viện loại `kind` từ tệp nguồn ở commit `sha` của `repo`. Tệp sai khuôn ⇒ { ok: false } (người dựng báo và bỏ qua). */
export function assetItem(kind, text, { repo, sha, path }) {
  const K = ASSET_KINDS[kind]; if (!K) return { ok: false, errors: [`loại ${kind} lạ`] };
  if (!/^[0-9a-f]{40}$/.test(sha ?? '') || !K.path.test(path ?? '')) return { ok: false, errors: ['sha / path sai'] };
  const at = (level) => K.project(text, { repo, path, docCommit: sha, level });
  const r = at('context');
  if (r.status !== 'OK') return { ok: false, errors: r.errors ?? [r.status] };
  const id = K.idOf(r, path); if (!K.id.test(id ?? '')) return { ok: false, errors: [`mã ${id} không hợp lệ`] };
  const t3 = r.delivery.tokens_by_level;
  return { ok: true, item: {
    ref: `${repo}:${id}`, id, path, scope: 'content', url: `https://github.com/${repo}/blob/${sha}/${path}`, source_digest: r.provenance.source_digest,
    trust: { declared_by: 'source-repo', verification: null }, tokens: { card: t3.card, essence: t3.essence, context: t3.context },
    card: at('card').payload, essence: at('essence').payload,
  } };
}
/** Kiểm khuôn tệp thư viện loại `kind`. Cùng kết luận với TOL_Neuralese::parse_assets (vector chung schema/open-neuralese/*.vectors.json). */
export function checkAssetFile(kind, d) {
  const K = ASSET_KINDS[kind]; if (!K) return [`loại ${kind} lạ`];
  const e = [];
  const keys = (o, want) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === [...want].sort().join();
  const str = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max && !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v);
  const nat = (v) => Number.isInteger(v) && v >= 0 && v <= 1e6;
  if (!keys(d, ['schema_version', 'repo', 'source_sha', 'items']) || d.schema_version !== K.schema) return ['schema_version'];
  if (!/^[\w.-]+\/[\w.-]+$/.test(d.repo) || !/^[0-9a-f]{40}$/.test(d.source_sha) || !Array.isArray(d.items) || d.items.length > 500) return ['đầu tệp sai'];
  const seen = new Set();
  d.items.forEach((it, n) => {
    const bad = (m) => e.push(`item ${n}: ${m}`);
    if (!keys(it, ['ref', 'id', 'path', 'scope', 'url', 'source_digest', 'trust', 'tokens', 'card', 'essence'])) return bad('thiếu hoặc thừa trường');
    if (!K.id.test(it.id ?? '') || it.ref !== `${d.repo}:${it.id}`) bad('ref / id sai');
    else if (seen.has(it.id)) bad('trùng'); else seen.add(it.id);
    if (it.scope !== 'content') bad('scope sai');
    if (!K.path.test(it.path ?? '') || it.url !== `https://github.com/${d.repo}/blob/${d.source_sha}/${it.path}`) bad('url không ghim đúng commit / repo / đường dẫn');
    if (kind === 'failure' && it.path !== it.id + FM_SUFFIX) bad('mã phải là đường dẫn bỏ đuôi .failure-map.json');
    if (!/^sha256:[0-9a-f]{64}$/.test(it.source_digest ?? '')) bad('digest sai');
    if (!keys(it.trust, ['declared_by', 'verification']) || it.trust.declared_by !== 'source-repo' || it.trust.verification !== null) bad('trust sai (thư viện không chứng nhận)');
    const k = it.tokens; if (!keys(k, ['card', 'essence', 'context']) || !nat(k.card) || !nat(k.essence) || !nat(k.context)) bad('tokens sai');
    if (!str(it.card, 2000) || !str(it.essence, 60000)) bad('card / essence sai');
  });
  return e;
}
/** Một mục contract (giữ tên cũ cho người gọi ON-11 bước 1). */
export const contractItem = (text, o) => assetItem('contract', text, o);
/** Kiểm khuôn tệp contract (giữ tên cũ). */
export const checkContracts = (d) => checkAssetFile('contract', d);
/** Tên tệp thư viện ⇒ loại (frameworks- có bộ kiểm riêng). */
export const libraryKindOf = (name) => (name.startsWith('contracts-') ? 'contract' : name.startsWith('evidence-') ? 'evidence' : name.startsWith('failure-') ? 'failure' : null);

const runOf = (text) => { try { const j = JSON.parse(text); return j?.schema === 'bizcity_verification_run@1' ? j : null; } catch { return null; } };
/** Chọn nguồn theo loại từ danh sách {path, text}: evidence giữ EVIDENCE_KEEP phiếu mới nhất mỗi (kind, scope.name); failure bỏ dữ liệu thử. */
export function pickSources(kind, files) {
  if (kind === 'contract') return files.filter((f) => f.path.endsWith('.schema.json'));
  if (kind === 'failure') return files.filter((f) => f.path.endsWith('.failure-map.json') && !/(^|\/)(fixtures?|tests?|__tests__)\//.test(f.path));
  const groups = new Map();
  for (const f of files) { if (!f.path.startsWith('ledger/') || !f.path.endsWith('.json')) continue; const r = runOf(f.text); if (!r) continue;
    const k = `${r.kind}\u0000${r.scope?.name ?? ''}`; (groups.get(k) ?? groups.set(k, []).get(k)).push({ f, at: `${r.started_at ?? ''}\u0000${r.run_id ?? ''}` }); }
  return [...groups.values()].flatMap((g) => g.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, EVIDENCE_KEEP).map((x) => x.f));
}

/** Chọn adapter theo trường `schema` của tệp. Không nhận ra ⇒ null (người gọi báo UNSUPPORTED). */
export function projectFile(text, opts) {
  let s = null, js = false; try { const j = JSON.parse(text); s = j?.schema ?? null; js = typeof j?.$schema === 'string' || (typeof j?.$id === 'string' && /\/schema\//.test(j.$id)); } catch { /* không phải JSON */ }
  if (s === 'bizcity_verification_run@1') return projectEvidence(text, opts);
  if (s === 'bizcity_failure_map@1') return projectFailureMap(text, opts);
  if (s === 'bizcity_release_manifest@1') return projectReleaseManifest(text, opts); // ON-08d
  if (js) return projectJsonSchema(text, opts); // ON-08c
  return null;
}

export function assetsSelfTest(want) {
  const runText = readFileSync(join(ROOT, 'ledger/neuralese/20261215T081917092Z-592c70133f179fa1.json'), 'utf8');
  const mapText = readFileSync(join(ROOT, 'tools/fixtures/failure/good/web/PhieuForm.failure-map.json'), 'utf8');
  const opt = { repo: 'hoanganh8389/bizcity-platform', path: 'x.json', docCommit: 'd'.repeat(40) };
  const e = projectEvidence(runText, opt); const f = projectFailureMap(mapText, opt);
  want('ON-E1 evidence: khớp schema ở mọi mức và khi thiếu ngân sách', ['card', 'essence', 'context'].every((level) => checkEnvelope(projectEvidence(runText, { ...opt, level })).length === 0 && checkEnvelope(projectEvidence(runText, { ...opt, level, budget: 1 })).length === 0));
  want('ON-E2 evidence: kết quả là lời khai của repo, có số đo và commit đã chạy', e.status === 'OK' && e.identity.asset_type === 'evidence' && e.trust.verification === 'PASS' && e.trust.declared_by === 'source-repo' && e.provenance.sources_pinned_at === '0f6190ac0b41249438213d5550096f69517e3d8f' && e.payload.includes('neuralese.rules_lost = 0'));
  want('ON-E3 evidence: phiếu sai khuôn ⇒ INVALID (dùng checkRun sẵn có)', projectEvidence(runText.replace('"bizcity-platform/tools/silk.mjs"', '"bizcity-platform/tools/silk.mjs#x"'), opt).status === 'INVALID' && projectEvidence('{', opt).status === 'INVALID');
  want('ON-E4 evidence: thiếu ngân sách không lộ số đo', (() => { const t = projectEvidence(runText, { ...opt, budget: e.delivery.minimum_required_budget - 1 }); return t.status === 'BUDGET_TOO_SMALL' && !String(t.payload).includes('## Số đo'); })());
  want('ON-F1 failure: khớp schema ở mọi mức và khi thiếu ngân sách', ['card', 'essence', 'context'].every((level) => checkEnvelope(projectFailureMap(mapText, { ...opt, level })).length === 0 && checkEnvelope(projectFailureMap(mapText, { ...opt, level, budget: 1 })).length === 0));
  want('ON-F2 failure: mọi lỗi vào essence, hàng chặn là bất biến, hàng thiếu test là cảnh báo', f.status === 'OK' && f.constraints.rule_ids.length === 5 && ['MH05-01', 'MH05-05', 'PERIOD_LOCKED', 'Kỳ đã khoá'].every((x) => f.payload.includes(x)) && f.constraints.invariants.join() === 'MH05-01,MH05-02,MH05-03' && f.constraints.warnings.join() === 'MH05-04: chưa có test,MH05-05: chưa có test');
  want('ON-F3 failure: bản đồ sai khuôn ⇒ INVALID (schema sẵn có)', projectFailureMap(mapText.replace('"level": "block"', '"level": "nguy-hiem"'), opt).status === 'INVALID');
  want('ON-F4 failure: thẻ không đủ để làm, thiếu ngân sách không lộ gợi ý', projectFailureMap(mapText, { ...opt, level: 'card' }).delivery.sufficient_to_implement === false && !String(projectFailureMap(mapText, { ...opt, budget: f.delivery.minimum_required_budget - 1 }).payload).includes('Kỳ đã khoá'));
  { const m2 = JSON.parse(mapText); m2.rows[0].code = null; const g = projectFailureMap(JSON.stringify(m2), opt); want('ON-F5 failure: hàng chưa có mã vẫn chiếu được, keywords chỉ là chuỗi', g.status === 'OK' && checkEnvelope(g).length === 0 && g.semantics.keywords.every((k) => typeof k === 'string')); }
  want('ON-A1 chọn adapter theo schema; loại lạ ⇒ null', projectFile(runText, opt)?.identity.asset_type === 'evidence' && projectFile(mapText, opt)?.identity.asset_type === 'failure-knowledge' && projectFile('{"schema":"x@1"}', opt) === null);
  // [2026-12-15 05:48 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08c — ca kiểm hợp đồng từ JSON Schema
  { const sch = (p) => readFileSync(join(ROOT, p), 'utf8'); const o = (p) => ({ ...opt, path: p });
    const c = projectJsonSchema(sch('schema/spine/app-lock.schema.json'), o('schema/spine/app-lock.schema.json'));
    want('ON-C1 schema: hợp đồng có mã theo $id, tên trên dây là alias, essence có trường bắt buộc và $defs', c.status === 'OK' && checkEnvelope(c).length === 0 && c.identity.asset_type === 'contract' && c.identity.asset_id === 'spine/app-lock' && c.semantics.aliases[0] === 'bizcity_app_lock@1' && c.payload.includes('- digest*: →Sha256') && c.payload.includes('### LockModule') && c.constraints.invariants.includes('gốc.digest'));
    const a = projectJsonSchema(sch('schema/spine/sync.schema.json'), opt), b = projectJsonSchema(sch('schema/sync/delivery.schema.json'), opt);
    want('ON-C2 schema: hai schema cùng title vẫn ra hai mã khác nhau', a.identity.asset_id !== b.identity.asset_id && a.semantics.aliases[0] === 'bizcity_sync@1' && b.semantics.aliases[0] === 'bizcity_sync@1');
    const bad = projectJsonSchema(JSON.stringify({ $id: 'https://x/schema/y.schema.json', $defs: {} }), opt);
    want('ON-C3 schema: thiếu $schema / title ⇒ INVALID có lý do', bad.status === 'INVALID' && bad.errors.some((e) => e.startsWith('$.$schema')) && bad.errors.some((e) => e.startsWith('$.title')));
    const viaFile = projectFile(sch('schema/spine/app-lock.schema.json'), opt); const tight = projectFile(sch('schema/spine/app-lock.schema.json'), { ...opt, budget: viaFile.delivery.minimum_required_budget - 1 });
    want('ON-C4 schema: projectFile nhận ra JSON Schema; thiếu ngân sách không lộ $defs', viaFile?.identity.asset_type === 'contract' && tight.status === 'BUDGET_TOO_SMALL' && !String(tight.payload).includes('### LockModule')); }
  // [2026-12-15 05:59 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08d — ca kiểm framework (bản phát hành được ghim)
  { const relText = readFileSync(join(ROOT, 'tools/fixtures/neuralese/open-silk-0.9.0.release-manifest.json'), 'utf8');
    const r = projectFile(relText, opt);
    want('ON-R1 framework: một bản phát hành = một tài sản, mã repo@phiên bản, ghim commit nguồn, đủ 8 gói + cách ghim', r?.status === 'OK' && checkEnvelope(r).length === 0 && r.identity.asset_type === 'framework' && r.identity.asset_id === 'open-silk@0.9.0' && r.provenance.sources_pinned_at === '23bd2ae0c8d37bb1fbb6938172006fc01be89f8e' && r.semantics.keywords.length === 8 && r.payload.includes('releases/download/v0.9.0/bizcity-contracts-0.9.0.tgz') && r.payload.includes('@bizcity/server · bizcity-server-0.9.0.tgz'));
    const j = JSON.parse(relText); j.packages[1].bizcityDeps = ['@bizcity/khong-co']; const bad = projectReleaseManifest(JSON.stringify(j));
    const j2 = JSON.parse(relText); j2.packages[0].sha256 = 'abc'; const bad2 = projectReleaseManifest(JSON.stringify(j2));
    want('ON-R2 framework: phụ thuộc ngoài bản phát hành / sha256 sai dạng ⇒ INVALID có lý do', bad.status === 'INVALID' && bad.errors.some((e) => e.includes('@bizcity/khong-co')) && bad2.status === 'INVALID' && bad2.errors.some((e) => e.includes('sha256')));
    const tr = projectReleaseManifest(relText, { budget: r.delivery.minimum_required_budget - 1 });
    want('ON-R3 framework: ba mức khớp schema; không tự chứng nhận; thiếu ngân sách không lộ gói', ['card', 'essence', 'context'].every((level) => checkEnvelope(projectReleaseManifest(relText, { level })).length === 0) && r.trust.verification === null && tr.status === 'BUDGET_TOO_SMALL' && !String(tr.payload).includes('bizcity-server-0.9.0.tgz')); }
  // [2026-12-15 08:00 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-10 — thư viện framework (open_neuralese_frameworks@1): vector chung với PHP
  { const FV = JSON.parse(readFileSync(join(ROOT, 'schema/open-neuralese/frameworks.vectors.json'), 'utf8'));
    const j2 = JSON.parse(FV.source); j2.version = '0.9.1'; j2.source.commit = '1'.repeat(40); j2.install.base = j2.install.base.replace('v0.9.0', 'v0.9.1'); for (const p of j2.packages) p.file = p.file.replace('0.9.0', '0.9.1');
    const regen = [[JSON.stringify(j2), 'v0.9.1'], [FV.source, 'v0.9.0']].map(([x, tag]) => frameworkItem(x, { repo: 'hoanganh8389/open-silk', tag }).item);
    want('ON-K1 framework: vector khớp mã (sinh lại vector khi đổi phép chiếu)', JSON.stringify(regen) === JSON.stringify(FV.base.items) && checkFrameworks(FV.base).length === 0);
    const setp = (o, p, v) => { const k = p.split('.'); let y = o; for (const s of k.slice(0, -1)) y = y[s]; y[k.at(-1)] = v; };
    want('ON-K2 framework: mọi vector kiểm đúng kết luận', FV.cases.every((c) => { const d = structuredClone(FV.base); for (const [p, v] of c.patch) setp(d, p, v); return (checkFrameworks(d).length === 0) === c.valid; }));
    want('ON-K3 framework: chọn mức đúng vector; context trỏ tệp phát hành, không phải blob', FV.select.every((s) => { const it = FV.base.items[s.item]; const r = selectLevel(it, { level: s.level, budget: s.budget }); const e = s.expect; return r.status === e.status && r.level === e.level && r.completeness === e.completeness && r.minimum_required_budget === e.minimum_required_budget && r.fetch === e.fetch && (e.payload_is === null ? r.payload === null : r.payload === it[e.payload_is]); }) && selectLevel(FV.base.items[0], { level: 'context' }).fetch.endsWith('/releases/download/v0.9.1/release-manifest.json'));
    const beta = JSON.parse(FV.source); beta.version = '0.9.0-beta.1';
    want('ON-K4 framework: bản beta / tag lệch / repo khác bị từ chối khi dựng', !frameworkItem(JSON.stringify(beta), { repo: 'hoanganh8389/open-silk', tag: 'v0.9.0-beta.1' }).ok && !frameworkItem(FV.source, { repo: 'hoanganh8389/open-silk', tag: 'v0.9.9' }).ok && !frameworkItem(FV.source, { repo: 'x/y', tag: 'v0.9.0' }).ok); }
  // [2026-12-15 09:17 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 — thư viện contract: vector chung với PHP
  { const CV = JSON.parse(readFileSync(join(ROOT, 'schema/open-neuralese/contracts.vectors.json'), 'utf8'));
    const regen = CV.sources.map((s) => contractItem(s.text, { repo: CV.base.repo, sha: CV.base.source_sha, path: s.path }).item);
    want('ON-C5 contract: vector khớp mã (sinh lại vector khi đổi phép chiếu)', JSON.stringify(regen) === JSON.stringify(CV.base.items) && checkContracts(CV.base).length === 0);
    const setp = (o, p, v) => { const k = p.split('.'); let y = o; for (const s of k.slice(0, -1)) y = y[s]; y[k.at(-1)] = v; };
    want('ON-C6 contract: mọi vector kiểm đúng kết luận', CV.cases.every((c) => { const d = structuredClone(CV.base); for (const [p, v] of c.patch) setp(d, p, v); return (checkContracts(d).length === 0) === c.valid; }));
    want('ON-C7 contract: chọn mức đúng vector; context trỏ blob ghim commit', CV.select.every((s) => { const it = CV.base.items[s.item]; const r = selectLevel(it, { level: s.level, budget: s.budget }); const e = s.expect; return r.status === e.status && r.level === e.level && r.completeness === e.completeness && r.minimum_required_budget === e.minimum_required_budget && r.fetch === e.fetch && (e.payload_is === null ? r.payload === null : r.payload === it[e.payload_is]); }));
    want('ON-C8 contract: schema không có $id dưới /schema/, sha hỏng hoặc đường dẫn lên trên bị từ chối khi dựng', !contractItem('{"$schema":"https://json-schema.org/draft/2020-12/schema","title":"x@1","type":"object"}', { repo: 'o/r', sha: CV.base.source_sha, path: 'schema/x.schema.json' }).ok && !contractItem(CV.sources[0].text, { repo: 'o/r', sha: 'abc', path: 'schema/x.schema.json' }).ok && !contractItem(CV.sources[0].text, { repo: 'o/r', sha: CV.base.source_sha, path: '../x.schema.json' }).ok); }
  // [2026-12-15 09:18 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 — tệp thư viện đã commit phải qua đúng bộ kiểm của loại (trước đây chỉ vector, tệp thật không được kiểm)
  { const dir = join(ROOT, 'library/_neuralese'); const names = existsSync(dir) ? readdirSync(dir).sort() : [];
    const bad = []; let n = 0;
    for (const nm of names) { const d = JSON.parse(readFileSync(join(dir, nm), 'utf8')); n++; const e = nm.startsWith('frameworks-') ? checkFrameworks(d) : libraryKindOf(nm) ? checkAssetFile(libraryKindOf(nm), d) : null; if (e === null) bad.push(`${nm}: tên tệp lạ`); else if (e.length) bad.push(`${nm}: ${e[0]}`); else if (nm !== `${nm.split('-')[0]}-${d.repo.split('/')[1].toLowerCase()}.json`) bad.push(`${nm}: tên không theo repo`); }
    want('ON-C9 thư viện thật: mọi tệp library/_neuralese/ qua bộ kiểm của loại, tên theo repo' + (bad.length ? ' — ' + bad.join('; ') : ''), n >= 1 && bad.length === 0); }
  // [2026-12-15 10:48 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 — evidence + failure trong thư viện: vector chung với PHP, chọn nguồn
  for (const [kind, tag] of [['evidence', 'EV'], ['failure', 'FK']]) {
    const V = JSON.parse(readFileSync(join(ROOT, `schema/open-neuralese/${kind}.vectors.json`), 'utf8'));
    const regen = V.sources.map((s) => assetItem(kind, s.text, { repo: V.base.repo, sha: V.base.source_sha, path: s.path }).item);
    want(`ON-${tag}1 ${kind}: vector khớp mã (sinh lại vector khi đổi phép chiếu)`, JSON.stringify(regen) === JSON.stringify(V.base.items) && checkAssetFile(kind, V.base).length === 0);
    const setp = (o, p, v) => { const k = p.split('.'); let y = o; for (const s of k.slice(0, -1)) y = y[s]; y[k.at(-1)] = v; };
    want(`ON-${tag}2 ${kind}: mọi vector kiểm đúng kết luận`, V.cases.length >= 15 && V.cases.every((c) => { const d = structuredClone(V.base); for (const [p, v] of c.patch) setp(d, p, v); return (checkAssetFile(kind, d).length === 0) === c.valid; }));
    want(`ON-${tag}3 ${kind}: chọn mức đúng vector; context trỏ blob ghim`, V.select.every((s) => { const it = V.base.items[s.item]; const r = selectLevel(it, { level: s.level, budget: s.budget }); const e = s.expect;
      const pi = r.payload === it.essence ? 'essence' : r.payload === it.card ? 'card' : r.payload === null ? null : 'other';
      return r.status === e.status && r.level === e.level && r.completeness === e.completeness && r.minimum_required_budget === e.minimum_required_budget && r.fetch === e.fetch && pi === e.payload_is; }));
    want(`ON-${tag}4 ${kind}: tệp loại khác không lọt (schema_version của loại)`, checkAssetFile(kind, { ...V.base, schema_version: 'open_neuralese_contracts@1' }).length > 0 && checkAssetFile('contract', V.base).length > 0);
  }
  { const run = (kind, at, name, id) => ({ path: `ledger/x/${id}.json`, text: JSON.stringify({ schema: 'bizcity_verification_run@1', kind, run_id: id, started_at: at, scope: { name } }) });
    const files = [...Array.from({ length: 7 }, (_, i) => run('checker', `2026-12-1${i}T00:00:00Z`, 'lint', `a${i}`)), run('test', '2026-12-01T00:00:00Z', 'lint', 'b0'), { path: 'ledger/x/note.json', text: '{"x":1}' }];
    const got = pickSources('evidence', files).map((f) => f.path.slice(9, -5)).sort().join();
    want('ON-EV5 evidence: giữ EVIDENCE_KEEP phiếu mới nhất mỗi (kind, scope), nhóm khác không bị cắt, tệp không phải phiếu bị bỏ', got === 'a2,a3,a4,a5,a6,b0');
    const fm = pickSources('failure', ['web/A.failure-map.json', 'tools/fixtures/web/B.failure-map.json', 'x/test/C.failure-map.json', 'web/D.json'].map((path) => ({ path, text: '' }))).map((f) => f.path);
    want('ON-FK5 failure: bỏ dữ liệu thử (fixtures/, test/) và tệp không phải bản đồ lỗi', fm.join() === 'web/A.failure-map.json'); }
  want('ON-A2 tất định + CRLF không đổi digest', JSON.stringify(projectFile(mapText, opt)) === JSON.stringify(projectFile(mapText, opt)) && projectFile(mapText, opt).provenance.source_digest === projectFile(lf(mapText).replace(/\n/g, '\r\n'), opt).provenance.source_digest);
}
