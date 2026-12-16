// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-14 10:02 PM Johnny Chu - Chu Hoàng Anh] LINT-01 — phần tất định của năm luật OpenSilk Lint (BIZCITY-LINT-v1.md). Chỉ tìm mẫu thấy rõ trong MỘT tệp; phần cần suy luận để lớp semantic.
//   TypeScript do repo được quét cung cấp (R-PLAT-5), nhận qua tham số `ts`. Mỗi hàm luật: (c, ctx) => [{ line, message }] — không đọc đĩa, không gọi mạng.

import { createHash } from 'node:crypto';

/** Đổi phần dùng chung bên dưới theo cách làm đổi kết quả ⇒ tăng số này: đệm của mọi luật hết hiệu lực. */
export const HELPERS_VERSION = 1;
const TEST_FILE = /(^|\/)(tests?|__tests__)\/|\.(test|spec)\.[cm]?[jt]sx?$/;
export const isTestFile = (p) => TEST_FILE.test(p);
export const CODE_FILE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;

/** Đọc cú pháp một tệp và gói các hàm tra cứu cho luật. `fatal` > 0 ⇒ kết quả không đủ tin (cổng BỊ CHẶN). */
export function parseFile(ts, path, text) {
  const kind = /x$/.test(path) ? ts.ScriptKind.TSX : /\.[cm]?js$/.test(path) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, kind);
  const c = { ts, sf, path, text, fatal: sf.parseDiagnostics?.length ?? 0 };
  c.line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  c.src = (n) => n.getText(sf).replace(/\s+/g, ' ');
  c.walk = (n, f) => { if (f(n) !== false) ts.forEachChild(n, (k) => c.walk(k, f)); };
  /** Bỏ ngoặc, await, as, !, satisfies. */
  c.bare = (n) => {
    while (n && (ts.isParenthesizedExpression(n) || ts.isAwaitExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n) || ts.isSatisfiesExpression?.(n))) n = n.expression;
    return n;
  };
  c.has = (n, pred) => { let hit = false; c.walk(n, (x) => { if (hit) return false; if (pred(x)) hit = true; return !hit; }); return hit; };
  c.fnOf = (n) => { let p = n.parent; while (p && !ts.isFunctionLike(p)) p = p.parent; return p ?? sf; };
  c.strings = (n) => (ts.isStringLiteralLike(n) ? n.text : ts.isTemplateExpression(n) ? n.head.text + n.templateSpans.map((s) => `\${${c.src(s.expression)}}${s.literal.text}`).join('') : null);
  c.key = (p) => p.name.getText(sf).replace(/['"]/g, '');
  return c;
}

// ── LINT-001 — test không tự chứng minh ──────────────────────────────────────────────────────
const EQ = new Set(['toBe', 'toEqual', 'toStrictEqual']);
const ASSERT_EQ = new Set(['equal', 'strictEqual', 'deepEqual', 'deepStrictEqual']);
const ASSERT_NE = new Set(['notEqual', 'notStrictEqual', 'notDeepEqual', 'notDeepStrictEqual']);
const MOCK_RETURN = new Set(['mockReturnValue', 'mockResolvedValue', 'mockReturnValueOnce', 'mockResolvedValueOnce']);
const MOCK_FN = /^(vi|jest|mock|t\.mock)\.fn$/;
// Tính chất biến hình ghi rõ ở tên test: tất định, ổn định, trả cùng tham chiếu — là hành vi có nghĩa, không phải tự chứng minh.
const METAMORPHIC = /tất định|ổn định|cùng tham chiếu|bộ nhớ đệm|lặp lại|determin|idempot|stable|same reference|memoi|\bcached?\b/i;

/** Phép so bằng / khác của expect và node:assert: { actual, expected, node, negate, deep: so theo nội dung }; không phải phép so ⇒ null. */
function comparison(c, n) {
  const { ts } = c;
  if (!ts.isCallExpression(n) || !ts.isPropertyAccessExpression(n.expression)) return null;
  const name = n.expression.name.text; const recv = n.expression.expression; const args = n.arguments;
  if (EQ.has(name) && args.length === 1) {
    let r = recv; let negate = false;
    while (ts.isPropertyAccessExpression(r)) { if (r.name.text === 'not') negate = true; r = r.expression; }
    return ts.isCallExpression(r) && c.src(r.expression) === 'expect' && r.arguments.length ? { actual: r.arguments[0], expected: args[0], node: n, negate, deep: name !== 'toBe' } : null;
  }
  if ((ASSERT_EQ.has(name) || ASSERT_NE.has(name)) && args.length >= 2 && /^(assert|t\.assert)(\.strict)?$/.test(c.src(recv))) return { actual: args[0], expected: args[1], node: n, negate: ASSERT_NE.has(name), deep: /^deep/.test(name) };
  return null;
}

/** Tên mock → các giá trị đã cài (chữ nguồn), gom trong cả tệp. */
function mockValues(c) {
  const { ts } = c; const mocks = new Map();
  const add = (name, value) => { if (value) mocks.set(name, [...(mocks.get(name) ?? []), c.src(c.bare(value))]); };
  c.walk(c.sf, (n) => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && MOCK_RETURN.has(n.expression.name.text)) {
      const r = n.expression.expression;
      if (ts.isIdentifier(r)) add(r.text, n.arguments[0]);
      else if (ts.isVariableDeclaration(n.parent) && ts.isIdentifier(n.parent.name) && ts.isCallExpression(r) && MOCK_FN.test(c.src(r.expression))) add(n.parent.name.text, n.arguments[0]);
    }
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && ts.isCallExpression(n.initializer) && MOCK_FN.test(c.src(n.initializer.expression))) {
      const f = n.initializer.arguments[0];
      if (f && ts.isArrowFunction(f) && !ts.isBlock(f.body)) add(n.name.text, f.body);
    }
  });
  return mocks;
}

