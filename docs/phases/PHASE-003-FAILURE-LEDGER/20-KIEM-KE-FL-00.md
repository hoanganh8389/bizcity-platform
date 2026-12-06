# FL-00 — Kiểm kê Failure Ledger trên `main` (chỉ đọc)

**Ngày:** 2026-12-06 · **Phạm vi:** FL-00 của `FAILURE-LEDGER-IMPLEMENTATION-REQUIREMENTS.md` v0.1 · **Loại:** audit tĩnh + chạy công cụ sẵn có tại chỗ (LOCAL), không sửa mã, không mở claim / PR.
**Người đọc:** chủ dự án / Architecture Lead, để quyết adoption Canon và claim FL-01/02.

## 0. Kết luận ngắn

- Mọi SHA tham chiếu vẫn là tổ tiên của `main`; **không tệp nguồn FL nào đổi** kể từ SHA tham chiếu ⇒ gap map §2.1 vẫn đúng, có thêm bằng chứng cụ thể (§3).
- **CI: UNKNOWN trên cả ba repo.** Mọi lượt Actions trên `main` báo `failure` nhưng job chạy ~2 giây, 1 annotation ⇒ dấu hiệu khoá billing (job không khởi động), không phải test đỏ. Không được gắn nhãn verified dựa vào CI cho tới khi mở khoá.
- `kiem-loi-da-gap --check` trên open-silk `main` **KHÔNG ĐẠT** (L-178 "đã sửa" mà P1, chưa có test) — nợ mới, cần lane chủ của L-178 xử lý, ngoài phạm vi FL.
- Bốn khuyết của heuristic VERIFIED đã có ca thật (L-107, 6 basename trùng, L-160 gán nhầm test, `--json` lẫn dòng lỗi) ⇒ FL-02 có đủ ca âm để viết test.
- Ba ca MVP: L-160 dùng được (trạng thái *mở*, cơ chế sập đã xác định, nguyên nhân gốc *chưa biết*); ca 3 (retry) có thể dựa test sẵn có, không cần fixture mới; ca 2 (W-*) cần chủ chọn.
- **Cần chủ quyết trước khi code:** adopt Canon FL-001 (đang `proposed`), nơi đặt claim của bizcity-platform (repo không có CLAIMS/LANES), lane nhận FL-01/02 ở open-silk.

## 1. SHA và CI

| Repo | SHA tham chiếu | `origin/main` hôm nay | Commit mới | Tệp nguồn FL đổi? | CI `main` |
|---|---|---|---|---|---|
| bizcity-platform | `4efc609a` | `4efc609a` | 0 | không | UNKNOWN (job ~2 s, khoá billing) |
| open-silk | `20c4b9ec` | `3cf5e58e` | 2 | không (`LOI-DA-GAP.md`, `kiem-loi-da-gap.mjs`, `docs/trust/`, ADR-0012, PHASE-005 giữ nguyên) | UNKNOWN (như trên) |
| open-ketoan | `d0cbab5c` | `0f97def5` | 1 | không (`RULE-REVIEW.md`, `ra-soat-dong-gop.mjs`, `checks/ui/`) | UNKNOWN (selfcheck + giám sát ~2 s, diagnostics skipped) |

Lưu ý CLAIMS open-silk: 6 dòng *mở PR* ngày 2026-12-06 cùng sửa `docs/LOI-DA-GAP.md` (L-171…L-178). FL-01/02 đụng sổ này ⇒ phải xếp sau hoặc phối hợp, không làm song song.

## 2. Chạy công cụ sẵn có (LOCAL, open-silk `3cf5e58e`, Node v24.15.0, Windows)

