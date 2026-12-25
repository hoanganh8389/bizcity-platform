#!/usr/bin/env node
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-12 11:49 PM Johnny Chu - Chu Hoàng Anh] LCL — giữ N bản phát hành mới nhất trong library/ (chủ duyệt 2026-12-12: bỏ bớt dữ liệu bản cũ). Bộ đồng bộ của plugin chỉ nhận tối đa 32 MB.
//   Bỏ: chênh lệch đã gộp chưa phát hành so với bản cũ, bản kê, góc nhìn agent, biên nhận thay đổi, ma trận và bằng chứng của bản cũ. Còn trong lịch sử git, dựng lại được từ thẻ.
//   node tools/library-prune.mjs [--keep 2] [--write]   # rồi: symbol-inventory index · library-agent build --write · library-impact build --write · publish-library --write
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/json-schema.mjs';

const argv = process.argv.slice(2); const i = argv.indexOf('--keep'); const keep = i < 0 ? 2 : Number(argv[i + 1]); const write = argv.includes('--write');
if (!Number.isInteger(keep) || keep < 2) { console.error('--keep phải là số nguyên ≥ 2 (cần một bản trước để so)'); process.exit(2); }
const LIB = join(ROOT, 'library'); const index = JSON.parse(readFileSync(join(LIB, 'index.json'), 'utf8')); let n = 0;
// [2026-12-25 08:38 PM Johnny Chu - Chu Hoàng Anh] LCL-32MB — giữ thêm bản mà bộ đánh giá tra cứu ghim (library/_agent/eval/cases.json): bỏ bản đó thì library-agent build gãy. Thế hệ 42 nạp bù 13 bản không prune ⇒ 93 MB, bizcity.vn kẹt ở thế hệ 41 từ 2026-12-22.
const EVAL = join(LIB, '_agent/eval/cases.json');
const pinned = existsSync(EVAL) ? JSON.parse(readFileSync(EVAL, 'utf8')) : null;
const keepOf = (lib, releases) => new Set([...releases.slice(-keep).map((x) => x.release), ...(pinned?.library === lib && pinned.release ? [pinned.release] : [])]);
for (const [lib, r] of Object.entries(index.repos)) {
  const keepSet = keepOf(lib, r.releases);
  const old = r.releases.filter((x) => !keepSet.has(x.release));
  for (const x of old) {
    const files = [x.file, `_agent/${lib}/${x.release}.json`, `_impact/${lib}/${x.release}.json`, `_impact/evidence/${lib}/${x.release}.json`, x.changes?.file];
    // biên nhận thay đổi TỪ một bản bị bỏ cũng bỏ (nằm ở mục của bản sau)
    files.push(r.releases[r.releases.indexOf(x) + 1]?.changes?.file);
    for (const f of new Set(files.filter(Boolean))) { const at = join(LIB, f); if (existsSync(at)) { n++; console.log(`bỏ library/${f}`); if (write) rmSync(at); } }
  }
}
// chênh lệch "đã gộp, chưa phát hành" so với một bản đã bỏ thì không còn so được
for (const lib of Object.keys(index.repos)) {
  const dir = join(LIB, lib, 'merged'); if (!existsSync(dir)) continue;
  const kept = keepOf(lib, index.repos[lib].releases);
  for (const f of readdirSync(dir)) { const c = JSON.parse(readFileSync(join(dir, f), 'utf8')); if (!kept.has(c.from?.release)) { n++; console.log(`bỏ library/${lib}/merged/${f}`); if (write) rmSync(join(dir, f)); } }
}
console.log(`${n} tệp${write ? ' đã bỏ' : ' sẽ bỏ (chạy thử — thêm --write)'}`);