function selfProving(c) {
  const { ts } = c; const out = []; const mocks = mockValues(c); const cases = [];
  const literal = (n) => ts.isStringLiteralLike(n) || ts.isNumericLiteral(n) || [ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(n.kind);
  const callee = (n) => { const b = c.bare(n); return ts.isCallExpression(b) ? c.src(b.expression) : null; };
  c.walk(c.sf, (n) => { if (ts.isCallExpression(n) && n.arguments.length >= 2 && /^(it|test)(\.(only|concurrent))?$/.test(c.src(n.expression))) cases.push(n); });
  for (const t of cases) {
    const pairs = []; const consts = new Map();
    c.walk(t, (n) => {
      if (n !== t && cases.includes(n)) return false;
      const p = comparison(c, n); if (p) pairs.push(p);
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && (n.parent.flags & ts.NodeFlags.Const) && literal(c.bare(n.initializer))) consts.set(n.name.text, c.src(c.bare(n.initializer)));
      return true;
    });
    const differs = new Set(pairs.filter((p) => p.negate).flatMap((p) => [callee(p.actual), callee(p.expected)]).filter(Boolean));
    const metamorphic = METAMORPHIC.test(c.strings(t.arguments[0]) ?? '');
    for (const p of pairs.filter((x) => !x.negate)) {
      const a = c.bare(p.actual); const b = c.bare(p.expected); const sa = c.src(a); const sb = c.src(b); const line = c.line(p.node);
      if (sa === sb) {
        const call = c.has(a, (x) => ts.isCallExpression(x) || ts.isNewExpression(x));
        // toBe / strictEqual trên hai lần gọi có thể là kiểm CÙNG THAM CHIẾU (đệm, một thể hiện mỗi khoá); phần tĩnh không biết kiểu nên không báo.
        if (call && (!p.deep || metamorphic || differs.has(callee(a)))) continue;
        out.push({ line, message: call ? `hai vế cùng một lời gọi ${sa.slice(0, 80)} — hàm sai thì cả hai vế cùng sai` : `hai vế giống hệt nhau (${sa.slice(0, 60)}) — luôn đúng` });
      } else if (ts.isCallExpression(a) && ts.isIdentifier(a.expression) && mocks.get(a.expression.text)?.includes(sb)) {
        out.push({ line, message: `gọi thẳng mock ${a.expression.text} rồi so với chính giá trị đã cài — không mã thật nào được chạy` });
      } else if (ts.isIdentifier(a) && consts.get(a.text) === sb) out.push({ line, message: `so hằng ${a.text} với chính chữ vừa gán` });
    }
  }
  return out;
}

// ── LINT-002 — không lưu trùng nội dung lớn ──────────────────────────────────────────────────
const LARGE = /(body|content|contents|text|html|markdown|payload|raw|document|xml|json|pdf|base64|blob|transcript|report|snapshot)$/i;
const HISTORY = /audit|snapshot|version|outbox|inbox|event|history|journal|ledger|log|evidence|archive|receipt/i;
const SAVE_FN = /^(save|persist|store|upsert)([A-Z]\w*)?$/;

