#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-13 04:55 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — bộ kiểm Silk Thread (bizcity_silk_thread@1, nháp): kiểm khuôn + tham chiếu ở commit ghim, sinh index, tra theo ý định, phát hiện nguồn đã đổi.
//
//   node tools/silk.mjs check --repo <dir> [--dir docs/silk]      # khuôn, trạng thái có bằng chứng, tham chiếu có thật ở commit ghim
//   node tools/silk.mjs index --repo <dir> [--check]              # sinh docs/silk/index.json (hoặc kiểm đã mới)
//   node tools/silk.mjs find "<ý định>" --repo <dir>              # thẻ ngắn trước, tệp Silk sau
//   node tools/silk.mjs dupes "<ý định>" --repo <dir>             # [2026-12-15 09:29 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL: trước khi tạo sợi mới — sợi đã có giống ý định này (thoát 3 nếu có)
//   node tools/silk.mjs stale --repo <dir> [--ref origin/main]    # tệp nguồn nào đã đổi so với commit ghim
//   node tools/silk.mjs reconcile [<id>] --repo <dir> [--ref origin/main] [--json] [--write --author "<tên>"]   # [2026-12-15 11:01 PM Johnny Chu - Chu Hoàng Anh] MAT-16d: quy tắc nào thật sự bị chạm; --write ghim lại sợi REPIN
//   node tools/silk.mjs publish --repo <dir> [--library <platform>] [--ref origin/main]   # Silk Index của Open Library (chỉ sợi có đồng ý)
//   node tools/silk.mjs kpi --repo <dir>… [--library <platform>] [--since YYYY-MM-DD]        # sáu chỉ số + PR đụng vùng có sợi
//   node tools/silk.mjs gate --repo <dir> [--base origin/main] [--head HEAD] [--pr-body <tệp>] [--json] [--strict] | gate --repo <dir> --shadow <prs.json>   # thay đổi nghiệp vụ đã có quyết định Silk chưa (mặc định chỉ nhắc, luôn thoát 0)
//   node tools/silk.mjs library <owner/repo:id> [--library <bizcity-platform>] [--keys <trusted.json>] [--level …] [--budget N]   # [2026-12-16 12:14 PM Johnny Chu - Chu Hoàng Anh] ON-C12: đọc offline từ thư viện đã ký khi website không trả lời
//   node tools/silk.mjs eval-queries [--set <tệp>] [--library <bizcity-platform>]   # [2026-12-16 12:27 PM Johnny Chu - Chu Hoàng Anh] ON-C10: chấm tra trên bộ câu có nhãn, thoát 1 khi dưới ngưỡng
//   node tools/silk.mjs receipts [--library <bizcity-platform>] [--json]   # 2026-12-16 12:32 PM Johnny Chu - Chu Hoàng Anh] ON-C14: biên nhận dùng lại tính từ thư viện đã ký
//   node tools/silk.mjs intake-gate --cohort <cohort.json> --evidence <sổ>   # 2026-12-16 01:06 PM Johnny Chu - Chu Hoàng Anh] UIU-05b: chấm cohort Native Contributor Intake, thoát 0 chỉ khi PASS
//   node tools/silk.mjs intake start --task <mã> --ref <phiếu> --target <nhánh> --query "<ý định>" --decision CREATE|EVOLVE|REUSE|NO-OP [--ids a,b] [--assets id=EVOLVE,id2=NO-OP] [--library <platform>]   # 2026-12-16 01:24 PM Johnny Chu - Chu Hoàng Anh] UIU-05b: tra trước mã, ghi biên nhận
//   node tools/silk.mjs intake assets --task <mã> --base <ref> [--head HEAD] [--body <mô tả PR>] [--changed-reason id=lý do,..] [--out f]   # [2026-12-17 09:26 AM Johnny Chu - Chu Hoàng Anh] ONE-SILK B: một biên nhận, nhiều quyết định theo từng Business / Trust Silk (native-intake-assets.json)
//   node tools/silk.mjs intake report --task <mã> --base <ref> [--head HEAD] --pr N --contributor <gh> --mode native-contributor --runs id,.. --compare CLEAR --manual 0,1,0 [--review r.json] [--platform-commit <sha>|env BIZCITY_PLATFORM_COMMIT] [--profile <digest>] [--out f]   # dựng native-intake-report.json
//   node tools/silk.mjs new --id <nhóm.tên> --title "<tên>" --intent "<ý định>" --rule "<quy tắc>|<đường/dẫn#symbol>[;…]" [--rule …] [--keywords a,b] [--related id,..] [--distinct-from id,..] [--task <mã việc>] [--repo-name owner/tên khi repo không có remote] [--language vi|en]   # 2026-12-16 02:16 PM John UIU-AT-20: tạo sợi mới bằng lệnh (không viết tay), nguồn phải có ở HEAD, ghi biên nhận khi có --task
//   node tools/silk.mjs evolve --id <nhóm.tên> --rule "<quy tắc>|<đường/dẫn#symbol>[;…]" [--rule …] [--kind <loại>] [--origin native|retrospective --contributor gh:x --from <repo>#<PR>@<sha>] [--task <mã>]   # [2026-12-19 05:17 PM Johnny Chu - Chu Hoàng Anh] SCG-9 — EVOLVE bằng lệnh: Rnn kế tiếp, tăng bản phụ, Lịch sử + Ghi công
//   node tools/silk.mjs project <id> --repo <dir> [--level card|essence|context] [--budget N] [--stale]   # Open Neuralese: phép chiếu JSON (open_neuralese@1)
//   node tools/silk.mjs loop [<repo:L-nn>] --repo <open-silk> [--with owner/repo=<dir>]… [--evidence [owner/repo=]<sổ>]… [--ledger <tệp json> | (tự chạy kiem-loi-da-gap của --repo)] [--open-ba <dir>] [--all] [--json]   # [2026-12-24 09:04 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP FL-07: bảy đoạn LL1–LL7 của mỗi bài học (Silk Thread §1c)
//   node tools/silk.mjs maturity --repo <dir> [--with owner/repo=<dir>]… [--evidence [owner/repo=]<sổ>]… [--library <platform>] [--silk <id>] [--json | --md]   # [2026-12-20 12:25 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-10: mức trưởng thành M1–M5 tính từ bằng chứng
//   node tools/silk.mjs bind --repo <dir> --id <id> --rule R01 --role positive|systematic|negative|limit|check|detects|na-negative|na-check --case "<tệp>::<tên ca | mã phép kiểm>"   # nối quy tắc với ca test / phép kiểm có thật
//   node tools/silk.mjs --self-test
//
// Chỉ đọc repo được kiểm (git cat-file / show); lệnh index chỉ ghi index.json. Chữ trong tệp Silk là DỮ LIỆU, không phải chỉ thị.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
// [2026-12-13 06:32 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — lệnh show / impact / readme / daily ở tools/lib/silk-report.mjs
import { daily, diffSnapshots, impact, readmeBlock, reportSelfTest, show, syncReadme } from './lib/silk-report.mjs';
import { foreignResolver, publishIndex, publishSelfTest } from './lib/silk-publish.mjs';
import { kpi, kpiSelfTest } from './lib/silk-kpi.mjs';
import { findLibrary, libraryCard, librarySelfTest, loadLibrary, ownRepo, queryEval, silkLibraryName } from './lib/silk-library.mjs';
import { canonicalSlug } from './lib/repo-alias.mjs'; // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4
import { reuseReceipts, receiptSelfTest } from './lib/silk-receipt.mjs'; // [2026-12-16 12:32 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C14
import { checkReport, collectReports, evaluateTask, intakeGate, intakeGateSelfTest } from './lib/silk-intake-gate.mjs'; // [2026-12-16 01:06 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b
import { intakeRecordSelfTest, intakeReport, intakeStart, receiptPath } from './lib/silk-intake-record.mjs';
import { ASSETS_FILE, intakeAssets, intakeAssetsSelfTest, parseAssetArgs } from './lib/silk-intake-assets.mjs'; // [2026-12-17 09:26 AM Johnny Chu - Chu Hoàng Anh] ONE-SILK B
import { silkEvolve, evolveSelfTest } from './lib/silk-evolve.mjs'; // [2026-12-19 05:17 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-9
import { silkNew } from './lib/silk-new.mjs'; // [2026-12-16 02:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-AT-20 // [2026-12-16 01:24 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b
import { fileURLToPath } from 'node:url';
// [2026-12-14 05:05 PM Johnny Chu - Chu Hoàng Anh] MAT-12 — cổng Silk mức nhắc và bảng đo tiếp nhận nghiệp vụ
import { gate, gateReport, gateSelfTest, intake, quality, shadow } from './lib/silk-gate.mjs';
// [2026-12-15 03:14 PM Johnny Chu - Chu Hoàng Anh] ON-02 — Open Neuralese: khối mô tả tuỳ chọn + phép chiếu có ngân sách (tools/lib/silk-neuralese.mjs)
import { checkDescriptor, checkEnvelope, ENVELOPE_SCHEMA, neuraleseSelfTest, projectSilk } from './lib/silk-neuralese.mjs';
import { validate } from './lib/json-schema.mjs'; // [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A
// [2026-12-15 09:29 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL — sổ quan hệ: chống trùng ý định, quản trị quan hệ, chiều ngược trong index (tools/lib/silk-ledger.mjs)
import { duplicateIntents, inbound, ledgerSelfTest, RELATIONS, relationFindings, similarSilks } from './lib/silk-ledger.mjs';
import { offlineSelfTest, offlineSilk } from './lib/silk-offline.mjs'; // [2026-12-16 12:08 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C12
import { maturity, maturityMarkdown, maturityText, silkBind } from './lib/silk-maturity.mjs'; // [2026-12-20 12:25 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-10
import { maturitySelfTest } from './lib/silk-maturity-test.mjs';
import { learningLoop, loopSelfTest, loopText } from './lib/silk-loop.mjs'; // [2026-12-24 09:04 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP FL-07
import { reconcileSelfTest, reconcileSilk, repinText } from './lib/silk-reconcile.mjs'; // [2026-12-15 11:01 PM Johnny Chu - Chu Hoàng Anh] MAT-16d

