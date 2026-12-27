#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-27 10:31 PM Johnny Chu - Chu Hoàng Anh] OBM-G4 — bí danh repo: open-backend (tên GitHub mới) và open-silk (khoá chuẩn) cùng trỏ một mục.
//   Mọi công cụ tra / sinh Silk, thư viện, neuralese theo tên repo gọi canonical*() trước khi so hay đặt tên tệp, để không sinh
//   ID thứ hai hay tệp trùng (vd library/_silk/open-backend.json). Bảng bí danh: schema/repo-alias/repo-aliases.json (một nguồn).
//   node tools/lib/repo-alias.mjs --self-test      # bí danh ⇒ cùng mục (tra thư viện, Silk, chỉ mục symbol), không tệp trùng
//   node tools/lib/repo-alias.mjs check            # library/ không có tệp / thư mục nào mang tên bí danh
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const REPO_ALIASES_FILE = join(ROOT, 'schema', 'repo-alias', 'repo-aliases.json');
const table = JSON.parse(readFileSync(REPO_ALIASES_FILE, 'utf8'));
if (table.schema_version !== 'bizcity_repo_aliases@1') throw new Error('repo-aliases.json: schema_version phải là bizcity_repo_aliases@1');

/** { 'owner/alias' (chữ thường): 'owner/chuẩn' } */
const BY_SLUG = new Map(Object.entries(table.aliases).map(([a, c]) => [a.toLowerCase(), c]));
/** { 'alias' (chữ thường): 'chuẩn' } — tên ngắn, chỉ khi bí danh và khoá chuẩn cùng chủ. */
const BY_NAME = new Map(Object.entries(table.aliases).filter(([a, c]) => a.split('/')[0].toLowerCase() === c.split('/')[0].toLowerCase()).map(([a, c]) => [a.split('/')[1].toLowerCase(), c.split('/')[1]]));

export const REPO_ALIASES = Object.freeze({ ...table.aliases });

/** 'owner/tên' ⇒ 'owner/khoá-chuẩn' (không phân biệt hoa thường); không phải bí danh ⇒ trả nguyên. null / rỗng ⇒ trả nguyên. */
export function canonicalSlug(slug) {
  if (typeof slug !== 'string' || !slug) return slug;
  return BY_SLUG.get(slug.toLowerCase()) ?? slug;
}

/** Tên ngắn ('open-backend') hoặc 'owner/tên' ⇒ dạng chuẩn tương ứng; không phải bí danh ⇒ trả nguyên. */
export function canonicalName(name) {
  if (typeof name !== 'string' || !name) return name;
  return name.includes('/') ? canonicalSlug(name) : BY_NAME.get(name.toLowerCase()) ?? name;
}

/** Tham chiếu 'owner/repo:id' hoặc 'repo:id' (vd open-backend:L-215) ⇒ phần repo về khoá chuẩn, id giữ nguyên. */
export function canonicalRef(ref) {
  if (typeof ref !== 'string') return ref;
  const i = ref.lastIndexOf(':'); if (i <= 0) return ref;
  return `${canonicalName(ref.slice(0, i))}${ref.slice(i)}`;
}

/** Hai tên (ngắn hoặc owner/tên) có cùng một repo không. */
export const sameRepo = (a, b) => String(canonicalName(a) ?? '').toLowerCase() === String(canonicalName(b) ?? '').toLowerCase();

/** Tên ngắn của mọi bí danh (để quét tệp trùng). */
export const aliasNames = () => [...BY_NAME.keys()];

/** library/: đường dẫn nào có một đoạn (thư mục hoặc tên tệp bỏ đuôi / tiền tố _xxx-) trùng tên bí danh ⇒ tệp trùng của một khoá chuẩn. */
export function aliasDuplicates(libDir = join(ROOT, 'library')) {
  const names = new Set(aliasNames()); const bad = []; let files = 0;
  const walk = (d, rel) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      const stem = e.name.replace(/\.(json|jsonl|md)$/i, '').replace(/^_[a-z]+-/, '').toLowerCase();
      if (names.has(stem)) bad.push(`library/${r}`);
      if (e.isDirectory()) walk(join(d, e.name), r); else files++;
    }
  };
  if (existsSync(libDir)) walk(libDir, '');
  return { files, bad };
}