function duplicatePayload(c) {
  const { ts } = c; const out = [];
  const check = (root, sink) => {
    const seen = new Map();
    const visit = (o, at) => {
      for (const p of o.properties) {
        if (!ts.isPropertyAssignment(p) && !ts.isShorthandPropertyAssignment(p)) continue;
        const where = at + c.key(p);
        let v = ts.isPropertyAssignment(p) ? c.bare(p.initializer) : p.name;
        if (ts.isCallExpression(v) && c.src(v.expression) === 'JSON.stringify' && v.arguments.length) v = c.bare(v.arguments[0]);
        if (ts.isObjectLiteralExpression(v)) { visit(v, `${where}.`); continue; }
        if (!ts.isIdentifier(v) && !ts.isPropertyAccessExpression(v)) continue;
        const name = c.src(v);
        if (!LARGE.test(name.split('.').pop())) continue;
        if (seen.has(name)) out.push({ line: c.line(p), message: `${name} đã lưu ở "${seen.get(name)}", lưu lại ở "${where}" trong cùng một lượt ghi (${sink})` });
        else seen.set(name, where);
      }
    };
    visit(root, '');
  };
  c.walk(c.sf, (n) => {
    if (!ts.isCallExpression(n)) return true;
    const e = n.expression; const arg = n.arguments[0] && c.bare(n.arguments[0]);
    if (!arg || !ts.isObjectLiteralExpression(arg)) return true;
    if (ts.isPropertyAccessExpression(e) && (e.name.text === 'values' || e.name.text === 'set')) {
      const t = /\.?(insertInto|updateTable)\(\s*['"`]([\w.]+)/.exec(c.src(e.expression));
      if (t && !HISTORY.test(t[2])) check(arg, t[2]);
    } else {
      const name = ts.isIdentifier(e) ? e.text : ts.isPropertyAccessExpression(e) ? e.name.text : '';
      if (SAVE_FN.test(name) && !HISTORY.test(name)) check(arg, `${name}()`);
    }
    return true;
  });
  return out;
}

// ── LINT-003 — phần đầu prompt không biến động ───────────────────────────────────────────────
const VOLATILE = /^(Date\.now|Math\.random|performance\.now|process\.hrtime(\.bigint)?|(crypto\.)?randomUUID|(crypto\.)?randomBytes|nanoid|uuidv?[0-9]?|ulid)$/;
const PROMPT_NAME = /(prompt_?prefix|system_?(message|text|instructions?)|^instructions?$|^preamble$|prompt$)/i;
const NOT_PREFIX = /user|tail|latest|suffix|log|title|label|placeholder/i;

function volatilePrefix(c) {
  const { ts } = c; const out = []; const seen = new Set(); const decl = new Map();
  const promptFile = /cache_control|role\s*:\s*['"]system['"]|system_?prompt|prompt_?(prefix|builder)|silk index/i.test(c.text);
  if (!promptFile && !/prompt|\bsystem\s*:/i.test(c.text)) return out;
  c.walk(c.sf, (n) => { if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) decl.set(n.name.text, n.initializer); });
  const direct = (n) => (ts.isCallExpression(n) && VOLATILE.test(c.src(n.expression))) || (ts.isNewExpression(n) && c.src(n.expression) === 'Date' && !n.arguments?.length);
  // Nguồn biến động trong một biểu thức, kể cả qua một hằng khai trong cùng tệp.
  const source = (root, depth = 0) => {
    let hit = null;
    c.walk(root, (n) => {
      if (hit || (n !== root && ts.isFunctionLike(n))) return false;
      if (direct(n)) { hit = c.src(n); return false; }
      if (!depth && ts.isIdentifier(n) && decl.has(n.text) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) && !ts.isFunctionLike(c.bare(decl.get(n.text)))) {
        const s = source(decl.get(n.text), 1); if (s) hit = `${n.text} = ${s}`;
      }
      return !hit;
    });
    return hit;
  };
  // Chỉ xét biểu thức GHÉP CHỮ: mẫu chuỗi, phép +, [..].join().
  const glued = (n) => ts.isTemplateExpression(n) || (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) || (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'join');
  const report = (root, where) => c.walk(root, (n) => {
    if (!glued(n)) return true;
    const s = source(n); const line = c.line(n);
    if (s && !seen.has(line)) { seen.add(line); out.push({ line, message: `${where} chứa giá trị đổi mỗi lần chạy (${s.slice(0, 60)}) — phần đầu prompt đổi thì đệm ngữ cảnh mất` }); }
    return false;
  });
  const isPrompt = (name) => !NOT_PREFIX.test(name) && (PROMPT_NAME.test(name) || (promptFile && /prefix$/i.test(name)));
  c.walk(c.sf, (n) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && isPrompt(n.name.text)) report(n.initializer, n.name.text);
    else if (ts.isFunctionDeclaration(n) && n.name && n.body && /prompt/i.test(n.name.text) && !NOT_PREFIX.test(n.name.text)) c.walk(n.body, (r) => { if (ts.isReturnStatement(r) && r.expression) report(r.expression, n.name.text); return true; });
    else if (ts.isObjectLiteralExpression(n)) {
      const prop = (k) => n.properties.find((p) => ts.isPropertyAssignment(p) && c.key(p) === k)?.initializer;
      if (prop('role') && /^['"]system['"]$/.test(c.src(prop('role'))) && prop('content')) report(prop('content'), 'tin nhắn system');
      if (prop('system') && (prop('model') || n.properties.some((p) => p.name && c.key(p) === 'messages'))) report(prop('system'), 'system');
    }
    return true;
  });
  return out;
}

// ── LINT-004 — không sửa / xoá dữ liệu ngoài phạm vi ─────────────────────────────────────────
/** Tệp trong modules/<khoá>/ ⇒ schema mod_<khoá> của module đó (quy ước CSDL module của lõi); ngoài module ⇒ null. */
export const moduleSchema = (path) => { const m = /(?:^|\/)modules\/([^/]+)\//.exec(path ?? ''); return m ? `mod_${m[1].replace(/-/g, '_')}` : null; };
/** Danh mục bảng từ migration: bảng có cột đơn vị, bảng ép RLS (FORCE). `files` = [{ path, text }] theo thứ tự chạy. */
export function tenancyCatalog(files, column) {
  const owned = new Set(); const rls = new Set(); const all = new Set(); const sets = [owned, rls, all];
  let schema = null;
  const id = (s) => { const t = s.replace(/"/g, '').toLowerCase(); return t.startsWith('public.') ? t.slice(7) : schema && !t.includes('.') ? `${schema}.${t}` : t; };
  const NAME = '((?:"?\\w+"?\\.)?"?\\w+"?)';
  const CREATE = new RegExp(`CREATE\\s+(?:UNLOGGED\\s+)?TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?${NAME}\\s*\\(`, 'gi');
  const ALTER = new RegExp(`ALTER\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?(?:ONLY\\s+)?${NAME}([^;]*)`, 'gi');
  const DROP = new RegExp(`DROP\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?${NAME}`, 'gi');
  const COL = new RegExp(`(^|[\\s,(])"?${column}"?\\s+\\w`, 'i');
  const ADD = new RegExp(`ADD\\s+(?:COLUMN\\s+)?(?:IF\\s+NOT\\s+EXISTS\\s+)?"?${column}"?\\s`, 'i');
  for (const { path, text } of files) {
    schema = moduleSchema(path);
    const s = text.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of s.matchAll(DROP)) for (const set of sets) set.delete(id(m[1]));
    for (const m of s.matchAll(CREATE)) {
      const from = m.index + m[0].length; let i = from; let depth = 1;
      while (i < s.length && depth) { if (s[i] === '(') depth++; else if (s[i] === ')') depth--; i++; }
      all.add(id(m[1])); if (COL.test(s.slice(from, i))) owned.add(id(m[1]));
    }
    for (const m of s.matchAll(ALTER)) {
      const t = id(m[1]); const to = /^\s*RENAME\s+TO\s+"?(\w+)"?/i.exec(m[2]);
      if (ADD.test(m[2])) owned.add(t);
      if (/(NO\s+FORCE|DISABLE)\s+ROW\s+LEVEL/i.test(m[2])) rls.delete(t);
      else if (/FORCE\s+ROW\s+LEVEL\s+SECURITY/i.test(m[2])) rls.add(t);
      if (to) for (const set of sets) if (set.delete(t)) set.add(id(to[1]));
    }
    // Vòng lặp DO $$ … format('… FORCE ROW LEVEL SECURITY', t): mọi tên trong ngoặc đơn của khối là bảng được ép.
    for (const m of s.matchAll(/DO\s+(\$\w*\$)([\s\S]*?)\1/gi)) if (/format\([^;]*FORCE\s+ROW\s+LEVEL\s+SECURITY/i.test(m[2])) for (const q of m[2].matchAll(/'(\w+)'/g)) rls.add(id(q[1]));
  }
  const list = (x) => [...x].sort();
  return { column, owned: list(owned), rls: list(rls), tables: list(all) };
}

const RAW_WRITE = /^\s*(?:UPDATE\s+(?:ONLY\s+)?([\w".]+)(?:\s+(?:AS\s+)?\w+)?\s+SET\b|DELETE\s+FROM\s+(?:ONLY\s+)?([\w".]+))/i;
const LIMITS = /^(where|whereRef|innerJoin|using|from|\$if|\$call)$/;

function unscopedMutation(c, ctx) {
  const { ts } = c; const out = []; const cat = ctx.tenancy;
  if (!cat) return out;
  const owned = new Set(cat.owned); const rls = new Set(cat.rls); const known = new Set(cat.tables);
  const camel = cat.column.replace(/_(\w)/g, (_, x) => x.toUpperCase());
  const scoped = new RegExp(`\\b(${cat.column}|${camel}|${camel.replace(/Id$/, '')}\\.id)\\b`);
  const stat = (k) => { if (ctx.stats) ctx.stats[k] = (ctx.stats[k] ?? 0) + 1; };
  // Rào trước đó trong cùng hàm: đã đọc đúng bảng này kèm đơn vị, và có đường dừng sau đó.
  const guarded = (n, t) => {
    const fn = c.fnOf(n); const before = c.text.slice(fn.getStart(c.sf), n.getStart(c.sf)); const at = before.lastIndexOf(`selectFrom('${t.split('.').pop()}`);
    return at >= 0 && scoped.test(before.slice(at).split(/;\s*\n/)[0]) && /\b(throw|return)\b/.test(before.slice(at));
  };
  // Điều kiện lấy khoá từ một bản ghi đã nạp kèm đơn vị ngay trong hàm: `const x = …tenantId…` rồi `where('id', '=', x.id)`; không thấy thì x.id ném lỗi.
  const loaded = (n, limits) => {
    const fn = c.fnOf(n); const before = c.text.slice(fn.getStart(c.sf), n.getStart(c.sf));
    return [...limits.matchAll(/\b([A-Za-z_$][\w$]*)!?\.\w*id\b/gi)].some((m) => { const at = before.lastIndexOf(`const ${m[1]} = await `); return at >= 0 && scoped.test(before.slice(at).split(/;\s*\n/)[0]); });
  };
  const judge = (n, table, limits, verb) => {
    const bare = table.replace(/"/g, '').replace(/^public\./, '').toLowerCase(); const own = `${moduleSchema(c.path)}.${bare}`;
    const t = known.has(own) ? own : bare;
    const why = !owned.has(t) ? (known.has(t) ? 'global_table' : 'unknown_table') : scoped.test(limits) ? 'predicate' : rls.has(t) ? 'rls_only' : guarded(n, t) || loaded(n, limits) ? 'guarded' : 'finding';
    stat(why);
    if (why === 'finding') out.push({ line: c.line(n), message: `${verb} ${t} không có điều kiện ${cat.column}, bảng cũng không ép RLS — chưa thấy ranh giới đơn vị ở đây` });
  };
  const chainOf = (n) => { let p = n; while (p.parent && (ts.isPropertyAccessExpression(p.parent) || ts.isCallExpression(p.parent)) && p.parent.expression === p) p = p.parent; return p; };
  c.walk(c.sf, (n) => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && /^(updateTable|deleteFrom)$/.test(n.expression.name.text) && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) {
      // Chỉ phần điều kiện: đặt cột đơn vị trong .set() không giới hạn dòng bị sửa.
      const limits = [];
      for (let p = chainOf(n); p !== n; p = p.expression) if (ts.isCallExpression(p) && ts.isPropertyAccessExpression(p.expression) && LIMITS.test(p.expression.name.text)) limits.push(...p.arguments.map((a) => c.src(a)));
      judge(n, n.arguments[0].text.split(/\s+as\s+/i)[0], limits.join(' '), n.expression.name.text === 'updateTable' ? 'sửa' : 'xoá');
    }
    const s = c.strings(n); const m = s && RAW_WRITE.exec(s);
    if (m) judge(n, m[1] ?? m[2], /\b(WHERE|USING|FROM)\b/i.test(s) ? s.slice(s.search(/\bWHERE\b/i)) : '', m[1] ? 'sửa' : 'xoá');
    return true;
  });
  return out;
}

// ── LINT-005 — mô tả API phải thêm thông tin ─────────────────────────────────────────────────
const letters = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const ONE_NAME = /^[a-z][a-z0-9]*([A-Z][a-z0-9]*)+$|^[a-z][a-z0-9]*(_[a-z0-9]+)+$/;

function redundantCopy(c) {
  const { ts } = c; const out = [];
  const judge = (node, text, key) => {
    const t = text.trim();
    if (key && letters(t) === letters(key)) out.push({ line: c.line(node), message: `mô tả "${t}" chỉ nhắc lại tên trường ${key}` });
    else if (ONE_NAME.test(t)) out.push({ line: c.line(node), message: `mô tả "${t}" chỉ là một tên, không nói nghĩa` });
  };
  // Tên trường mà cả chuỗi z.x().y().describe(…) được gán vào.
  const fieldOf = (n) => { let p = n; while (p.parent && (ts.isPropertyAccessExpression(p.parent) || ts.isCallExpression(p.parent)) && p.parent.expression === p) p = p.parent; return p.parent && ts.isPropertyAssignment(p.parent) ? c.key(p.parent) : null; };
  c.walk(c.sf, (n) => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'describe' && n.arguments.length === 1 && ts.isStringLiteralLike(n.arguments[0])) judge(n.arguments[0], n.arguments[0].text, fieldOf(n));
    // JSON Schema: { properties: { x: { type, description } } }
    if (ts.isPropertyAssignment(n) && c.key(n) === 'description' && ts.isStringLiteralLike(n.initializer)) {
      const field = n.parent.parent; const props = field.parent?.parent;
      if (ts.isPropertyAssignment(field) && props && ts.isPropertyAssignment(props) && c.key(props) === 'properties') judge(n.initializer, n.initializer.text, c.key(field));
    }
    return true;
  });
  for (const m of c.text.matchAll(/@param\s+(?:\{[^}]*\}\s*)?(\w+)\s+-?\s*([^\r\n*@]+?)\s*(?=\*\/|\r?\n)/g)) {
    if (letters(m[2]) === letters(m[1])) out.push({ line: c.text.slice(0, m.index).split('\n').length, message: `@param ${m[1]} chỉ nhắc lại tên tham số` });
  }
  return out;
}