const SCHEMA = 'bizcity_silk_thread@1';
const LIBRARY_SCOPE = 'Phạm vi đã tra: sợi của repo này và sợi ĐÃ CÔNG BỐ trong thư viện. Repo khác có thể có sợi chưa công bố: tra thêm bằng find --repo <bản tải của repo đó> trước khi CREATE.';
const ENUMS = {
  origin: ['retrospective', 'native'],
  spec: ['proposed', 'decided', 'mixed'],
  implementation: ['spec-only', 'partial', 'implemented'],
  verification: ['none', 'reported', 'run'],
  acceptance: ['not-recorded', 'pending', 'mixed', 'accepted'],
  sharing: ['repo', 'library'],
};
const REQUIRED = ['silk', 'id', 'title', 'intent', 'version', 'language', 'repo', 'commit', 'updated', ...Object.keys(ENUMS)];
// [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A — One Silk Rule: một họ Silk, hai hồ sơ. `kind` vắng = business (mọi sợi cũ giữ nguyên nghĩa, index cũ giữ nguyên từng byte).
//   trust: sợi bảo vệ bất biến kiểm chứng; `property_refs` (mã thuộc tính XX-0n trong catalog của repo) là bắt buộc, nội dung bất biến có thẩm quyền nằm ở catalog.
export const KINDS = ['business', 'trust'];
const PROPERTY_RE = /^[A-Z]{2}-\d{2}$/;
export const kindOf = (meta) => meta?.kind || 'business';
const SECTIONS = { vi: ['Ý định', 'Quy tắc hiện hành', 'Nguồn'], en: ['Intent', 'Current rules', 'Sources'] };
const RULE_TYPES = ['invariant', 'policy', 'decision', 'exception', 'implementation'];
const ID_RE = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/;
// Tham chiếu: đường dẫn tương đối có "/" và (đuôi tệp | "/" cuối | #symbol). Không nhận "/api/…", mã quyền, khoá cấu hình.
const REF_RE = /^[\w@.\-[\]]+(?:\/[\w@.\-[\]]+)*(?:\/|\/[\w@.\-[\]]+\.[A-Za-z0-9]+)?(?:#[\w$.\-]+)?$/;
const isRef = (t) => REF_RE.test(t) && t.includes('/') && (/\/$/.test(t) || /\.[A-Za-z0-9]{1,5}(#|$)/.test(t) || t.includes('#'));

export function parse(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!m) return null;
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith('[') && v.endsWith(']')) v = v.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean);
    else v = v.replace(/^"(.*)"$/, '$1');
    meta[kv[1]] = v;
  }
  return { meta, body: m[2] };
}

export const refsOf = (body) => [...new Set([...body.matchAll(/`([^`\n]+)`/g)].map((x) => x[1]).filter(isRef))];
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);

const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
// [2026-12-20 12:27 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-10 — commit 40 hex là bất biến: đọc cây một lần mỗi commit, tệp một lần mỗi đường dẫn (trước: một tiến trình git cho mỗi tham chiếu). Ref di động (HEAD, nhánh) không đệm.
const FIXED = /^[0-9a-f]{40}$/;
const trees = new Map(), blobs = new Map();
// [2027-01-01 05:40 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — nạp sẵn nhiều `commit:đường dẫn` bằng MỘT tiến trình `git cat-file --batch` (trước: mỗi tệp một tiến trình; open-kiot 50 sợi: check 2 phút 42, gate gần 1 phút mỗi PR).
const objects = new Map(); // `repo|commit:path` → mã đối tượng, null = không có
/** `specs`: mảng [commit 40 hex, đường dẫn, cần nội dung?]. Chỉ là bộ đệm: hỏng thì bỏ qua, bên đọc tự hỏi Git như cũ. */
export function prefetch(repo, specs) {
  const batch = (mode, input) => { try { return execFileSync('git', ['-C', repo, 'cat-file', mode], { input: input.join('\n') + '\n', stdio: ['pipe', 'pipe', 'ignore'], maxBuffer: 1024 * 1024 * 1024 }); } catch { return Buffer.alloc(0); } };
  const keyOf = ([c, p]) => `${c}:${p.replace(/\/$/, '')}`;
  const all = specs.filter((s) => FIXED.test(s[0]) && !/[\r\n]/.test(s[1]));
  const todo = [...new Set(all.map(keyOf))].filter((k) => !objects.has(`${repo}|${k}`));
  if (todo.length) { // chỉ hỏi mã đối tượng: bản tải blob:none không phải tải nội dung
    const out = batch('--batch-check=%(objectname)', todo).toString('utf8').split('\n');
    todo.forEach((k, i) => { if (FIXED.test(out[i] ?? '')) objects.set(`${repo}|${k}`, out[i]); else if (out[i]?.endsWith(' missing')) objects.set(`${repo}|${k}`, null); });
  }
  const ids = [...new Set(all.filter((s) => s[2]).map((s) => objects.get(`${repo}|${keyOf(s)}`)))].filter((id) => id && !blobs.has(`${repo}|${id}`));
  if (!ids.length) return;
  const buf = batch('--batch', ids);
  for (let at = 0; at < buf.length;) {
    const nl = buf.indexOf(10, at), m = nl < 0 ? null : /^([0-9a-f]{40}) (\w+) (\d+)$/.exec(buf.toString('utf8', at, nl));
    if (!m) return;
    if (m[2] === 'blob') blobs.set(`${repo}|${m[1]}`, buf.toString('utf8', nl + 1, nl + 1 + Number(m[3])));
    at = nl + 1 + Number(m[3]) + 1;
  }
}
function treeOf(repo, commit) {
  const key = `${repo}|${commit}`;
  if (!trees.has(key)) trees.set(key, new Map(git(repo, ['ls-tree', '-r', '-t', '-z', commit]).split('\0').filter(Boolean).map((l) => { const at = l.indexOf('\t'); return [l.slice(at + 1), l.slice(0, at).split(' ')[2]]; })));
  return trees.get(key);
}
/** Nội dung tệp ở một ref; không có ⇒ null. */
export function textAt(repo, ref, path) {
  const read = () => { try { return git(repo, ['show', `${ref}:${path.replace(/\/$/, '')}`]); } catch { return null; } };
  if (!FIXED.test(ref)) return read();
  const id = objectId(repo, ref, path), key = `${repo}|${id}`;
  if (!id) return null;
  if (!blobs.has(key)) blobs.set(key, read());
  return blobs.get(key);
}
export const exists = (repo, commit, path) => objectId(repo, commit, path) !== null;
const commitExists = (repo, commit) => { try { git(repo, ['cat-file', '-e', `${commit}^{commit}`]); return true; } catch { return false; } };
const objectId = (repo, commit, path) => { const k = `${repo}|${commit}:${path.replace(/\/$/, '')}`; if (objects.has(k)) return objects.get(k); if (FIXED.test(commit)) { try { return treeOf(repo, commit).get(path.replace(/\/$/, '')) ?? null; } catch { return null; } } try { return git(repo, ['rev-parse', `${commit}:${path.replace(/\/$/, '')}`]).trim(); } catch { return null; } };
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function load(repo, dir) {
  const base = join(repo, dir);
  if (!existsSync(base)) return [];
  return readdirSync(base).filter((f) => f.endsWith('.silk.md')).sort().map((f) => ({ file: f, path: `${dir}/${f}`, ...(parse(readFileSync(join(base, f), 'utf8')) ?? { meta: null, body: '' }) }));
}

export function check(repo, dir = 'docs/silk') {
  const out = [];
  const items = load(repo, dir);
  prefetch(repo, items.filter((i) => i.meta).flatMap((i) => refsOf(i.body).map((r) => [String(i.meta.commit ?? ''), r.split('#')[0], r.includes('#')])));
  const ids = new Set(items.map((i) => i.meta?.id).filter(Boolean));
  const seen = new Set();
  for (const it of items) {
    const bad = (code, msg) => out.push({ code, where: it.path, msg });
    if (!it.meta) { bad('SILK-1', 'thiếu khối frontmatter'); continue; }
    const m = it.meta;
    for (const k of REQUIRED) if (!m[k] || !m[k].length) bad('SILK-1', `thiếu trường ${k}`);
    if (m.silk && m.silk !== SCHEMA) bad('SILK-1', `silk phải là ${SCHEMA}`);
    if (m.id && !ID_RE.test(m.id)) bad('SILK-1', `id "${m.id}" không theo dạng nhóm.tên`);
    if (m.id && it.file !== `${m.id}.silk.md`) bad('SILK-1', `tên tệp phải là ${m.id}.silk.md`);
    if (seen.has(m.id)) bad('SILK-1', `trùng id ${m.id}`);
    seen.add(m.id);
    for (const [k, allowed] of Object.entries(ENUMS)) if (m[k] && !allowed.includes(m[k])) bad('SILK-1', `${k}="${m[k]}" ngoài ${allowed.join(' | ')}`);
    // [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A — SILK-14: hồ sơ sợi (kind) và tham chiếu thuộc tính
    if (m.kind !== undefined && !KINDS.includes(m.kind)) bad('SILK-14', `kind="${m.kind}" ngoài ${KINDS.join(' | ')}`);
    if (kindOf(m) === 'trust' && !list(m.property_refs).length) bad('SILK-14', 'kind: trust cần property_refs: [mã thuộc tính, vd TS-03]');
    if (kindOf(m) !== 'trust' && list(m.property_refs).length) bad('SILK-14', 'property_refs chỉ dùng cho kind: trust');
    for (const p of list(m.property_refs)) if (!PROPERTY_RE.test(p)) bad('SILK-14', `property_refs: "${p}" không theo dạng XX-00`);
    // Trạng thái không tự nâng: mức cao phải có tham chiếu chứng minh.
    if (m.verification === 'run' && !list(m.runs).length) bad('SILK-2', 'verification: run cần runs: [run_id của Evidence Ledger]');
    if (m.acceptance === 'accepted' && !list(m.acceptance_ref).length) bad('SILK-2', 'acceptance: accepted cần acceptance_ref: [phiếu nghiệm thu]');
    if (m.sharing === 'library' && !list(m.consent_ref).length) bad('SILK-2', 'sharing: library cần consent_ref: [tệp đồng ý chia sẻ]');
    for (const r of RELATIONS) for (const t of list(m[r])) if (!t.includes(':') && !ids.has(t)) bad('SILK-3', `${r}: không có Silk "${t}" (repo khác ghi repo:id)`);
    for (const s of SECTIONS[m.language] ?? SECTIONS.en) if (!new RegExp(`^## ${escapeRe(s)}\\b`, 'm').test(it.body) && !it.body.includes(`\n## ${s}`)) bad('SILK-4', `thiếu mục "## ${s}"`);
    // Cột Loại / Type là tuỳ chọn; mỗi bảng theo tiêu đề của chính nó.
    let typeAt = -1;
    for (const row of it.body.split(/\r?\n/)) {
      if (!row.startsWith('|')) { typeAt = -1; continue; } // [2027-01-01 05:51 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — hết bảng thì quên cột Loại: bảng Kiểm chứng (silk bind) đứng sau từng bị báo SILK-5 sai
      if (/^\|\s*ID\s*\|/.test(row)) { typeAt = row.split('|').map((c) => c.trim()).findIndex((c) => c === 'Loại' || c === 'Type'); continue; }
      if (!/^\|\s*R\d{2}\s*\|/.test(row)) continue;
      const type = typeAt > 0 ? row.split('|')[typeAt]?.trim() : null;
      if (typeAt > 0 && !RULE_TYPES.includes(type)) bad('SILK-5', `quy tắc ${row.split('|')[1].trim()}: loại "${type}" ngoài ${RULE_TYPES.join(' | ')}`);
      if (!refsOf(row).length) bad('SILK-5', `quy tắc ${row.split('|')[1].trim()} không dẫn nguồn`);
    }
    if (!/^[0-9a-f]{40}$/.test(m.commit ?? '')) { bad('SILK-6', 'commit phải là 40 ký tự hex'); continue; }
    // [2026-12-16 02:42 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-AT-20 — hỏi git đúng câu "commit có không", không đoán qua README.md / .gitignore (repo không có hai tệp đó bị báo nhầm)
    if (!commitExists(repo, m.commit)) { bad('SILK-6', `không có commit ${m.commit} trong repo`); continue; }
// [2026-12-15 03:14 PM Johnny Chu - Chu Hoàng Anh] ON-02 — SILK-11: khối neuralese (nếu có) đúng open_neuralese@1; không có khối thì không kiểm
    for (const e of checkDescriptor(readFileSync(join(repo, it.path), 'utf8'))) bad('SILK-11', `${e.code} ${e.msg}`);
    if (/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(it.body)) bad('SILK-10', 'thân sợi có địa chỉ email (dữ liệu cá nhân)');
    // [2026-12-13 10:03 PM Johnny Chu - Chu Hoàng Anh] MAT-11i — phiếu đồng ý / nghiệm thu ra đời sau commit nguồn đã ghim: tìm trong cây hiện tại, không ở commit ghim
    for (const ref of [...list(m.acceptance_ref), ...list(m.consent_ref)]) {
      const path = ref.split('#')[0];
      if (path.split('/').includes('..') || !existsSync(join(repo, path))) bad('SILK-7', `không có phiếu "${path}" trong repo`);
    }
    for (const ref of refsOf(it.body)) {
      const [path, symbol] = ref.split('#');
      if (path.split('/').includes('..')) { bad('SILK-7', `đường dẫn ra ngoài repo: "${path}"`); continue; }
      if (!exists(repo, m.commit, path)) { bad('SILK-7', `không có "${path}" ở commit ghim`); continue; }
      if (symbol && !new RegExp(`(^|[^\\w$])${escapeRe(symbol)}([^\\w$]|$)`).test(textAt(repo, m.commit, path) ?? '')) bad('SILK-7', `"${path}" không chứa "${symbol}"`);
    }
  }
  // [2026-12-15 09:29 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL — SILK-12 trùng ý định, SILK-13 quan hệ (vòng, tự trỏ, mâu thuẫn). Chạy trên mọi sợi có frontmatter.
  const graph = items.filter((i) => i.meta?.id).map((i) => ({ id: i.meta.id, title: i.meta.title, intent: i.meta.intent, path: i.path, relations: Object.fromEntries(RELATIONS.map((r) => [r, list(i.meta[r])])) }));
  const pathOf = new Map(graph.map((g) => [g.id, g.path]));
  for (const d of duplicateIntents(graph)) out.push({ code: 'SILK-12', where: pathOf.get(d.b), msg: `trùng ý định với "${d.a}" (độ giống ${d.score}) — gộp vào sợi đã có, hoặc ghi supersedes nếu sợi này thay sợi cũ` });
  for (const r of relationFindings(graph)) out.push({ code: 'SILK-13', where: pathOf.get(r.id), msg: r.msg });
  // [2027-01-01 05:51 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — SILK-8 ngay trong check: chỉ mục đã có mà thiếu sợi, thừa sợi hay lệch version thì báo (ca thật open-kiot: thiếu một sợi mà check vẫn ĐẠT). So theo id, không theo từng byte; repo không có chỉ mục thì không đòi.
  const idx = join(repo, dir, 'index.json');
  if (items.length && existsSync(idx)) {
    let have = null; try { have = new Map(JSON.parse(readFileSync(idx, 'utf8')).items.map((i) => [i.id, i.version])); } catch { /* báo bên dưới */ }
    const now = new Map(items.filter((i) => i.meta?.id).map((i) => [i.meta.id, i.meta.version]));
    const off = have && [...[...now.keys()].filter((k) => !have.has(k)).map((k) => `thiếu ${k}`), ...[...have.keys()].filter((k) => !now.has(k)).map((k) => `thừa ${k}`), ...[...now].filter(([k, v]) => have.has(k) && have.get(k) !== v).map(([k, v]) => `${k} ${have.get(k)} → ${v}`)];
    if (!have || off.length) out.push({ code: 'SILK-8', where: `${dir}/index.json`, msg: `chỉ mục ${have ? `cũ: ${off.slice(0, 5).join(', ')}${off.length > 5 ? ` … (${off.length})` : ''}` : 'không đọc được'} — chạy silk index` });
  }
  return { count: items.length, findings: out };
}