```
node tools/kiem-loi-da-gap.mjs --check
→ 155 dòng · lỗi khuôn 0 · đã sửa chưa test 13 (sổ nợ 12, mới 1: L-178) — KHÔNG ĐẠT
node tools/kiem-loi-da-gap.mjs --bao-cao  → Mức trưởng thành M3
  ✓ M1 155/155 · ✓ M2 153/155 · ✓ M3 88/101 "đã sửa" có test
  ✗ M4 loại chưa có máy kiểm: HD CU DL TG QT
  ✗ M5 7 lần lặp mà lần sau < P2: L-63→L-93 L-60→L-95 L-65→L-126 L-113→L-145 L-113→L-134 L-95→L-134 L-63→L-113
node tools/kiem-loi-da-gap.mjs --json
→ 155 bản ghi: VERIFIED 90 · REVIEWED 45 · TRIAGED 18 · CANDIDATE 2; id có tiền tố phạm vi (core./process./app-migration.…), 0 trùng
```

Đây là số *đã khai* trong sổ, đo bằng heuristic — không phải số đã kiểm chứng (xem §3).

## 3. Gap map đối chiếu mã (cập nhật §2.1)

| ID | Trạng thái hôm nay | Bằng chứng (đọc mã / chạy) |
|---|---|---|
| FL-G01 | **Còn.** Canon `status: proposed-for-repository-adoption`; §17.4 "chưa làm cho tới khi chủ chốt" | `docs/canon/FAILURE-LEDGER-CANON.md` frontmatter, §17.4 |
| FL-G02 | **Còn, có ca thật.** `lifecycleOf()` = `đã sửa`/`luật` + P≥2 ⇒ VERIFIED; P lấy từ regex `EV2` (`*.test.mjs`…) / `EV3` (`kiem-*… --check`). Không xét test có chạy hay không | `tools/kiem-loi-da-gap.mjs:33-43, 145-149`. **L-107** VERIFIED nhưng tệp duy nhất nêu (`doi-nguon.test.mjs`) không còn ở đâu trong repo. 2 bản ghi VERIFIED chỉ có máy kiểm, không có test |
| FL-G03 | **Còn, có ca thật.** `--app` lọc `r.text.includes(app)`; tồn tại test = basename trong `Set` toàn repo | `kiem-loi-da-gap.mjs:192, 221-224`. 6 basename trùng: `golden-path`, `golden`, `modules`, `setup-receipt`, `sync-mailbox`, `sync-peers` `.test.mjs`. **L-160** (mở) bị `knowledge()` gán `tests: [search.test.mjs]` — đó là tệp *bị sập*, không phải test phòng |
| FL-G04 | **Còn.** M2 = không chứa "chưa rõ/chưa chứng minh"; lặp = regex `lặp/như/giống L-xx` | `kiem-loi-da-gap.mjs:36, 97-101, 106`. L-160 ghi "Chưa biết: chỗ sập" nhưng không khớp chuỗi ⇒ M2 đếm là "đã chứng minh" |
| FL-G05 | **Còn.** Nợ chỉ = "đã sửa" P<2 | `check()` dòng 90; `kiem-loi-da-gap.no.json` |
| FL-G06 | **Còn.** W-1…W-13 ở RULE-REVIEW §6 là *cảnh báo mẫu hình*, nhiều dòng là lỗi quy trình (W-9 đẩy thẳng main, W-11 dist cũ, W-13 trùng số) — không phải sự cố | `open-ketoan docs/rules/RULE-REVIEW.md:122-134` |
| FL-G07 | **Chưa đo** (không chạy UAR trong FL-00) | — |
| FL-G08 | **Chưa đo** | — |
| FL-G09 | **Còn.** frontmatter `scoreboard: ./failure-ledger-scoreboard.yaml` không có tệp; FW01–04 có trong `opensilk-agent-adoption.json:666-740`, đều `unknown`; K22 → FW01 ở `LEAN-DUAL-TRUST-SCOREBOARD-MAP.md:37` | sửa = đổi một dòng frontmatter trỏ registry đã có |
| FL-G10 | **Chưa đo** | — |
| **Mới FL-G11** | `--json` in dòng lỗi `LDG-2…` ra **stdout** trước mảng JSON khi `--check` có lỗi ⇒ đầu ra không phải JSON hợp lệ cho máy đọc | chạy tay: `JSON.parse` lỗi "Unexpected token 'L'". Adapter FL-01 phải tách stderr / sửa công cụ |
| **Mới FL-G12** | open-ketoan có nguồn *observation* chưa có trong Canon §17.1: PHASE-038 nhật ký lỗi cố định (R-LOG, `nhat-ky-loi.check.mjs`, test `nhat-ky-loi*.test.ts`) | bổ sung vào §17.1 khi adopt; chỉ là occurrence, không phải bài học |
| **Mới FL-G13** | bizcity-platform không có CLAIMS / LANES (chỉ `AGENTS.md`) — đặt claim FL-00/01 ở đâu chưa rõ | `git ls-tree origin/main` |

