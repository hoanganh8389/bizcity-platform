// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-13 10:13 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — sáu chỉ số Silk tính lại được từ Git, và tỉ lệ PR đụng vùng có sợi mà sợi được cập nhật. Không lập sổ, không gọi mạng.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parse, refsOf } from '../silk.mjs';
import { reuseReceipts } from './silk-receipt.mjs';

const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const lines = (s) => s.split('\n').filter(Boolean);

function silksAt(repo, ref, dir) {
  return lines(git(repo, ['ls-tree', '--name-only', ref, `${dir}/`])).filter((p) => p.endsWith('.silk.md'))
    .map((p) => parse(git(repo, ['show', `${ref}:${p}`]))).filter(Boolean);
}

/** Merge vào nhánh chính từ `since`: đụng tệp mà một sợi đang dẫn thì có sửa docs/silk không. Chỉ đo được vùng đã có sợi. */
export function capture(repo, { ref = 'origin/main', since, dir = 'docs/silk' }) {
  const out = { since, relevant: 0, with_silk: 0, without_silk: [] };
  for (const row of lines(git(repo, ['log', '--first-parent', `--since=${since}`, '--format=%H%x09%P%x09%s', ref]))) {
    const [sha, parents, subject] = row.split('\t');
    const base = parents.split(' ')[0];
    if (!base) continue;
    const files = lines(git(repo, ['diff', '--name-only', '--no-renames', base, sha]));
    const refs = silksAt(repo, base, dir).flatMap((s) => refsOf(s.body).map((r) => r.split('#')[0]));
    const hit = files.some((f) => !f.startsWith(`${dir}/`) && refs.some((r) => (r.endsWith('/') ? f.startsWith(r) : f === r)));
    if (!hit) continue;
    out.relevant++;
    if (files.some((f) => f.startsWith(`${dir}/`) && f.endsWith('.silk.md'))) out.with_silk++;
    else out.without_silk.push({ commit: sha.slice(0, 9), subject });
  }
  return out;
}

export function kpi(repos, { library, ref = 'origin/main', since, dir = 'docs/silk' } = {}) {
  const sum = { retrospective: 0, native: 0, accepted: 0 };
  // [2026-12-16 11:09 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát C1 — đếm theo loại tài sản (business / trust, thiếu kind = business) và ma trận gốc × repo: sợi trust nào được repo nào khai dùng lại.
  //   Chỉ là tự khai (derived_from / extends / composed_of / requires); dùng lại đã kiểm chứng vẫn chỉ tính từ biên nhận thư viện đã ký.
  const byKind = {}; const roots = new Map();
  const people = new Set();
  let uncredited = 0;
  const reuse = [];
  const per = repos.map((repo) => {
    let silks;
    try { silks = silksAt(repo, ref, dir); } catch { return { repo, status: 'UNKNOWN' }; }
    for (const { meta: m } of silks) {
      const kind = m.kind ?? 'business'; byKind[kind] = (byKind[kind] ?? 0) + 1;
      if (kind === 'trust') roots.set(`${m.repo}:${m.id}`, roots.get(`${m.repo}:${m.id}`) ?? new Set());
      // [2026-12-13 11:20 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — tái sử dụng tự khai: sợi trỏ sang sợi của repo khác (owner/repo:id)
      for (const target of ['derived_from', 'extends', 'composed_of', 'requires'].flatMap((k) => list(m[k]))) {
        const other = String(target).split(':')[0];
        if (String(target).includes(':') && other !== m.repo) reuse.push({ by: `${m.repo}:${m.id}`, uses: target });
      }
      if (m.origin === 'native') {
        sum.native++;
        if (list(m.contributors).length) for (const c of list(m.contributors)) people.add(c); else uncredited++;
      } else sum.retrospective++;
      if (m.acceptance === 'accepted') sum.accepted++;
    }
    return { repo, status: 'OK', silks: silks.length, ...(since ? { capture: capture(repo, { ref, since, dir }) } : {}) };
  });
  const lib = library && join(library, 'library', '_silk');
  // [2026-12-14 08:07 PM Johnny Chu - Chu Hoàng Anh] SILK-LOOP — _silk còn có tệp người góp (_people-*.json) không có items; trước đây làm kpi sập
  const indexed = !library ? 'UNKNOWN' : !existsSync(lib) ? 0 : readdirSync(lib).filter((f) => f.endsWith('.json')).reduce((n, f) => n + (JSON.parse(readFileSync(join(lib, f), 'utf8')).items?.length ?? 0), 0);
  // [2026-12-16 12:32 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C14 — có thư viện thì đếm sợi có biên nhận dùng lại (cận dưới; dùng lại chỉ tự khai không tính)
  const rc = library ? reuseReceipts(library).receipts : null;
  return {
    schema_version: 'bizcity_silk_kpi@1',
    retrospective: sum.retrospective, native: sum.native,
    native_contributors: [...people].sort(), native_without_contributor: uncredited,
    indexed_in_library: indexed, reused_by_other_repo: rc ? new Set(rc.map((x) => x.uses)).size : 'UNKNOWN', ...(rc ? { reuse_receipts: rc.length, reuse_basis: 'receipts-lower-bound', reuse_by_evidence: Object.fromEntries(['inherited-invariants', 'inherited-invariants-target-card-only', 'test-run'].map((e) => [e, rc.filter((x) => x.evidence === e).length])) } : {}), declared_reuse: reuse, accepted: sum.accepted,
    by_kind: Object.fromEntries(Object.entries(byKind).sort()),
    trust_roots: Object.fromEntries([...roots.keys()].sort().map((root) => [root, [...new Set(reuse.filter((x) => x.uses.toLowerCase() === root.toLowerCase()).map((x) => x.by.split(':')[0]))].sort()])),
    repos: per,
  };
}

