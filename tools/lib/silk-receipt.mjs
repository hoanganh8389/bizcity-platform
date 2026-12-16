// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-16 12:32 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C14 — biên nhận dùng lại tính từ thư viện ĐÃ KÝ, không lập sổ:
//   sợi của repo B được phát kèm "Bất biến kế thừa" lấy từ sợi của repo A ⇒ một biên nhận B dùng A.
//   Chỉ đọc tệp _neuralese-*.json qua được checkLibrary; quy tắc kế thừa phải là bất biến của sợi A trong cùng thư viện.
//   Đây là cận dưới: dùng lại bằng derived_from / requires mà không nạp bất biến thì chỉ là tự khai (kpi.declared_reuse).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkLibrary } from './silk-neuralese.mjs';

export const RECEIPT_SCHEMA = 'bizcity_silk_reuse_receipt@1';
const HEADS = ['## Bất biến kế thừa (tự nạp từ sợi được dẫn)', '## Inherited invariants (loaded from referenced silks)'];
const LINE = /^- ([\w.-]+\/[\w.-]+):([a-z0-9][a-z0-9.-]*) ([A-Z]{1,3}\d{1,3}): /;

/** Các mục của mọi tệp _neuralese-*.json hợp lệ; tệp sai khuôn bị bỏ và ghi vào `skipped`. */
function published(root) {
  const dir = join(root, 'library', '_silk');
  const items = [], skipped = [];
  if (!existsSync(dir)) return { items, skipped };
  for (const f of readdirSync(dir).filter((x) => /^_neuralese-[\w.-]+\.json$/.test(x)).sort()) {
    let d; try { d = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { skipped.push(f); continue; }
    if (checkLibrary(d).length) { skipped.push(f); continue; }
    for (const it of d.items) items.push({ ...it, repo: d.repo });
  }
  return { items, skipped };
}

/** Phần "Bất biến kế thừa" của essence: [{ uses: 'owner/repo:id', rule }] (dòng cùng repo bị bỏ: không phải dùng lại xuyên repo). */
export function inheritedLines(essence, ownRepo) {
  const text = String(essence ?? '');
  const at = HEADS.map((h) => text.indexOf(h)).find((i) => i >= 0);
  if (at === undefined) return [];
  const body = text.slice(at).split('\n').slice(1);
  const out = [];
  for (const l of body) {
    if (l.startsWith('## ')) break;
    const m = LINE.exec(l);
    if (m && m[1].toLowerCase() !== String(ownRepo).toLowerCase()) out.push({ uses: `${m[1]}:${m[2]}`, rule: m[3] });
  }
  return out;
}

export function reuseReceipts(root) {
  const { items, skipped } = published(root);
  const byRef = new Map(items.map((it) => [it.ref.toLowerCase(), it]));
  const receipts = [], rejected = [];
  for (const it of items) {
    if (it.scope !== 'content') continue;
    const groups = new Map();
    for (const { uses, rule } of inheritedLines(it.essence, it.repo)) groups.set(uses, [...(groups.get(uses) ?? []), rule]);
    for (const [uses, rules] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
      const target = byRef.get(uses.toLowerCase());
      const rs = [...new Set(rules)].sort();
      if (!target) { rejected.push({ by: it.ref, uses, reason: 'sợi được dùng không có trong thư viện' }); continue; }
      const inv = target.scope === 'content' ? target.constraints.invariants : null;
      if (inv && rs.some((r) => !inv.includes(r))) { rejected.push({ by: it.ref, uses, reason: `quy tắc không phải bất biến của sợi được dùng: ${rs.filter((r) => !inv.includes(r)).join(', ')}` }); continue; }
      const core = { by: it.ref, by_url: it.url, uses: target.ref, uses_url: target.url, rules: rs };
      receipts.push({
        schema_version: RECEIPT_SCHEMA,
        receipt_id: 'sha256:' + createHash('sha256').update(JSON.stringify(core)).digest('hex'),
        ...core,
        evidence: inv ? 'inherited-invariants' : 'inherited-invariants-target-card-only',
      });
    }
  }
  return { receipts, rejected, skipped };
}

export function receiptSelfTest(want) {
  const root = mkdtempSync(join(tmpdir(), 'silk-rcpt-'));
  const src = new URL('../../library/_silk/', import.meta.url);
  const read = (n) => JSON.parse(readFileSync(new URL(`_neuralese-${n}.json`, src), 'utf8'));
  const put = (n, d) => writeFileSync(join(root, 'library/_silk', `_neuralese-${n}.json`), typeof d === 'string' ? d : JSON.stringify(d));
  try {
    mkdirSync(join(root, 'library/_silk'), { recursive: true });
    const kt = read('open-ketoan'), kiot = read('open-kiot');
    put('open-ketoan', kt); put('open-kiot', kiot);
    const a = reuseReceipts(root);
    const r = a.receipts.find((x) => x.by === 'hoanganh8389/open-kiot:retail.line-money');
    want('ON-C14 open-kiot nạp bất biến của open-ketoan ⇒ biên nhận ghim commit hai bên', !!r && r.uses === 'hoanganh8389/open-ketoan:sales.pos-line-money' && r.rules.join() === 'R01,R02,R03,R04' && r.evidence === 'inherited-invariants' && /\/blob\/[0-9a-f]{40}\//.test(r.by_url) && /\/blob\/[0-9a-f]{40}\//.test(r.uses_url) && a.rejected.length === 0);
    want('ON-C14 tính lại ra cùng mã biên nhận (băm nội dung, không sổ)', reuseReceipts(root).receipts.find((x) => x.by === r?.by)?.receipt_id === r?.receipt_id && /^sha256:[0-9a-f]{64}$/.test(r?.receipt_id ?? ''));
    const k2 = structuredClone(kiot); const it = k2.items.find((x) => x.id === 'retail.line-money');
    it.essence = it.essence.replace('open-ketoan:sales.pos-line-money R04:', 'open-ketoan:sales.pos-line-money R09:'); put('open-kiot', k2);
    const b = reuseReceipts(root);
    want('ON-C14 quy tắc không phải bất biến của sợi được dùng ⇒ không cấp biên nhận', !b.receipts.some((x) => x.by === it.ref) && /R09/.test(b.rejected[0]?.reason ?? ''));
    put('open-kiot', kiot); put('open-ketoan', { ...kt, items: kt.items.filter((x) => x.id !== 'sales.pos-line-money') });
    const c = reuseReceipts(root);
    want('ON-C14 sợi được dùng không có trong thư viện ⇒ không cấp biên nhận', !c.receipts.some((x) => x.by === it.ref) && c.rejected.some((x) => x.by === it.ref));
    put('open-ketoan', '{"schema_version":"x"}');
    want('ON-C14 tệp sai khuôn bị bỏ, ghi tên', reuseReceipts(root).skipped.join() === '_neuralese-open-ketoan.json');
    want('ON-C14 dòng kế thừa cùng repo không tính, dừng ở mục kế', inheritedLines('## Bất biến kế thừa (tự nạp từ sợi được dẫn)\n- o/b:b.two R01: x\n- o/a:a.one R02: y\n## Khác\n- o/a:a.one R03: z', 'o/b').map((x) => x.rule).join() === 'R02');
  } finally { rmSync(root, { recursive: true, force: true }); }
}