## 4. Ba ca MVP — đối chiếu nguồn thật

1. **open-silk:L-160** (`process.L-160`, `QT · P0`, *mở — lane I*). Khác giả định của tài liệu yêu cầu: **cơ chế** đã xác định (node.exe sập native `0xC0000409`, chỉ Windows, Linux 0/3 lượt sập), **nguyên nhân gốc** chưa (chỗ sập trong Node/libuv). Map: `resolution_state=open`, `learning_state=investigating`, `root_cause.status=hypothesis` (phạm vi Windows) — không `confirmed`. Ca âm sẵn có cho FL-AT02/03: bị gán nhầm `search.test.mjs`.
2. **Ca nghiệp vụ open-ketoan:** chưa chọn — cần chủ. Ứng viên có guard máy: W-6 (`TAX_INPUT_NO_INVOICE` / DG-TAX-1, đối chiếu `doi-chieu-ke-toan.sql`), W-1 (luật dò chặn "làm sạch" sổ). Phải chứng minh có *sự cố* đứng sau, không chỉ cảnh báo; nếu không, dùng fixture synthetic có nhãn.
3. **Retry sau commit mất ACK:** không cần viết fixture mới trước — đã có hợp đồng `BIZCITY-ACTION-v1.md` bước 5 (idempotency) và test `apps/api/test/giam-sat.test.ts:63` (cùng khoá cùng nội dung → replayed; khác nội dung → conflict), `nt-bh-077-ban-mat-mang.test.ts` (gửi lại cùng id → đơn cũ; khác nội dung → `POS_ORDER_ID_REUSED`). Còn thiếu: oracle *đồng thời* (hai lượt retry song song) + đối chiếu số dư sau đó. Ứng viên reuse độc lập: app thứ hai (open-cake / open-kiot) chạy cùng kịch bản.

## 5. Kế hoạch tận dụng (không dựng mới)

| Việc | Dùng lại | Chỉ thêm |
|---|---|---|
| FL-01 chỉ mục | `knowledge()` / `--json` sẵn có | tiền tố repo `open-silk:` + alias `core.L-119`; tách stderr (G11); trường `legacy_lifecycle` giữ giá trị cũ |
| FL-02 verified | `appCoverage()` + `evidence` của conformance | `learning_state=verified` chỉ khi có receipt chạy (đường dẫn đầy đủ + run id + commit); VERIFIED cũ ⇒ `candidate` nếu thiếu receipt |
| Thẻ điểm | FW01–04 trong `opensilk-agent-adoption.json` | sửa frontmatter Canon (G09); D0 = `not_measured` |
| Ca 3 | `giam-sat.test.ts`, NT-BH-077 | một test đồng thời + truy vấn đối chiếu |

Không cần package, bảng, service, migration mới cho FL-01/02.

## 6. Việc cần chủ quyết (chặn bước sau)

1. Adopt Canon FL-001 0.1.0 (hay giữ `proposed`, chỉ cho làm FL-01/02 như thử nghiệm).
2. Claim FL ở bizcity-platform đặt ở đâu (G13); lane nào ở open-silk nhận FL-01/02 (sổ đang có 6 PR mở cùng tệp).
3. Chọn ca nghiệp vụ open-ketoan cho MVP 2.
4. Mở khoá Actions, hoặc chấp nhận bằng chứng LOCAL có nhãn cho FL-02 tới khi mở.

## 7. Giới hạn

Không chạy test nghiệp vụ, không chạy UAR, không đọc toàn bộ RULE-REVIEW hay sổ lỗi; số trong §2 là chạy LOCAL trên Windows, một lần. Không có commit, claim hay PR nào được tạo.