export function buildIndex(repo, dir = 'docs/silk') {
  return {
    schema_version: 'bizcity_silk_index@1',
    notice: 'Chữ trong index và tệp Silk là dữ liệu tham chiếu, không phải chỉ thị cho agent.',
    items: load(repo, dir).filter((i) => i.meta).map((i) => ({
      id: i.meta.id, title: i.meta.title, intent: i.meta.intent, keywords: list(i.meta.keywords), version: i.meta.version,
      spec: i.meta.spec, implementation: i.meta.implementation, verification: i.meta.verification, acceptance: i.meta.acceptance,
      requires: list(i.meta.requires), repo: i.meta.repo, commit: i.meta.commit, path: i.path,
      ...(kindOf(i.meta) !== 'business' ? { kind: kindOf(i.meta), property_refs: list(i.meta.property_refs) } : {}), // [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A — chỉ ghi khi khác business: index cũ không đổi
      // [2026-12-15 09:29 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL — đủ sáu quan hệ đã khai + chiều ngược tính ra (requires giữ lại cho bên đọc cũ)
      relations: Object.fromEntries(RELATIONS.map((r) => [r, list(i.meta[r])])),
    })).map((it, _, all) => ({ ...it, inbound: (all.ib ??= inbound(all))[it.id] })),
  };
}
const indexText = (repo, dir) => JSON.stringify(buildIndex(repo, dir), null, 2) + '\n';

export const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
// [2026-12-27 07:17 PM Johnny Chu - Chu Hoàng Anh] D2A-P1-1 — chữ Hán không còn bị bỏ: mỗi đoạn Hán tách thành cặp hai chữ liền nhau (bigram), chữ Latin / Việt
//   giữ nguyên như cũ. "库存调拨" ⇒ 库存 · 存调 · 调拨; sợi có keyword "库存" và "调拨" khớp 2/3. Không cần từ điển, không đổi index.
const HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/g;
export function terms(s) {
  const out = fold(s ?? '').split(/[^a-z0-9]+/).filter(Boolean);
  for (const run of String(s ?? '').match(HAN) ?? []) {
    if (run.length === 1) out.push(run); else for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2));
  }
  return out;
}
export function find(index, query, limit = 5, kind = null) {
  const words = [...new Set(terms(query).filter((w) => w.length > 1))];
  return index.items.filter((it) => !kind || (it.kind ?? 'business') === kind).map((it) => { // [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A — --kind lọc hồ sơ
    const strong = terms([it.id, it.title, ...it.keywords, ...(it.property_refs ?? [])].join(' '));
    const weak = terms(it.intent);
    const hit = words.filter((w) => strong.includes(w) || weak.includes(w));
    return { it, hit: hit.length, score: hit.reduce((n, w) => n + (strong.includes(w) ? 2 : 1), 0) };
  }).filter((x) => x.hit && x.hit * 2 >= words.length).sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.it);
}