// ── LINT-006 — bản chép của lõi không lệch lặng lẽ ───────────────────────────────────────────
// [2026-12-15 03:38 PM Võ Hoàng] LINT-19 — open-ketoan S047-44 (open-silk PHASE-008 SUC-08a): tệp app mà lõi đã chép có dấu băm bản đã duyệt trong `copies` của chính sách; khác dấu ⇒ cảnh báo, chỉ tới mảnh lõi (đóng góp)
/** Dấu băm của một bản chép: bỏ khác biệt xuống dòng CRLF / LF để đổi máy không thành "lệch". */
export const copyDigest = (text) => `sha256:${createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex')}`;

function copyDrift(c, ctx) {
  const hit = (ctx.copies ?? []).find((x) => x.path === c.path);
  if (!hit) return [];
  const now = copyDigest(c.text);
  if (now === hit.digest) return [];
  return [{ line: 1, message: `bản chép của ${hit.core} đã khác bản đã duyệt (${hit.digest.slice(7, 19)} → ${now.slice(7, 19)}): sửa ở lõi rồi dùng lại; lệch có lý do thì ghi digest mới vào copies kèm PR có người duyệt` }];
}

export const CHECKS = { 'LINT-001': selfProving, 'LINT-002': duplicatePayload, 'LINT-003': volatilePrefix, 'LINT-004': unscopedMutation, 'LINT-005': redundantCopy, 'LINT-006': copyDrift };
/** Phần riêng của từng luật trong khoá đệm: sửa cách dò của một luật chỉ làm mất đệm của luật đó. */
export const PARTS = {
  'LINT-001': [selfProving, comparison, mockValues, METAMORPHIC], 'LINT-002': [duplicatePayload, LARGE, HISTORY, SAVE_FN], 'LINT-003': [volatilePrefix, VOLATILE, PROMPT_NAME, NOT_PREFIX],
  'LINT-004': [unscopedMutation, tenancyCatalog, moduleSchema, RAW_WRITE, LIMITS], 'LINT-005': [redundantCopy, letters, ONE_NAME], 'LINT-006': [copyDrift, copyDigest],
};
