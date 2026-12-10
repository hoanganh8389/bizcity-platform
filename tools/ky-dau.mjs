#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-10 05:42 PM Johnny Chu - Chu Hoàng Anh] STD-1 — bản chung công cụ in dấu thay đổi (APP-SKELETON "Dấu thay đổi"): gộp open-ketoan scripts/ky-dau.mjs
//   và bản open-kiot đã chép (open-ketoan PHASE-046 S046-9h-2, Q046-18 = a). Người mặc định do vỏ gọi của repo truyền vào — không có tên người ở đây.
/**
 * In một dòng dấu `[YYYY-MM-DD HH:MM AM/PM <người chỉ đạo>] <MÃ> — <đổi gì>` đúng giờ địa phương, đúng cú pháp chú thích của tệp.
 *
 *   node tools/ky-dau.mjs <MÃ> "<mô tả>" --author "<người chỉ đạo>" [--file <tệp>] [--tz Asia/Ho_Chi_Minh] [--now <ISO>]
 *   node tools/ky-dau.mjs --self-test
 *
 * Người: --author, hoặc BIZCITY_STAMP_AUTHOR (thắng --author — người chỉ đạo khác ghi đè mặc định của repo). Thiếu ⇒ lỗi.
 * Không bao giờ là tên agent / model. Múi giờ: --tz, BIZCITY_STAMP_TZ, mặc định Asia/Ho_Chi_Minh.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const AGENT_RE = /\b(claude|copilot|codex|cursor|gpt|chatgpt|gemini|openai|anthropic|assistant|agent|bot)\b/i;

/** Cú pháp chú thích theo tên tệp. */
export function commentOf(file = '') {
  if (/\.sql$/i.test(file)) return (b) => `-- ${b}`;
  if (/\.(md|html?|xml|svg|vue)$/i.test(file)) return (b) => `<!-- ${b} -->`;
  if (/\.css$/i.test(file)) return (b) => `/* ${b} */`;
  if (/\.(sh|bash|ya?ml|conf|toml|py|rb|ps1|env|ini)$|Dockerfile|(^|[\\/])(CODEOWNERS|Makefile)$|\.gitignore$/i.test(file)) return (b) => `# ${b}`;
  return (b) => `// ${b}`;
}

/** Dựng dòng dấu. Ném Error có câu tiếng Việt khi thiếu / sai đầu vào. */
export function stamp({ code, desc, file = '', author, tz = 'Asia/Ho_Chi_Minh', now = new Date() }) {
  if (!code || !String(desc ?? '').trim()) throw new Error('Cần <MÃ> và "<mô tả>".');
  const who = String(author ?? '').trim();
  if (!who) throw new Error('Cần người chỉ đạo: --author "<tên>" (vỏ gọi của repo truyền mặc định) hoặc BIZCITY_STAMP_AUTHOR.');
  if (AGENT_RE.test(who)) throw new Error('Người trong dấu là người chỉ đạo thay đổi, không phải agent / model.');
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: true,
  }).formatToParts(now).map((x) => [x.type, x.value]));
  return commentOf(file)(`[${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute} ${p.dayPeriod.toUpperCase()} ${who}] ${code} — ${String(desc).trim()}`);
}

/** Tách đối số dòng lệnh: cờ có giá trị (--file, --author, --tz, --now), còn lại là MÃ và mô tả. */
export function parseArgs(argv) {
  const opt = {};
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const m = /^--(file|author|tz|now)$/.exec(argv[i]);
    if (m) { opt[m[1]] = argv[i + 1] ?? ''; i++; } else rest.push(argv[i]);
  }
  const [code, ...desc] = rest;
  return { code, desc: desc.join(' '), ...opt };
}

function selfTest() {
  const now = new Date('2026-12-10T15:40:00Z'); // 10:40 PM giờ Việt Nam
  const base = { code: 'X-1', desc: 'đổi gì đó', author: 'Người Duyệt', now };
  const cases = [
    [{ ...base }, '// [2026-12-10 10:40 PM Người Duyệt] X-1 — đổi gì đó'],
    [{ ...base, file: 'db/migrations/0001_a.sql' }, '-- [2026-12-10 10:40 PM Người Duyệt] X-1 — đổi gì đó'],
    [{ ...base, file: 'docs/a.md' }, '<!-- [2026-12-10 10:40 PM Người Duyệt] X-1 — đổi gì đó -->'],
    [{ ...base, file: 'a/b.css' }, '/* [2026-12-10 10:40 PM Người Duyệt] X-1 — đổi gì đó */'],
    [{ ...base, file: '.github/workflows/ci.yml' }, '# [2026-12-10 10:40 PM Người Duyệt] X-1 — đổi gì đó'],
    [{ ...base, file: 'docker/api.Dockerfile' }, '# [2026-12-10 10:40 PM Người Duyệt] X-1 — đổi gì đó'],
    [{ ...base, file: '.github/CODEOWNERS' }, '# [2026-12-10 10:40 PM Người Duyệt] X-1 — đổi gì đó'],
    [{ ...base, now: new Date('2026-12-10T05:05:00Z') }, '// [2026-12-10 12:05 PM Người Duyệt] X-1 — đổi gì đó'],
    [{ ...base, tz: 'UTC' }, '// [2026-12-10 03:40 PM Người Duyệt] X-1 — đổi gì đó'],
  ];
  const fails = [];
  for (const [input, want] of cases) { const got = stamp(input); if (got !== want) fails.push(`${input.file ?? input.tz ?? ''}: ${got} ≠ ${want}`); }
  for (const bad of [{ ...base, author: '' }, { ...base, author: 'Claude' }, { ...base, author: 'release bot' }, { ...base, desc: ' ' }, { ...base, code: '' }]) {
    try { stamp(bad); fails.push(`phải từ chối: ${JSON.stringify({ author: bad.author, code: bad.code, desc: bad.desc })}`); } catch { /* đúng */ }
  }
  const a = parseArgs(['P-1', 'mô', 'tả', '--file', 'x.sql', '--author', 'A B']);
  if (a.code !== 'P-1' || a.desc !== 'mô tả' || a.file !== 'x.sql' || a.author !== 'A B') fails.push(`parseArgs: ${JSON.stringify(a)}`);
  if (parseArgs(['P-1', 'x', '--file']).file !== '') fails.push('parseArgs: --file thiếu giá trị phải ra rỗng');
  if (fails.length) { for (const f of fails) console.log(`✘ ${f}`); process.exit(1); }
  console.log(`✔ ky-dau --self-test: ${cases.length} khuôn chú thích / giờ, 5 đầu vào bị từ chối, đọc đối số`);
  process.exit(0);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) selfTest();
  const a = parseArgs(argv);
  try {
    console.log(stamp({
      code: a.code, desc: a.desc, file: a.file ?? '',
      author: process.env.BIZCITY_STAMP_AUTHOR?.trim() || a.author,
      tz: a.tz || process.env.BIZCITY_STAMP_TZ || 'Asia/Ho_Chi_Minh',
      now: a.now ? new Date(a.now) : new Date(),
    }));
  } catch (e) {
    console.error(`${e.message}\nDùng: node tools/ky-dau.mjs <MÃ> "<mô tả>" --author "<người chỉ đạo>" [--file <tệp>]`);
    process.exit(2);
  }
}