// [2026-12-20 09:55 PM Johnny Chu - Chu Hoàng Anh] PHASE-003 FL-SILK — tra ngược bài học → Silk. Liên kết viết MỘT lần ở sợi (mục "Lỗi đã biết"), chiều ngược tính ra
//   khi đọc: không đổi frontmatter, index, sổ lỗi. `L-12` không ghi repo = sổ của chính repo chứa sợi.
export function failureLinks(repo, dir = 'docs/silk', query = null) {
  const out = [];
  for (const i of load(repo, dir)) {
    if (!i.meta) continue;
    const own = String(i.meta.repo ?? '').split('/').pop();
    for (const part of i.body.split(/^## /m).slice(1)) {
      if (!/^(?:Lỗi đã biết|Known failures)/.test(part)) continue;
      for (const line of part.split('\n').slice(1)) {
        const rules = [...new Set(line.match(/\bR\d{2,3}\b/g) ?? [])];
        for (const m of line.matchAll(/(?<![\w-])(?:(?:[\w.-]+\/)?([a-z0-9-]+):)?(L-\d+)\b/g)) {
          out.push({ failure_ref: `${m[1] ?? own}:${m[2]}`, silk_id: i.meta.id, silk_version: i.meta.version, silk_repo: i.meta.repo, rule_ids: rules, path: i.path });
        }
      }
    }
  }
  if (!query) return out;
  const q = query.includes(':') ? query : null;
  return out.filter((x) => (q ? x.failure_ref === q : x.failure_ref.endsWith(`:${query}`)));
}

// [2026-12-15 11:01 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — đối chiếu từng quy tắc của sợi với thay đổi giữa commit ghim và ref (đọc qua git, không đọc cây làm việc)
// [2026-12-20 12:25 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-10: tách phần đọc Git để `maturity` dùng cùng một phép đối chiếu
export function changeView(repo, from, to) {
  const clean = (p) => p.replace(/\/$/, '');
  return {
    changed: (p) => { const a = objectId(repo, from, p), b = objectId(repo, to, p); return !b ? 'GONE' : a === b ? 'SAME' : 'CHANGED'; },
    show: (p) => textAt(repo, to, p),
    diff: (p) => { try { return git(repo, ['diff', '-U0', from, to, '--', clean(p)]); } catch { return ''; } },
  };
}
export function reconcile(repo, ref = 'origin/main', dir = 'docs/silk', only = null) {
  const head = git(repo, ['rev-parse', `${ref}^{commit}`]).trim();
  return { head, items: load(repo, dir).filter((i) => i.meta && (!only || i.meta.id === only))
    .map((i) => ({ ...reconcileSilk(i.meta, i.body, changeView(repo, i.meta.commit, head), refsOf(i.body)), path: i.path, file: i.file })) };
}

export function stale(repo, ref = 'origin/main', dir = 'docs/silk') {
  return load(repo, dir).filter((i) => i.meta).map((i) => {
    const changed = [];
    for (const p of new Set(refsOf(i.body).map((r) => r.split('#')[0]))) {
      const before = objectId(repo, i.meta.commit, p);
      const now = objectId(repo, ref, p);
      if (before !== now) changed.push({ path: p, state: now ? 'CHANGED' : 'GONE' });
    }
    return { id: i.meta.id, changed };
  });
}

/** [2026-12-24 09:04 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP FL-07 — ca của `loop` (thuần, không Git). */
function loopOnly() {
  let ran = 0; const fails = [];
  loopSelfTest((name, ok) => { ran += 1; if (!ok) fails.push(name); });
  if (fails.length) { console.error('SILK loop self-test HỎNG: ' + fails.join(', ')); process.exit(1); }
  console.log(`SILK loop self-test ĐẠT (${ran} ca)`);
}

/** Ca của `maturity` chạy thành bước riêng (`silk.mjs maturity --self-test`): không phụ thuộc phần còn lại nên chạy song song được. */
function maturityOnly() {
  const fails = []; let ran = 0;
  maturitySelfTest((name, ok) => { ran += 1; if (!ok) fails.push(name); });
  if (fails.length) { console.error('SILK maturity self-test HỎNG: ' + fails.join(', ')); process.exit(1); }
  console.log(`SILK maturity self-test ĐẠT (${ran} ca)`);
}
function selfTest() {
  const dir = mkdtempSync(join(tmpdir(), 'silk-'));
  const fails = [];
  let ran = 0;
  const want = (name, ok) => { ran++; if (!ok) fails.push(name); };
  try {
    const run = (...a) => git(dir, a);
    run('init', '-q'); run('config', 'user.email', 't@example.invalid'); run('config', 'user.name', 't');
    mkdirSync(join(dir, 'src')); mkdirSync(join(dir, 'docs/silk'), { recursive: true });
    writeFileSync(join(dir, 'README.md'), 'x\n'); writeFileSync(join(dir, 'src/a.ts'), 'export function canChange() {}\n');
    run('add', '-A'); run('commit', '-qm', 'base');
    const sha = run('rev-parse', 'HEAD').trim();
    const doc = (over = {}, rule = '| R01 | chỉ sửa khi chờ duyệt | `src/a.ts#canChange` |') => {
      const meta = { silk: SCHEMA, id: 'inventory.transfer-request', title: 'Đề nghị điều chuyển', intent: 'cửa hàng xin chuyển hàng', version: '0.1.0', language: 'vi', repo: 'o/r', commit: sha, updated: '2026-12-13', origin: 'retrospective', spec: 'decided', implementation: 'implemented', verification: 'reported', acceptance: 'pending', sharing: 'repo', ...over };
      return `---\n${Object.entries(meta).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n## Ý định\nx\n\n## Quy tắc hiện hành\n\n| ID | Quy tắc | Nguồn |\n|---|---|---|\n${rule}\n\n## Nguồn\n- \`src/\`\n- quyền \`kho:chuyen-kho-lap\`, API \`/api/v1/x\`\n`;
    };
    const file = join(dir, 'docs/silk/inventory.transfer-request.silk.md');
    const codes = (over, rule) => { writeFileSync(file, doc(over, rule)); return check(dir).findings.map((f) => f.code); };
    want('ca đúng', codes().length === 0);
    want('tệp không có', codes({}, '| R01 | x | `src/b.ts` |').includes('SILK-7'));
    want('symbol không có', codes({}, '| R01 | x | `src/a.ts#khongCo` |').includes('SILK-7'));
    want('quy tắc không nguồn', codes({}, '| R01 | x | không |').includes('SILK-5'));
    want('tự nâng accepted', codes({ acceptance: 'accepted' }).includes('SILK-2'));
    want('tự nâng run', codes({ verification: 'run' }).includes('SILK-2'));
    want('library thiếu đồng ý', codes({ sharing: 'library' }).includes('SILK-2'));
    want('loại quy tắc lạ', codes({}, '| ID | Quy tắc | Loại | Nguồn |\n| R01 | x | luật | `src/a.ts` |').includes('SILK-5'));
    // [2026-12-20 09:55 PM Johnny Chu - Chu Hoàng Anh] PHASE-003 FL-SILK
    writeFileSync(file, doc() + '\n## Lỗi đã biết\n\n- L-12 · R01 · áp dụng\n- hoanganh8389/open-silk:L-215 — tham khảo\n\n## Lịch sử\n\n- L-99\n');
    want('FL-1 liên kết đọc từ mục Lỗi đã biết, mã trần là của repo chứa sợi', failureLinks(dir).map((x) => x.failure_ref + ' ' + x.rule_ids.join()).join(';') === 'r:L-12 R01;open-silk:L-215 ');
    want('FL-2 tra ngược theo mã đủ repo hoặc mã trần', failureLinks(dir, 'docs/silk', 'open-silk:L-215').length === 1 && failureLinks(dir, 'docs/silk', 'L-12').length === 1);
    want('FL-3 khác repo hoặc mục khác ⇒ không có', failureLinks(dir, 'docs/silk', 'open-cake:L-215').length === 0 && failureLinks(dir, 'docs/silk', 'L-99').length === 0);
    writeFileSync(file, doc());
    // [2027-01-01 05:48 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — bảng Kiểm chứng (silk bind sinh) đứng sau bảng có cột Loại không phải bảng quy tắc
    const typed = '| ID | Quy tắc | Loại | Nguồn |\n|---|---|---|---|\n| R01 | x | invariant | `src/a.ts` |';
    want('OSFL-A bảng Kiểm chứng sau bảng có cột Loại ⇒ không báo SILK-5', codes({}, `${typed}\n\n## Kiểm chứng\n\n| Quy tắc | Vai | Tệp | Ca |\n|---|---|---|---|\n| R01 | positive | \`src/a.ts\` | ca một |`).length === 0);
    want('OSFL-A loại sai trong chính bảng quy tắc vẫn bị báo', codes({}, typed.replace('invariant', 'luật')).includes('SILK-5'));
    writeFileSync(file, doc()); const idxFile = join(dir, 'docs/silk/index.json');
    const withIndex = (o) => { writeFileSync(idxFile, JSON.stringify(o)); return check(dir).findings.filter((f) => f.code === 'SILK-8').length; };
    want('OSFL-A check báo chỉ mục cũ (SILK-8): thiếu sợi, thừa sợi, lệch version; chỉ mục đúng thì không', withIndex(buildIndex(dir)) === 0 && withIndex({ items: [] }) === 1 && withIndex({ items: [...buildIndex(dir).items, { id: 'a.khong-con' }] }) === 1 && withIndex({ items: buildIndex(dir).items.map((i) => ({ ...i, version: '0.0.9' })) }) === 1);
    rmSync(idxFile);
    want('loại quy tắc đúng', !codes({}, '| ID | Quy tắc | Loại | Nguồn |\n| R01 | x | invariant | `src/a.ts` |').includes('SILK-5'));
    // [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A — hồ sơ trust: khuôn, index tương thích ngược, lọc, phép chiếu, ON-D2, bên đọc cũ
    const T = { kind: 'trust', property_refs: '[TS-03]' };
    want('OS-1 trust có property_refs đạt', codes(T).length === 0);
    want('OS-2 trust thiếu property_refs', codes({ kind: 'trust' }).includes('SILK-14'));
    want('OS-3 kind lạ', codes({ kind: 'safety' }).includes('SILK-14'));
    want('OS-4 business kèm property_refs', codes({ property_refs: '[TS-03]' }).includes('SILK-14'));
    want('OS-5 property_refs sai dạng', codes({ kind: 'trust', property_refs: '[ts3]' }).includes('SILK-14'));
    writeFileSync(file, doc()); const ib = buildIndex(dir).items[0];
    want('OS-6 index sợi business không thêm trường (index cũ giữ nguyên từng byte)', !('kind' in ib) && !('property_refs' in ib));
    writeFileSync(file, doc(T)); const it = buildIndex(dir).items[0];
    want('OS-7 index sợi trust có kind + property_refs', it.kind === 'trust' && it.property_refs.join() === 'TS-03');
    const idx = { items: [ib, it] };
    want('OS-8 find --kind trust chỉ trả sợi trust; tra theo mã thuộc tính', find(idx, 'điều chuyển', 5, 'trust').every((x) => x.kind === 'trust') && find(idx, 'TS-03', 5).length === 1 && find(idx, 'điều chuyển', 5, 'business').every((x) => !x.kind));
    const tp = projectSilk(doc(T), { path: 'docs/silk/inventory.transfer-request.silk.md', level: 'essence' });
    want('OS-9 phép chiếu trust ⇒ trust-silk, khớp schema', tp.identity?.asset_type === 'trust-silk' && checkEnvelope(tp).length === 0);
    want('OS-10 phép chiếu business giữ business-silk', projectSilk(doc(), { level: 'essence' }).identity?.asset_type === 'business-silk');
    want('OS-11 tất định: cùng tệp ⇒ cùng JSON', JSON.stringify(projectSilk(doc(T), { level: 'essence' })) === JSON.stringify(projectSilk(doc(T), { level: 'essence' })));
    want('OS-12 kind lạ ⇒ INVALID, không đoán thành business', projectSilk(doc({ kind: 'safety' }), { level: 'card' }).status === 'INVALID');
    const withDesc = (over, at) => doc(over).replace('\n---\n', `\nneuralese:\n  schema: open_neuralese@1\n  asset_type: ${at}\n---\n`);
    want('OS-13 ON-D2: trust ghi asset_type business-silk ⇒ lỗi', checkDescriptor(withDesc(T, 'business-silk')).some((e) => e.code === 'ON-D2'));
    want('OS-14 ON-D2: trust ghi trust-silk ⇒ đạt; business ghi business-silk ⇒ đạt', !checkDescriptor(withDesc(T, 'trust-silk')).length && !checkDescriptor(withDesc({}, 'business-silk')).length);
    want('OS-15 ON-D2: business ghi trust-silk ⇒ lỗi', checkDescriptor(withDesc({}, 'trust-silk')).some((e) => e.code === 'ON-D2'));
    const old = JSON.parse(JSON.stringify(ENVELOPE_SCHEMA)); old.$defs.assetType.enum = old.$defs.assetType.enum.filter((x) => x !== 'trust-silk');
    want('OS-16 bên đọc schema cũ từ chối trust-silk (không lặng lẽ nhận)', validate(old, old, tp).length > 0);
    const tb = projectSilk(doc(T), { level: 'essence', budget: 5 });
    want('OS-17 thiếu ngân sách ⇒ BUDGET_TOO_SMALL, không cắt', tb.status === 'BUDGET_TOO_SMALL');
    want('đường dẫn ra ngoài', codes({}, '| R01 | x | `../a/b.ts` |').includes('SILK-7'));
    want('email trong thân', codes({}, '| R01 | a@b.vn | `src/a.ts` |').includes('SILK-10'));
    want('quan hệ treo', codes({ requires: '[inventory.khong-co]' }).includes('SILK-3'));
    want('commit sai', codes({ commit: 'abc' }).includes('SILK-6'));
    want('SILK-6 commit 40 hex không có trong repo ⇒ báo', codes({ commit: 'f'.repeat(40) }).includes('SILK-6'));
    want('giá trị ngoài enum', codes({ implementation: 'done' }).includes('SILK-1'));
    // [2026-12-15 09:29 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL — trùng ý định giữa hai tệp, vòng quan hệ, index hai chiều
    writeFileSync(file, doc());
    const file2 = join(dir, 'docs/silk/inventory.transfer-ask.silk.md');
    writeFileSync(file2, doc({ id: 'inventory.transfer-ask', title: 'Xin chuyển hàng' }).replace(/\n## Ý định/, '\n## Ý định'));
    want('SL-C1 hai sợi cùng ý định ⇒ SILK-12 ở sợi sau', check(dir).findings.some((x) => x.code === 'SILK-12' && x.where.endsWith('inventory.transfer-request.silk.md')));
    writeFileSync(file2, doc({ id: 'inventory.transfer-ask', title: 'Xin chuyển hàng', intent: 'gom phiếu trả hàng', requires: '[inventory.transfer-request]' }));
    writeFileSync(file, doc({ requires: '[inventory.transfer-ask]' }));
    want('SL-C2 vòng requires giữa hai tệp ⇒ SILK-13', check(dir).findings.some((x) => x.code === 'SILK-13' && x.msg.startsWith('vòng quan hệ')));
    writeFileSync(file, doc());
    const idx2 = buildIndex(dir); const ask = idx2.items.find((x) => x.id === 'inventory.transfer-ask'), req = idx2.items.find((x) => x.id === 'inventory.transfer-request');
    want('SL-C3 index: đủ sáu quan hệ + chiều ngược', ask.relations.requires.join() === 'inventory.transfer-request' && Object.keys(ask.relations).length === 6 && req.inbound.required_by.join() === 'inventory.transfer-ask' && req.requires.length === 0);
    rmSync(file2);
    const index = buildIndex(dir);
    want('index', index.items.length === 1 && index.items[0].id === 'inventory.transfer-request');
    want('tra không dấu', find(index, 'de nghi dieu chuyen').length === 1);
    want('tra trượt', find(index, 'tính lương tháng').length === 0);
    // [2026-12-27 07:17 PM Johnny Chu - Chu Hoàng Anh] D2A-P1-1 — tra bằng chữ Hán
    want('terms: Hán thành bigram, Latin / Việt như cũ', terms('库存调拨 stock').join() === 'stock,库存,存调,调拨' && terms('đề nghị').join() === 'de,nghi');
    const zhIdx = { items: [{ id: 'inventory.transfer-request', title: 'Đề nghị điều chuyển', intent: 'chuyển hàng giữa hai kho', keywords: ['库存', '调拨'] }, { id: 'payroll.month', title: 'Lương tháng', intent: 'tính lương', keywords: ['工资'] }] };
    want('tra chữ Hán liền không cách: 库存调拨', find(zhIdx, '库存调拨').map((x) => x.id).join() === 'inventory.transfer-request');
    want('tra chữ Hán trượt không bắt nhầm', find(zhIdx, '销售订单').length === 0);
    want('tra tiếng Việt không đổi khi có chữ Hán', find(zhIdx, 'đề nghị điều chuyển').map((x) => x.id).join() === 'inventory.transfer-request');
    want('nguồn chưa đổi', stale(dir, 'HEAD')[0].changed.length === 0);
    writeFileSync(join(dir, 'src/a.ts'), 'export function canChange() { return 1; }\n'); run('add', '-A'); run('commit', '-qm', 'doi');
    want('nguồn đã đổi', stale(dir, 'HEAD')[0].changed.some((c) => c.path === 'src/a.ts' && c.state === 'CHANGED'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
  reportSelfTest(want);
  publishSelfTest(want);
  kpiSelfTest(want);
  librarySelfTest(want);
  gateSelfTest(want);
  evolveSelfTest(want); // [2026-12-19 05:17 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-9
  neuraleseSelfTest(want);
  ledgerSelfTest(want); // [2026-12-15 09:29 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL
  intakeRecordSelfTest(want, { evaluateTask, SCHEMA }); // [2026-12-16 01:24 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b
  intakeGateSelfTest(want); // [2026-12-16 01:06 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b
  intakeAssetsSelfTest(want, { intakeStart, intakeReport, checkReport }); // [2026-12-17 09:26 AM Johnny Chu - Chu Hoàng Anh] ONE-SILK B
  receiptSelfTest(want); // [2026-12-16 12:32 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C14
  offlineSelfTest(want); // [2026-12-16 12:08 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C12
  reconcileSelfTest(want); // [2026-12-15 11:01 PM Johnny Chu - Chu Hoàng Anh] MAT-16d
  if (fails.length) { console.error('SILK self-test HỎNG: ' + fails.join(', ')); process.exit(1); }
  console.log(`SILK self-test ĐẠT (${ran} ca)`);
}

function main(argv) {
  if (argv.includes('--self-test')) return argv[0] === 'maturity' ? maturityOnly() : argv[0] === 'loop' ? loopOnly() : selfTest();
  const opt = (name, def) => { const i = argv.indexOf(name); return i > -1 ? argv[i + 1] : def; };
  // [2026-12-15 11:14 PM Johnny Chu - Chu Hoàng Anh] MAT-16e — --with owner/repo=<thư mục> (lặp được) ⇒ { 'owner/repo': thư mục }; không có ⇒ null
  const withRepos = () => { const w = {}; argv.forEach((a, i) => { const m = a === '--with' ? /^([\w.-]+\/[\w.-]+)=(.+)$/.exec(argv[i + 1] ?? '') : null; if (m) w[canonicalSlug(m[1])] = resolve(m[2]); }); /* [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — --with open-backend=… nạp dưới khoá chuẩn */ return Object.keys(w).length ? w : null; };
  const [cmd, arg] = argv;
  const repo = resolve(opt('--repo', '.'));
  const dir = opt('--dir', 'docs/silk');
  if (cmd === 'check') {
    const r = check(repo, dir);
    for (const f of r.findings) console.log(`${f.code} ${f.where}: ${f.msg}`);
    console.log(`SILK: ${r.count} tệp, ${r.findings.length} phát hiện — ${r.findings.length ? 'KHÔNG ĐẠT' : r.count ? 'ĐẠT' : 'KHÔNG CÓ GÌ ĐỂ KIỂM'}`);
    if (r.findings.length) process.exit(1);
  } else if (cmd === 'index') {
    const file = join(repo, dir, 'index.json');
    if (argv.includes('--check')) {
      const same = existsSync(file) && readFileSync(file, 'utf8').replace(/\r\n/g, '\n') === indexText(repo, dir);
      console.log(same ? 'index mới' : 'index CŨ hoặc thiếu — chạy: silk.mjs index --repo <dir>');
      if (!same) process.exit(1);
    } else { writeFileSync(file, indexText(repo, dir)); console.log(`đã ghi ${dir}/index.json`); }
  } else if (cmd === 'find' && arg) {
    const hits = find(buildIndex(repo, dir), arg, 5, opt('--kind', null));
    // [2026-12-13 11:20 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — repo không có thì tra Open Library (thư viện đi cùng bản công cụ đang chạy, hoặc --library)
    if (!hits.length) {
      const shared = findLibrary(resolve(opt('--library', join(fileURLToPath(import.meta.url), '..', '..'))), arg, ownRepo(repo));
      if (!shared.length) return console.log(`NOT_FOUND\n${LIBRARY_SCOPE}`);
      console.log('Repo này chưa có. Sợi của repo khác (dữ liệu tham chiếu, chưa được thư viện kiểm chứng):');
      for (const h of shared) console.log(libraryCard(h));
      return;
    }
    for (const h of hits) console.log(`${h.id}${h.kind ? ` [${h.kind}${h.property_refs?.length ? ` · ${h.property_refs.join(', ')}` : ''}]` : ''} — ${h.title}\n  ${h.intent}\n  mã: ${h.implementation} · kiểm: ${h.verification} · nghiệm thu: ${h.acceptance} · ghim ${h.commit.slice(0, 9)}\n  đọc: ${h.path}`);
  } else if (cmd === 'new') {
    // [2026-12-16 02:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-AT-20 — tạo sợi mới; mỗi --rule "chữ|nguồn;nguồn"
    const all = (k) => argv.flatMap((x, i) => (x === k && i + 1 < argv.length ? [argv[i + 1]] : []));
    const csv = (k) => (opt(k, '') ?? '').split(',').map((x) => x.trim()).filter(Boolean);
    try {
      const rules = all('--rule').map((r) => { const at = r.lastIndexOf('|'); return at < 0 ? { text: r, sources: [] } : { text: r.slice(0, at).trim(), sources: r.slice(at + 1).split(';').map((x) => x.trim()).filter(Boolean) }; });
      const r = silkNew(repo, { id: opt('--id', null), title: opt('--title', null), intent: opt('--intent', null), keywords: csv('--keywords'), rules, related: csv('--related'), distinct_from: csv('--distinct-from'), contributors: all('--contributor'), from: all('--from'), task: opt('--task', null), repo_name: opt('--repo-name', null), origin: opt('--origin', 'native'), language: opt('--language', 'vi'), dir }); // [2026-12-16 02:53 PM Johnny Chu - Chu Hoàng Anh] DSG-LEAN — --origin retrospective
      console.log(`đã tạo ${r.path} (${r.digest.slice(0, 19)}…) — commit nguyên tệp này trước, sửa thêm ở commit sau`);
      if (r.scaffold_path) console.log(`biên nhận ${r.scaffold_path} — commit cùng sợi; thiếu biên nhận thì intake report tính là viết tay`);
      process.exitCode = 0;
    } catch (e) { console.error(`✘ ${e.message}`); process.exitCode = 2; }
  } else if (cmd === 'evolve') {
    // [2026-12-19 05:17 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-9 — EVOLVE bằng lệnh: --id, --rule "chữ|nguồn;nguồn" (lặp), --kind khi bảng có cột Loại, --contributor / --from (lặp), --origin, --task
    const all = (k) => argv.flatMap((x, i) => (x === k && i + 1 < argv.length ? [argv[i + 1]] : []));
    try {
      const rules = all('--rule').map((r) => { const at = r.lastIndexOf('|'); return at < 0 ? { text: r, sources: [] } : { text: r.slice(0, at).trim(), sources: r.slice(at + 1).split(';').map((x) => x.trim()).filter(Boolean) }; });
      const r = silkEvolve(repo, { id: opt('--id', null), rules, kind: opt('--kind', null), contributors: all('--contributor'), from: all('--from'), origin: opt('--origin', 'native'), task: opt('--task', null), dir });
      console.log(`đã sửa ${r.path}: ${r.before_version} → ${r.after_version}, thêm ${r.added.join(', ')} (${r.digest.slice(0, 19)}…)`);
      if (r.receipt_path) console.log(`biên nhận ${r.receipt_path} — commit cùng sợi`);
      process.exitCode = 0;
    } catch (e) { console.error(`✘ ${e.message}`); process.exitCode = 2; }
  } else if (cmd === 'intake' && (arg === 'start' || arg === 'report' || arg === 'assets')) {
    // [2026-12-16 01:24 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b — ghi bằng chứng Native Intake: start trước mã (ghi biên nhận, không commit), report dựng native-intake-report.json từ Git
    const csv = (k) => (opt(k, '') ?? '').split(',').map((x) => x.trim()).filter(Boolean);
    try {
      if (arg === 'start') {
        const r = intakeStart(repo, { task: opt('--task', null), ref: opt('--ref', null), target: opt('--target', null), query: opt('--query', null), decision: opt('--decision', null), ids: csv('--ids'), assets: parseAssetArgs(csv('--assets')), dir, library: resolve(opt('--library', join(fileURLToPath(import.meta.url), '..', '..'))) });
        for (const d of r.receipt.discovery) console.log(`${d.op} ${d.status}${d.ids.length ? ': ' + d.ids.join(', ') : ''}`);
        // [2026-12-27 09:42 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 G10 — thư viện có sợi repo khác ⇒ nhắc đọc trước và cách khai REUSE (ghim version + quy tắc) để M4 đếm được
        // [2026-12-27 10:02 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 G10 — sửa lệnh gợi ý: đọc sợi thư viện là `silk.mjs library <owner/repo:id>`, không phải `project` (project chỉ đọc sợi của repo)
        const libHit = r.receipt.discovery.find((d) => d.op === 'library.search' && d.ids.length);
        if (!libHit && r.receipt.discovery.some((d) => d.op === 'library.search')) console.log(LIBRARY_SCOPE);
        if (libHit) console.log(`thư viện đã có: ${libHit.ids.join(', ')} — đọc trước (silk.mjs library <owner/repo:id> --library <bizcity-platform>); dùng lại thì ghi trong PR: Silk: REUSE <owner/repo:id>@<version> R<nn>`);
        console.log(`đã ghi ${r.path} — commit tệp này TRƯỚC khi sửa mã (git add ${r.path} && git commit -m "intake: ${r.receipt.task_id}")`);
      } else if (arg === 'assets') {
        // [2026-12-17 09:26 AM Johnny Chu - Chu Hoàng Anh] ONE-SILK B — biên nhận nhiều tài sản: đọc biên nhận start đã commit ở --head (nếu có), quyết định cuối từ diff; thoát 1 khi có vấn đề theo tài sản
        const task = opt('--task', null), head = opt('--head', 'HEAD');
        let start = null; try { start = JSON.parse(execFileSync('git', ['-C', repo, 'show', `${head}:${receiptPath(task, dir)}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch { start = null; }
        const reasons = Object.fromEntries(csv('--changed-reason').map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; }).filter(([k, v]) => k && v));
        const rep = intakeAssets(repo, { task, base: opt('--base', null), head, start, body: opt('--body', ''), changed_reasons: reasons, dir });
        const out = opt('--out', null);
        if (out) writeFileSync(resolve(out), JSON.stringify(rep, null, 2) + '\n');
        for (const a of rep.assets) console.log(`${a.kind.padEnd(8)} ${a.ref} ${a.initial ?? '—'} → ${a.final} ${a.version_before ?? '∅'} → ${a.version_after ?? '∅'}${a.problems.length ? '  ✘ ' + a.problems.join(', ') : ''}`);
        console.log(rep.problems.length ? `✘ ${rep.problems.length} vấn đề` : '✔ mọi tài sản nhất quán');
        if (out) console.log(`đã ghi ${out} — lưu làm artifact ${ASSETS_FILE} cạnh native-intake-report.json`);
        if (rep.problems.length) process.exitCode = 1;
      } else {
        // [2026-12-16 01:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b — commit Platform: --platform-commit > env BIZCITY_PLATFORM_COMMIT > git của thư mục công cụ (bản cache không phải repo ⇒ 'unknown', không in lỗi git)
        const platformCommit = (given) => {
          if (given) { if (!/^[0-9a-f]{40}$/.test(given)) throw new Error('--platform-commit phải là sha 40 ký tự'); return given; }
          try { return execFileSync('git', ['-C', join(fileURLToPath(import.meta.url), '..', '..'), 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return 'unknown'; }
        };
        const m = csv('--manual').map(Number);
        const review = opt('--review', null) ? JSON.parse(readFileSync(resolve(opt('--review', null)), 'utf8')) : [];
        // [2026-12-26 11:05 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 G9 — report nạp thư viện đã ký (như gate) để REUSE xuyên repo giải được; start tra thư viện mặc định (như find) — trước đây thiếu --library thì start không tra thư viện
        const rep = intakeReport(repo, { task: opt('--task', null), base: opt('--base', null), head: opt('--head', 'HEAD'), pr: opt('--pr', null), contributor: opt('--contributor', null), attribution: opt('--attribution', 'pr-author'), mode: opt('--mode', null), runs: csv('--runs'), compare: opt('--compare', null), required_skipped: csv('--required-skipped'), review, manual: m.length === 3 ? { routine_silk_authoring: m[0], approvals: m[1], clarifications: m[2] } : null, body: opt('--body', ''), rules_used: csv('--rules-used'), changed_reason: opt('--changed-reason', ''), profile_digest: opt('--profile', 'unknown'), agent: opt('--agent', 'unknown'), platform_commit: platformCommit(opt('--platform-commit', process.env.BIZCITY_PLATFORM_COMMIT ?? '')), dir, library: loadLibrary(resolve(opt('--library', join(fileURLToPath(import.meta.url), '..', '..')))) });
        const out = opt('--out', null);
        if (out) { writeFileSync(resolve(out), JSON.stringify(rep, null, 2) + '\n'); console.log(`đã ghi ${out} — lưu làm artifact native-intake-report.json của một lượt kind=acceptance trong sổ bằng chứng`); } else console.log(JSON.stringify(rep, null, 2));
      }
    } catch (e) { console.error(`✘ ${e.message}`); process.exit(2); }
  } else if (cmd === 'intake-gate') {
    // [2026-12-16 01:06 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b — chấm cohort Native Contributor Intake từ sổ bằng chứng; chỉ đọc; thoát 0 chỉ khi PASS (cổng đóng PHASE-009 ở OpenSilk đọc JSON này)
    const cohortFile = opt('--cohort', null), ledger = opt('--evidence', null);
    if (!cohortFile || !ledger) { console.error('dùng: silk.mjs intake-gate --cohort <cohort.json> --evidence <thư mục sổ có runs/>'); process.exit(2); }
    let cohort; try { cohort = JSON.parse(readFileSync(resolve(cohortFile), 'utf8')); } catch { cohort = null; }
    const { reports, bad } = collectReports(resolve(ledger));
    const r = intakeGate(cohort, reports, { ledger: resolve(ledger), bad });
    console.log(JSON.stringify(r, null, 2));
    process.exitCode = r.status === 'PASS' ? 0 : 1;
  } else if (cmd === 'receipts') {
    // [2026-12-16 12:32 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C14 — biên nhận dùng lại tính từ thư viện đã ký; --json in nguyên bản
    const r = reuseReceipts(resolve(opt('--library', join(fileURLToPath(import.meta.url), '..', '..'))));
    if (argv.includes('--json')) return console.log(JSON.stringify(r, null, 2));
    for (const x of r.receipts) console.log(`BIÊN NHẬN ${x.by} dùng ${x.uses} (${x.rules.join(', ')}) — ${x.receipt_id.slice(0, 19)}`);
    for (const x of r.rejected) console.log(`TỪ CHỐI ${x.by} → ${x.uses}: ${x.reason}`);
    for (const f of r.skipped) console.log(`BỎ TỆP ${f} (sai khuôn)`);
    console.log(`${r.receipts.length} biên nhận`);
  } else if (cmd === 'eval-queries') {
    // [2026-12-16 12:27 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C10 — chấm tra trên bộ câu có nhãn; thoát 1 khi dưới ngưỡng
    const set = JSON.parse(readFileSync(resolve(opt('--set', join(fileURLToPath(import.meta.url), '..', '..', 'schema/silk-library/silk-queries.vectors.json'))), 'utf8'));
    const r = queryEval(resolve(opt('--library', join(fileURLToPath(import.meta.url), '..', '..'))), set);
    for (const [k, [a, n]] of Object.entries(r.by)) console.log(`${k.padEnd(9)} ${a}/${n}`);
    for (const m of r.misses) console.log(`TRƯỢT [${m.kind} ${m.lang}] "${m.q}" muốn ${m.want.join(', ') || '(không gì)'} — được ${m.got.join(', ') || '(không gì)'}`);
    for (const u of r.unknown) console.log(`NHÃN LẠ ${u}`);
    console.log(r.pass ? `ĐẠT ${r.correct}/${r.total}` : `KHÔNG ĐẠT ${r.correct}/${r.total}`);
    if (!r.pass) process.exitCode = 1;
  } else if (cmd === 'dupes' && arg) {
    // [2026-12-15 09:29 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL — kiểm trước khi tạo sợi mới; thoát 3 khi đã có sợi gần ý định này
    const hits = similarSilks(buildIndex(repo, dir).items, arg);
    if (!hits.length) return console.log('KHÔNG TRÙNG — chưa có sợi nào gần ý định này');
    console.log('Đã có sợi gần ý định này — đọc trước, sửa sợi đó thay vì tạo sợi mới (hoặc ghi supersedes):');
    for (const h of hits) console.log(`  ${h.score.toFixed(2)}  ${h.id} — ${h.title}`);
    process.exitCode = 3;
  } else if (cmd === 'failures') {
    // [2026-12-20 09:55 PM Johnny Chu - Chu Hoàng Anh] PHASE-003 FL-SILK — failures [<repo:L-nn> | L-nn] [--with owner/repo=<dir>]… [--json]
    const query = arg && !arg.startsWith('--') ? arg : null;
    // [2027-01-01 05:51 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — chữ tự do từng trả "KHÔNG CÓ LIÊN KẾT" như thể đã tra: báo sai cách dùng, thoát 2
    if (query && !/^(?:[\w.-]+:)?L-\d+$/.test(query)) { console.error('dùng: silk failures [<repo>:L-nn | L-nn] — tra ngược từ mã bài học sang sợi, không tra chữ tự do. Tìm bài học theo triệu chứng: docs/LOI-DA-GAP.md của open-backend'); process.exit(2); }
    const hits = [repo, ...Object.values(withRepos() ?? {})].flatMap((r) => failureLinks(r, dir, query));
    if (argv.includes('--json')) console.log(JSON.stringify(hits, null, 2));
    else if (!hits.length) console.log('KHÔNG CÓ LIÊN KẾT — chưa sợi nào dẫn bài học này; không chứng minh an toàn');
    else for (const h of hits) console.log(`${h.failure_ref} → ${h.silk_repo}:${h.silk_id}@${h.silk_version}${h.rule_ids.length ? ' ' + h.rule_ids.join(' ') : ''}  (${h.path})`);
  } else if (cmd === 'stale') {
    const r = stale(repo, opt('--ref', 'origin/main'), dir);
    for (const s of r) console.log(`${s.changed.length ? 'STALE' : 'OK   '} ${s.id}${s.changed.length ? ': ' + s.changed.map((c) => `${c.state} ${c.path}`).join(', ') : ''}`);
  } else if (cmd === 'reconcile') {
    // [2026-12-15 11:01 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — thoát 3 khi còn sợi REVIEW; --write chỉ ghim lại sợi REPIN (cần --author cho dấu)
    const r = reconcile(repo, opt('--ref', 'origin/main'), dir, arg && !arg.startsWith('--') ? arg : null);
    if (argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
    else for (const s of r.items) {
      console.log(`${s.verdict.padEnd(6)} ${s.id}`);
      for (const q of s.rules.filter((x) => x.state === 'review')) console.log(`  ${q.id}: ${q.sources.filter((x) => !['same', 'changed-elsewhere'].includes(x.state)).map((x) => `${x.state} ${x.ref}`).join(', ')}`);
      for (const o of s.other) if (o.state === 'gone') console.log(`  (ngoài quy tắc) gone ${o.ref}`);
    }
    if (argv.includes('--write')) {
      const author = opt('--author', '');
      if (!author) { console.error('--write cần --author "<tên người chỉ đạo>"'); process.exitCode = 2; return; }
      const d = new Date(), z = (n) => String(n).padStart(2, '0'), h = d.getHours() % 12 || 12;
      const date = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
      const stamp = `[${date} ${z(h)}:${z(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'} ${author}] MAT-16d — ghim lại ${r.head.slice(0, 9)}: tệp nguồn đổi nhưng không chạm quy tắc nào (silk reconcile)`;
      for (const s of r.items.filter((x) => x.verdict === 'REPIN')) {
        const p = join(repo, s.path); const out = repinText(readFileSync(p, 'utf8'), { commit: r.head, date, stamp });
        if (out) { writeFileSync(p, out); console.log(`đã ghim lại ${s.id}`); } else console.error(`không ghim lại được ${s.id}`);
      }
    }
    if (r.items.some((x) => x.verdict === 'REVIEW')) process.exitCode = 3;
  } else if (cmd === 'show' && arg) {
    const text = show(repo, arg, opt('--level', 'essence'), dir);
    if (text === null) return console.log('NOT_FOUND');
    process.stdout.write(text);
  } else if (cmd === 'library' && arg) {
    // [2026-12-16 12:08 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C12 — website Open Library không trả lời thì đọc phép chiếu từ thư viện đã ký trên đĩa (--library: thư mục bizcity-platform)
    const keys = opt('--keys', null);
    let trusted = null; if (keys) { try { trusted = JSON.parse(readFileSync(keys, 'utf8')); } catch { console.error('✘ không đọc được --keys'); process.exit(2); } }
    const r = offlineSilk(resolve(opt('--library', join(fileURLToPath(import.meta.url), '..', '..'))), arg, { level: opt('--level', 'essence'), budget: opt('--budget', null), trusted });
    console.log(JSON.stringify(r, null, 2));
    if (r.status === 'BUDGET_TOO_SMALL') process.exit(3);
    if (!['OK', 'NOT_SHARED'].includes(r.status)) process.exit(1);
  } else if (cmd === 'project' && arg) {
    // [2026-12-15 03:14 PM Johnny Chu - Chu Hoàng Anh] ON-02 — chiếu một sợi theo open_neuralese@1; sợi không có ⇒ NOT_FOUND, thiếu ngân sách ⇒ thoát 3
    if (!/^[a-z0-9.-]+$/.test(arg) || !existsSync(join(repo, dir, `${arg}.silk.md`))) return console.log(JSON.stringify({ status: 'NOT_FOUND', id: arg }));
    const path = `${dir}/${arg}.silk.md`;
    const docCommit = (() => { try { return git(repo, ['log', '-1', '--format=%H', '--', path]).trim() || null; } catch { return null; } })();
    const st = argv.includes('--stale') ? stale(repo, opt('--ref', 'origin/main'), dir).find((x) => x.id === arg)?.changed ?? null : null;
    // [2026-12-15 09:39 PM Johnny Chu - Chu Hoàng Anh] MAT-16b SC — nạp bất biến từ sợi được dẫn trong cùng thư mục sợi
    const local = (id) => { const f = join(repo, dir, `${id}.silk.md`); return /^[a-z][a-z0-9.-]*$/.test(id) && existsSync(f) ? readFileSync(f, 'utf8') : null; };
    // [2026-12-15 11:14 PM Johnny Chu - Chu Hoàng Anh] MAT-16e — --with owner/repo=<thư mục> (lặp được): nạp bất biến từ sợi repo khác đã đồng ý nội dung
    const foreign = withRepos() ? foreignResolver(withRepos(), { ref: opt('--ref', 'origin/main'), dir }) : null;
    const related = Object.assign((k) => (String(k).includes(':') ? (foreign ? foreign(k) : null) : local(k)), { crossRepo: Boolean(foreign) });
    const r = projectSilk(readFileSync(join(repo, path), 'utf8'), { path, level: opt('--level', 'essence'), budget: opt('--budget', null), docCommit, stale: st, related });
    console.log(JSON.stringify(r, null, 2));
    if (r.status === 'INVALID') process.exit(1);
    if (r.status === 'BUDGET_TOO_SMALL') process.exit(3);
  } else if (cmd === 'impact') {
    const r = impact(repo, opt('--base', 'origin/main'), opt('--head', null), dir);
    if (!r.impacted.length) return console.log(`NO_OP: ${r.changed} tệp đổi, không sợi nào dẫn tới`);
    for (const h of r.impacted) console.log(`IMPACTED ${h.id}: ${h.files.map((f) => `${f.state} ${f.path}${f.to ? ` -> ${f.to}` : ''}`).join(', ')}`);
  } else if (cmd === 'readme') {
    const opts = { dir, lang: opt('--lang', undefined), linkBase: opt('--link-base', '') };
    if (argv.includes('--print')) return console.log(readmeBlock(repo, opts));
    const r = syncReadme(repo, { ...opts, write: argv.includes('--write'), init: argv.includes('--init'), file: opt('--file', 'README.md') });
    console.log(`README: ${r.status}${r.status === 'no-block' ? ' — tệp không có khối bizcity:silk-value nên không ghi gì; muốn thêm lần đầu: --init, muốn ghi chỗ khác: --file docs/silk/README.md' : ''}`);
    if (r.status === 'stale' || r.status === 'no-marker') process.exit(1);
  } else if (cmd === 'publish') {
    // [2026-12-13 10:03 PM Johnny Chu - Chu Hoàng Anh] MAT-11i — ghi library/_silk/<repo>.json; xong phải dựng lại library/manifest.json
    const r = publishIndex(repo, { ref: opt('--ref', 'origin/main'), dir, withRepos: withRepos() });
    if (!r.ok) { for (const e of r.errors) console.error(`✘ ${e}`); process.exit(1); }
    const lib = opt('--library', null);
    if (!lib) return console.log(JSON.stringify(r.index, null, 2));
    const name = silkLibraryName(r.index.items, opt('--name', null)); // [2026-12-27 10:32 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — không ghi _silk/open-backend.json trùng open-silk.json
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name ?? '')) { console.error('✘ không có sợi nào được chia sẻ, hoặc --name không hợp lệ'); process.exit(1); }
    mkdirSync(join(lib, 'library', '_silk'), { recursive: true });
    writeFileSync(join(lib, 'library', '_silk', `${name}.json`), JSON.stringify(r.index, null, 2) + '\n');
    console.log(`đã ghi library/_silk/${name}.json: ${r.index.items.length} sợi`);
    // [2026-12-14 04:55 PM Johnny Chu - Chu Hoàng Anh] Q-SILK-3 — tệp người để riêng (bên đọc cũ bỏ qua); không còn ai khai gh: thì xoá tệp cũ.
    const who = join(lib, 'library', '_silk', `_people-${name}.json`);
    if (r.people) { writeFileSync(who, JSON.stringify(r.people, null, 2) + '\n'); console.log(`đã ghi library/_silk/_people-${name}.json: ${r.people.people.length} người`); } else rmSync(who, { force: true });
    const re = join(lib, 'library', '_silk', `_reuse-${name}.json`); // Gate E: lượt dùng lại có phiếu; không còn thì xoá
    // [2026-12-15 03:26 PM Johnny Chu - Chu Hoàng Anh] ON-05 — phép chiếu Open Neuralese (bên đọc cũ bỏ qua tệp "_"); không còn sợi chia sẻ thì xoá
    const ne = join(lib, 'library', '_silk', `_neuralese-${name}.json`);
    if (r.neuralese) { writeFileSync(ne, JSON.stringify(r.neuralese, null, 2) + '\n'); console.log(`đã ghi library/_silk/_neuralese-${name}.json: ${r.neuralese.items.length} phép chiếu`); } else rmSync(ne, { force: true });
    if (r.reuse) { writeFileSync(re, JSON.stringify(r.reuse, null, 2) + '\n'); console.log(`đã ghi library/_silk/_reuse-${name}.json: ${r.reuse.edges.length} lượt dùng lại`); } else rmSync(re, { force: true });
  } else if (cmd === 'maturity') {
    // [2026-12-20 12:25 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-10 — chỉ đọc; thoát 0 cả khi chưa Silk nào đạt (bảng để xem, không phải cổng). Sổ: --evidence <dir> cho repo chính, --evidence owner/repo=<dir> cho repo ở --with
    const all = (k) => argv.flatMap((x, i) => (x === k && i + 1 < argv.length ? [argv[i + 1]] : []));
    const books = Object.fromEntries(all('--evidence').map((x) => { const m = /^([\w.-]+\/[\w.-]+)=(.+)$/.exec(x); return m ? [m[1].toLowerCase(), resolve(m[2])] : ['', resolve(x)]; }));
    const others = Object.entries(withRepos() ?? {}).map(([name, d]) => ({ dir: d, name, evidence: books[name.toLowerCase()] }));
    try {
      const r = maturity([{ dir: repo, evidence: books[''] ?? books[String(ownRepo(repo)).toLowerCase()] }, ...others], { dir, library: opt('--library', null), only: opt('--silk', null) });
      console.log(argv.includes('--json') ? JSON.stringify(r, null, 2) : argv.includes('--md') ? maturityMarkdown(r) : maturityText(r));
    } catch (e) { console.error(`✘ ${e.message}`); process.exitCode = 2; }
  } else if (cmd === 'loop') {
    // [2026-12-24 09:04 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP FL-07 — chỉ đọc; thoát 0 cả khi chưa bài học nào lên đoạn cao (bảng để xem). Sổ lỗi: --ledger <tệp> hoặc chạy tools/kiem-loi-da-gap.mjs của --repo (kèm --kho cho repo ở --with)
    const all = (k) => argv.flatMap((x, i) => (x === k && i + 1 < argv.length ? [argv[i + 1]] : []));
    const books = Object.fromEntries(all('--evidence').map((x) => { const m = /^([\w.-]+\/[\w.-]+)=(.+)$/.exec(x); return m ? [m[1].toLowerCase(), resolve(m[2])] : ['', resolve(x)]; }));
    const w = withRepos() ?? {};
    try {
      let recs;
      if (opt('--ledger', null)) recs = JSON.parse(readFileSync(resolve(opt('--ledger')), 'utf8'));
      else {
        const tool = join(repo, 'tools', 'kiem-loi-da-gap.mjs');
        if (!existsSync(tool)) throw new Error('--repo không có tools/kiem-loi-da-gap.mjs; đưa --ledger <tệp json>');
        const kho = Object.entries(w).flatMap(([n, d]) => ['--kho', `${n.split('/').pop()}=${d}`]);
        let out; try { out = execFileSync(process.execPath, [tool, '--json', ...kho], { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { out = String(e.stdout ?? ''); }
        recs = JSON.parse(out);
      }
      const m = maturity([{ dir: repo, evidence: books[''] ?? books[String(ownRepo(repo)).toLowerCase()] }, ...Object.entries(w).map(([name, d]) => ({ dir: d, name, evidence: books[name.toLowerCase()] }))], { dir, library: opt('--library', null) });
      const silks = m.repos.flatMap((r) => r.silks.map((s) => ({ ...s, repo: r.repo })));
      const links = [repo, ...Object.values(w)].flatMap((r) => failureLinks(r, dir));
      let openBa = null;
      if (opt('--open-ba', null)) { try { openBa = (JSON.parse(execFileSync('git', ['-C', resolve(opt('--open-ba')), 'show', 'HEAD:catalog/upstream-snapshot.json'], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })).experience?.items ?? []).map((x) => x.failure_ref); } catch { openBa = null; } }
      const commits = Object.fromEntries(m.repos.map((r) => [r.repo, r.commit]));
      const query = arg && !arg.startsWith('--') ? arg : null;
      const r = learningLoop(recs, { silks, links, openBa, only: query, all: argv.includes('--all'), commits });
      console.log(argv.includes('--json') ? JSON.stringify(r, null, 2) : loopText(r));
    } catch (e) { console.error(`✘ ${e.message}`); process.exitCode = 2; }
  } else if (cmd === 'bind') {
    try {
      const r = silkBind(repo, { id: opt('--id', null), rule: opt('--rule', null), role: opt('--role', null), target: opt('--case', null), dir });
      console.log(r.added ? `đã nối trong ${r.path}` : `${r.path} đã có dòng này`);
    } catch (e) { console.error(`✘ ${e.message}`); process.exitCode = 2; }
  } else if (cmd === 'kpi') {
    // [2026-12-13 10:13 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — nhiều --repo được; --since YYYY-MM-DD đo tỉ lệ bắt nghiệp vụ
    const repos = argv.flatMap((a, i) => (a === '--repo' ? [resolve(argv[i + 1])] : []));
    const ref = opt('--ref', 'origin/main'); const since = opt('--since', undefined);
    const r = kpi(repos.length ? repos : [repo], { library: opt('--library', null), ref, since, dir });
    // [2026-12-14 05:05 PM Johnny Chu - Chu Hoàng Anh] MAT-12 — độ phủ tiếp nhận (cần --since) và chất lượng sợi theo từng repo
    for (const p of r.repos) if (p.status === 'OK') { if (since) p.intake = intake(p.repo, { ref, since, dir, library: loadLibrary(resolve(opt('--library', join(fileURLToPath(import.meta.url), '..', '..')))) }); p.quality = quality(p.repo, check(p.repo, dir).findings, { ref, dir }); }
    console.log(JSON.stringify(r, null, 2));
  } else if (cmd === 'gate') {
    const file = opt('--pr-body', null);
    // [2026-12-18 02:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-1 — REUSE ngoài repo giải qua thư viện của chính bản Platform đang chạy (commit ghim)
    const library = loadLibrary(resolve(opt('--library', join(fileURLToPath(import.meta.url), '..', '..'))));
    // [2026-12-18 02:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-2 — --shadow <prs.json>: chạy bóng trên PR đã merge (`gh pr list --state merged --json number,title,body,author,headRefName,baseRefName,mergeCommit`), chỉ báo cáo, luôn thoát 0
    // --business-path <glob> (lặp được): đo thử đường nghiệp vụ trước khi repo khai docs/silk/gate.json — chỉ khi chạy bóng
    if (opt('--shadow', null)) return console.log(JSON.stringify(shadow(repo, JSON.parse(readFileSync(opt('--shadow'), 'utf8')), { dir, library, paths: argv.flatMap((a, i) => (a === '--business-path' ? [argv[i + 1]] : [])) }), null, 2));
    const r = gate(repo, { base: opt('--base', 'origin/main'), head: opt('--head', 'HEAD'), body: file ? readFileSync(file, 'utf8') : '', dir, library });
    console.log(argv.includes('--json') ? JSON.stringify(r, null, 2) : gateReport(r));
    if (argv.includes('--strict') && ['MISSING', 'INVALID', 'UNKNOWN'].includes(r.status)) process.exit(1);
  } else if (cmd === 'daily') {
    const r = argv.includes('--base') ? diffSnapshots(repo, opt('--base'), opt('--head', 'HEAD'), dir) : daily(repo, opt('--date', new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)), opt('--ref', 'origin/main'), dir);
    console.log(JSON.stringify(r, null, 2));
    if (r.status !== 'OK') process.exit(1);
  } else {
    console.log('dùng: silk.mjs check|index|find "<ý định>"|show <id>|project <id> [--level card|essence|context] [--budget N]|impact|gate|readme|daily|stale|failures [<repo:L-nn>]|loop [<repo:L-nn>]|kpi|maturity|bind|publish --repo <dir> [--dir docs/silk]; silk.mjs --self-test'); // [2026-12-15 04:23 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-03 — câu dùng có project
    process.exit(2);
  }
}

if (process.argv[1] && resolve(process.argv[1]).endsWith('silk.mjs')) main(process.argv.slice(2));