function selfTest() {
  const bad = []; const want = (n, ok) => { if (!ok) bad.push(n); };
  want('open-backend ⇒ open-silk (owner/tên)', canonicalSlug('hoanganh8389/open-backend') === 'hoanganh8389/open-silk');
  want('không phân biệt hoa thường', canonicalSlug('HoangAnh8389/Open-Backend') === 'hoanganh8389/open-silk');
  want('khoá chuẩn giữ nguyên', canonicalSlug('hoanganh8389/open-silk') === 'hoanganh8389/open-silk' && canonicalName('open-silk') === 'open-silk');
  want('repo khác giữ nguyên', canonicalSlug('hoanganh8389/open-ketoan') === 'hoanganh8389/open-ketoan' && canonicalName('open-kiot') === 'open-kiot' && canonicalSlug('khac/open-backend') === 'khac/open-backend');
  want('tên ngắn', canonicalName('open-backend') === 'open-silk' && canonicalName('OPEN-BACKEND') === 'open-silk');
  want('Silk ID giữ id', canonicalRef('hoanganh8389/open-backend:trust.authorization') === 'hoanganh8389/open-silk:trust.authorization' && canonicalRef('open-backend:L-215') === 'open-silk:L-215' && canonicalRef('inventory.fifo') === 'inventory.fifo');
  want('sameRepo', sameRepo('open-backend', 'hoanganh8389/open-silk'.split('/')[1]) && sameRepo('hoanganh8389/open-backend', 'hoanganh8389/open-silk') && !sameRepo('open-silk', 'open-ketoan'));
  want('null / rỗng không ném', canonicalSlug(null) === null && canonicalName('') === '' && canonicalRef(undefined) === undefined);

  // Thư viện Silk trên đĩa + repo đang làm có remote mới: cùng mục, không tự thấy mình là repo khác.
  const tmp = mkdtempSync(join(tmpdir(), 'repo-alias-'));
  return import('./silk-library.mjs').then(({ loadLibrary, findLibrary, ownRepo, silkLibraryName }) => {
    try {
      mkdirSync(join(tmp, 'library/_silk'), { recursive: true });
      const item = (id, repo) => ({ id, title: 'Phân quyền thao tác', intent: 'ai được làm thao tác nào', keywords: ['phân quyền'], implementation: 'partial', verification: 'none', acceptance: 'not-recorded', url: `https://github.com/${repo}/blob/${'a'.repeat(40)}/docs/silk/${id}.silk.md` });
      writeFileSync(join(tmp, 'library/_silk/open-silk.json'), JSON.stringify({ items: [item('trust.authorization', 'hoanganh8389/open-silk'), item('trust.audit', 'hoanganh8389/open-backend')] }));
      writeFileSync(join(tmp, 'library/_silk/open-ketoan.json'), JSON.stringify({ items: [item('trust.action-authorization', 'hoanganh8389/open-ketoan')] }));
      const all = loadLibrary(tmp);
      want('loadLibrary: link open-backend ⇒ repo open-silk (một khoá)', all.filter((x) => x.id.startsWith('trust.a') && x.id !== 'trust.action-authorization').every((x) => x.repo === 'hoanganh8389/open-silk'));
      const g = join(tmp, 'g'); mkdirSync(g);
      const run = (...a) => execFileSync('git', ['-C', g, ...a], { stdio: 'ignore' });
      run('init', '-q'); run('remote', 'add', 'origin', 'https://github.com/hoanganh8389/open-backend.git');
      want('ownRepo: remote open-backend ⇒ hoanganh8389/open-silk', ownRepo(g) === 'hoanganh8389/open-silk');
      const fromOld = findLibrary(tmp, 'phân quyền thao tác', 'hoanganh8389/open-silk', 10).map((h) => `${h.repo}:${h.id}`).sort();
      const fromNew = findLibrary(tmp, 'phân quyền thao tác', 'hoanganh8389/open-backend', 10).map((h) => `${h.repo}:${h.id}`).sort();
      want('findLibrary: bỏ sợi của chính mình dù gọi bằng tên nào', fromOld.join() === fromNew.join() && fromOld.join() === 'hoanganh8389/open-ketoan:trust.action-authorization');
      want('publish: tên tệp _silk/ theo khoá chuẩn, không open-backend.json', silkLibraryName([item('x', 'hoanganh8389/open-backend')]) === 'open-silk' && silkLibraryName([item('x', 'hoanganh8389/open-silk')]) === 'open-silk' && silkLibraryName([], 'open-backend') === 'open-silk' && silkLibraryName([item('x', 'hoanganh8389/open-ketoan')]) === 'open-ketoan');
    } finally { rmSync(tmp, { recursive: true, force: true }); }

    // Thư viện thật: tra bằng hai tên ra đúng một kết quả; không tệp trùng.
    const node = (...a) => execFileSync(process.execPath, a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
    const idx = JSON.parse(readFileSync(join(ROOT, 'library/index.json'), 'utf8'));
    const rel = idx.repos['open-silk']?.latest;
    if (rel) {
      const s = (r) => node('tools/library-agent.mjs', 'search', 'làm tròn tiền', '--repo', r, '--release', rel, '--json');
      const a = s('open-silk'); const b = s('open-backend');
      want(`library-agent search --repo open-backend = open-silk (${rel})`, a === b && JSON.parse(a).results?.length > 0);
      const f = (r) => JSON.parse(node('tools/symbol-inventory.mjs', 'find', 'money', '--repo', r, '--json'));
      const fa = f('open-silk'); const fb = f('open-backend');
      want('symbol-inventory find --repo open-backend = open-silk', JSON.stringify(fa) === JSON.stringify(fb) && fa.results.length === 1 && fa.results[0].repo === 'open-silk');
    } else want('library/index.json có open-silk', false);
    const d = aliasDuplicates();
    want(`library/ không có tệp mang tên bí danh (${d.files} tệp)`, d.bad.length === 0);
    return import('../library-activity.mjs').then(({ fromGithub }) => {
      // Sổ hoạt động: GitHub trả full_name mới sau khi đổi tên, repo_id giữ nguyên ⇒ cùng sự kiện, cùng khoá chuẩn.
      const repos = { repos: { 'open-silk': { repo_id: 1474656658, repo_slug: 'hoanganh8389/open-silk', default_branch: 'main' } } };
      const pr = (full) => ({ action: 'opened', number: 9, pull_request: { number: 9, state: 'open', merged: false, created_at: '2026-12-27T00:00:00Z', updated_at: '2026-12-27T00:00:00Z', user: { id: 1 }, base: { ref: 'main', sha: 'a'.repeat(40) }, head: { sha: 'b'.repeat(40) } }, repository: { id: 1474656658, full_name: full } });
      const a = fromGithub(pr('hoanganh8389/open-silk'), { event: 'pull_request', repos, receivedAt: '2026-12-27T00:00:00Z' });
      const b = fromGithub(pr('hoanganh8389/open-backend'), { event: 'pull_request', repos, receivedAt: '2026-12-27T00:00:00Z' });
      want('library-activity: PR của repo đã đổi tên nhận như cũ, cùng event_id', Boolean(a.event) && Boolean(b.event) && a.event.event_id === b.event.event_id && b.event.repo_slug === 'hoanganh8389/open-silk');
      const c = fromGithub(pr('khac/open-backend'), { event: 'pull_request', repos, receivedAt: '2026-12-27T00:00:00Z' });
      want('library-activity: repo_id đúng nhưng chủ khác ⇒ vẫn từ chối', Boolean(c.rejected));
      return bad;
    });
  });
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) {
    selfTest().then((bad) => { for (const b of bad) console.error(`  ✘ ${b}`); console.log(`OBM-G4 repo-alias --self-test — ${bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`); process.exitCode = bad.length ? 1 : 0; });
  } else if (argv[0] === 'check') {
    const d = aliasDuplicates();
    for (const b of d.bad) console.error(`  ✘ ${b}: tên bí danh — dữ liệu phải nằm dưới khoá chuẩn (${canonicalName(b.split('/').pop().replace(/\.(json|jsonl|md)$/i, '').replace(/^_[a-z]+-/, ''))})`);
    console.log(`OBM-G4 repo-alias check — ${d.files} tệp trong library/, ${d.bad.length} trùng bí danh — ${d.bad.length ? 'KHÔNG ĐẠT' : 'ĐẠT'}`);
    process.exitCode = d.bad.length ? 1 : 0;
  } else { console.error('dùng: node tools/lib/repo-alias.mjs --self-test | check'); process.exitCode = 2; }
}