export function kpiSelfTest(want) {
  const dir = mkdtempSync(join(tmpdir(), 'silk-kpi-'));
  try {
    const run = (...a) => git(dir, a);
    const put = (f, t) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t); };
    const commit = (m) => { run('add', '-A'); run('commit', '-qm', m); };
    run('init', '-q'); run('config', 'user.email', 't@example.invalid'); run('config', 'user.name', 't'); run('config', 'core.autocrlf', 'false');
    const silk = (extra) => `---\nid: a.one\n${extra}\nacceptance: not-recorded\n---\n\n## Quy tắc hiện hành\n| R01 | x | \`src/a.ts#a\` |\n`;
    put('src/a.ts', '1\n'); put('docs/silk/a.one.silk.md', silk('origin: retrospective')); commit('base');
    put('src/a.ts', '2\n'); commit('đổi mã, quên sợi');
    put('docs/silk/a.two.silk.md', '---\nid: a.two\nrepo: o/me\norigin: retrospective\nderived_from: [o/other:a.one, o/me:a.one]\n---\n'); commit('sợi dùng lại');
    put('src/a.ts', '3\n'); put('docs/silk/a.one.silk.md', silk('origin: native\ncontributors: [Thủy]')); commit('đổi mã và sợi');
    put('src/other.ts', 'x\n'); commit('vùng chưa có sợi');
    const r = kpi([dir], { ref: 'HEAD', since: '2000-01-01' });
    const c = r.repos[0].capture;
    want('kpi: đếm native và người góp', r.native === 1 && r.retrospective === 1 && r.declared_reuse.length === 1 && r.native_contributors.join() === 'Thủy');
    want('kpi: chỉ tính commit đụng vùng có sợi', c.relevant === 2 && c.with_silk === 1 && c.without_silk[0].subject === 'đổi mã, quên sợi');
    want('kpi: không đọc được ref là UNKNOWN', kpi([dir], { ref: 'khong-co' }).repos[0].status === 'UNKNOWN');
    put('library/_silk/a.json', '{"items":[{},{}]}'); put('library/_silk/_people-a.json', '{"people":[]}');
    want('kpi: tệp người góp trong thư viện không làm sập, không tính là sợi', kpi([dir], { ref: 'HEAD', library: dir }).indexed_in_library === 2);
    // [2026-12-16 11:09 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát C1 — tự kiểm
    put('docs/silk/trust.idem.silk.md', '---\nid: trust.idem\nkind: trust\nproperty_refs: [TS-03]\nrepo: o/me\norigin: retrospective\n---\n'); commit('gốc trust');
    const k = kpi([dir], { ref: 'HEAD' });
    want('kpi C1: đếm theo kind, thiếu kind là business', k.by_kind.business === 2 && k.by_kind.trust === 1);
    want('kpi C1: gốc trust chưa ai dùng ⇒ hàng rỗng (không bịa dùng lại)', JSON.stringify(k.trust_roots) === '{"o/me:trust.idem":[]}');
    put('docs/silk/a.three.silk.md', '---\nid: a.three\nrepo: o/cake\norigin: native\ncontributors: [x]\nderived_from: [o/me:trust.idem]\n---\n'); commit('repo khác khai dùng gốc trust');
    want('kpi C1: repo khác khai derived_from ⇒ hiện ở ma trận', kpi([dir], { ref: 'HEAD' }).trust_roots['o/me:trust.idem'].join() === 'o/cake');
    want('kpi: không có thư viện là UNKNOWN', r.indexed_in_library === 'UNKNOWN' && r.reused_by_other_repo === 'UNKNOWN');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
