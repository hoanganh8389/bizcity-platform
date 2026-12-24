# One Learning Loop: hợp đồng nối các framework của vòng học (đề xuất)

<!-- [2026-12-24 08:41 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP — đề xuất hợp đồng `learning_loop@1`: chỉ nối ID và bằng chứng, không chép dữ liệu, không khai tay thêm -->
<!-- [2026-12-24 08:49 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP FL-07 — chủ duyệt bốn quyết định (mục 11), tài liệu dời từ open-ba về bizcity-platform PHASE-003 -->

**Trạng thái: chủ duyệt hướng 2026-12-24** (mục 11). Bộ ghép `node tools/silk.mjs loop` đã có (`tools/lib/silk-loop.mjs`, tự kiểm `silk.mjs loop --self-test`); kết quả đo thật ở mục 13. Gói FL-07 của [PHASE-003](README.md). Định nghĩa LL1–LL7 đã ghi vào chuẩn [Silk Thread §1c](../../standard/BIZCITY-SILK-THREAD-v1.md).

Đo ngày 2026-12-24 ở các commit main: open-silk `d6a2fa82`, open-ba `1370e7b6`, bizcity-platform `45b4fde3`.
Tài liệu đi tiếp [open-ba `docs/DANH-GIA-TRUONG-THANH-VONG-HOC.md`](https://github.com/hoanganh8389/open-ba/blob/main/docs/DANH-GIA-TRUONG-THANH-VONG-HOC.md) và trả lời điểm nghẽn N5 (hai thước đo vênh nhau) cùng N6 (tái dùng không để lại biên nhận).

## 1. Một câu

Không xây framework mới. Định nghĩa **một bản ghi tính ra** (`learning_loop@1`) cho mỗi bài học: mỗi trường là **con trỏ** tới chỗ framework chủ đã giữ dữ liệu (Failure Ledger, Silk, Evidence Ledger, Open BA, intake), kèm trạng thái `PASS · FAIL · UNKNOWN · STALE` do công cụ tính. Contributor **không khai thêm** gì; thứ không có nguồn thì là `UNKNOWN`.

## 2. Vì sao cần

Hôm nay vòng học **Failure Ledger → Property Test → Silk → Open BA → Agent Adoption → Failure Ledger** đã có đủ dụng cụ, nhưng mỗi khúc giữ định danh và cách đếm riêng:

| Câu hỏi | Open BA trả lời | Chuẩn Silk (M4/M5) trả lời | Failure Ledger trả lời |
|---|---|---|---|
| L-233 đã "nối Silk" chưa? | có (`silks: [trust.idempotency]`) | chưa có dòng `Lỗi đã biết` / chưa bind | cột "Nối Silk" không tính (chỉ đếm chiều sợi) |
| Vòng của L-233 đã khép chưa? | **khép** (sửa + test + đỏ/xanh) | **mở** (`LEARNING_LOOP_OPEN`) | `learningState: candidate` |
| Đã ai dùng lại bài học này chưa? | không đo (BA-REUSE UNKNOWN) | `NO_VERIFIED_REUSE` | không đo |

Ba câu trả lời không sai, chỉ **đếm các đoạn khác nhau của cùng một vòng** mà không nói ra. Người đọc scoreboard thấy "7 vòng khép kín" và "0 vòng M5" mà không biết tin bảng nào. Hợp đồng này đặt **một tên cho từng đoạn** để mỗi bảng ghi rõ mình đếm tới đoạn nào.

## 3. Nguyên tắc

1. **Chỉ con trỏ.** Bản ghi giữ ID, commit, đường dẫn, mã lượt chạy, băm. Không chép thân bài học, thân Silk, kết quả test.
2. **Tính ra, không khai.** Mọi trạng thái suy từ Git và sổ bằng chứng ở commit đo, như `silk.mjs maturity`. Văn xuôi trong PR, dòng `Silk: REUSE` trong commit không đủ làm bằng chứng.
3. **Một nguồn cho mỗi sự thật.** Trường nào cũng ghi rõ framework chủ; hợp đồng không bao giờ là chỗ ghi.
4. **Khai một lần.** Thứ người làm buộc phải nhập (mã việc, quyết định REUSE / EVOLVE / CREATE / NO-OP, lượt rà) đã có chỗ ghi; hợp đồng không thêm ô nhập mới.
5. **UNKNOWN / STALE không bao giờ là PASS.** Nguồn vắng ⇒ UNKNOWN; tệp test đổi sau lần đo ⇒ STALE.
6. **Cộng dồn.** Đoạn sau chỉ tính khi đoạn trước PASS, giống thang M1–M5.

## 4. Mười trường, mỗi trường một chủ

Khung theo đề xuất "Learning Loop Record". Cột "Hôm nay" là bản đồ nguồn **đã có trên main**.

| # | Trường | Nội dung con trỏ | Framework chủ · nơi dữ liệu nằm hôm nay | Đã có? |
|---|---|---|---|---|
| F1 | Failure ID | `open-silk:L-233` (+ bí danh `L-233`) | open-silk `docs/LOI-DA-GAP.md`, đọc qua `kiem-loi-da-gap.mjs --json` (`failureId`, `legacyId`) | **Có** |
| F2 | Root Cause | trạng thái `unknown · hypothesis · confirmed` + mục xác nhận | cột Nguyên nhân của sổ; `confirmed` chỉ khi có mục ở `docs/trust/xac-nhan-nguyen-nhan.json` (`rootCauseStatus`) | **Có** (L-233: `hypothesis`) |
| F3 | Trust Property | mã tính chất bất biến | `docs/trust/stability-properties.json` (vd `TS-03`), nối qua `property_refs` của Trust Silk trong `docs/silk/index.json` | **Có** |
| F4 | Property Test | đường test + băm + đối chứng đỏ/xanh | `testRefs` của sổ (cột Cách phòng); đối chứng ở `docs/trust/fl-doi-chung.json` (`test`, `testSha`, `mutation`, `red`, `green`) ⇒ `controlProof: red-green · stale · none` | **Có** |
| F5 | Evidence | mã lượt chạy + commit + kết quả | `docs/trust/trust-evidence.json` (biên nhận Trust) và sổ `.bizcity/runs/<run_id>/manifest.json` (`bizcity_verification_run@1`) ⇒ `learningState: verified` | **Một phần**: sổ `.bizcity/` bị git-ignore, biên nhận Trust cũ đi khi test đổi (N1) |
| F6 | Silk | `owner/repo:id@version` + commit ghim | `docs/silk/*.silk.md` + `docs/silk/index.json`; chiều sổ ⇒ sợi là `silks` của sổ; chiều sợi ⇒ bài học là mục `Lỗi đã biết` (Silk Thread §1b) | **Một phần**: chiều sổ có, chiều sợi chưa dòng nào; `silk-review` (M1) chưa có |
| F7 | Open BA | mục catalog + vị trí trong chỉ mục | open-ba `catalog/upstream-snapshot.json › experience.items[]` (đã là con trỏ, `failure_ref`) + `catalog/silk-map.tsv` (Silk → chủ đề) | **Có** (con trỏ); câu tra dẫn tới bài học chưa ghi |
| F8 | Agent Intake | mã việc + quyết định + Silk đã tra | `docs/silk/intake/<mã>.json` (`bizcity_native_intake_start@1`, `silk.mjs intake start`), phải là tổ tiên của commit mã đầu tiên | **Có công cụ, 0 lượt** từ Failure Ledger (4 biên nhận đều của pilot UIU-10) |
| F9 | Reuse Evidence | PR + lượt test PASS của việc dùng lại | `native-intake-report.json` (`bizcity_native_intake_report@1`) là artifact của lượt `kind: acceptance` trong sổ bằng chứng; M4 của `silk.mjs maturity` đọc nó | **Có công cụ, 0 lượt** (`NO_VERIFIED_REUSE` 58/58) |
| F10 | Adaptive Feedback | lượt chạy lại sau ≥ 3 ngày + tái phát + vòng NO-OP | M5 của `silk.mjs maturity` (`FOLLOW_UP_DAYS`, `NO_IMPROVEMENT`); tái phát: bài học "mở lại" trong sổ | **Một phần**: chạy lại được từ 2026-12-27; tái phát chưa có cách đếm |

**Kết luận đo:** không trường nào cần kho mới. F1–F4, F7 đã đủ; F5, F6 thiếu bằng chứng lên main; F8–F10 có công cụ nhưng chưa có lượt thật. Thứ thật sự thiếu là **một chỗ ghép** mười con trỏ lại và **một định nghĩa chung cho các đoạn**.

## 5. Các đoạn của vòng: một tên, một nghĩa

Đề xuất thay "vòng khép kín" (đang mang hai nghĩa) bằng các đoạn đặt tên. Mỗi bảng nói rõ đếm tới đoạn nào.

| Đoạn | Điều kiện (cộng dồn) | Trường | Ánh xạ hôm nay |
|---|---|---|---|
| **LL1 Recorded** | bài học có trong sổ, có Root Cause khác `unknown` | F1, F2 | sổ lỗi |
| **LL2 Guarded** | đã sửa, có Property Test nêu ở Cách phòng, tính chất có mã | F3, F4 | Open BA `loop.tested` |
| **LL3 Proven** | đối chứng đỏ/xanh còn hiệu lực (`controlProof: red-green`) | F4 | Open BA `loop.proven` = "vòng khép kín" hôm nay |
| **LL4 Verified** | có biên nhận chạy PASS ở commit đo, test không đổi sau lượt | F5 | sổ `learningState: verified`; ~ cổng M2 cho quy tắc tương ứng |
| **LL5 Published** | Silk nối hai chiều (`silks` + `Lỗi đã biết` hoặc `property_refs`), sợi qua M1, có mặt trong chỉ mục Open BA | F6, F7 | M1 + Open BA `experience` |
| **LL6 Reused** | một việc sau tra Silk **trước** commit mã, quyết định REUSE / EVOLVE, có lượt test PASS | F8, F9 | cổng M4 |
| **LL7 Adaptive** | chạy lại ca sau ≥ 3 ngày vẫn PASS, có vòng NO-OP đối chứng, không tái phát | F10 | cổng M5 |

Hệ quả cho scoreboard Open BA: dòng "Vòng học khép kín 7" đổi thành **"Đã chứng minh đỏ/xanh (LL3): 7"**, và thêm LL4…LL7 để thấy ngay khoảng hở (hôm nay: LL3 = 7, LL4 = 0, LL5 = 0, LL6 = 0, LL7 = 0). Không con số nào bị mất; chỉ đổi tên cho đúng thứ nó đếm.

Quan hệ với M1–M5: M-level gắn với **một Silk**, LL gắn với **một bài học**. Một bài học đạt LL5 khi ít nhất một Silk của nó qua M1; LL6 / LL7 dùng đúng cổng M4 / M5 của Silk đó. Hai thang không quy đổi số, chỉ dùng chung bằng chứng.

## 6. Hình dạng bản ghi (minh hoạ, chưa phải schema)

Ví dụ L-233 với dữ liệu thật ngày 2026-12-24:

```json
{
  "schema": "learning_loop@1",
  "measured_at": { "open-silk": "d6a2fa82", "open-ketoan": "<commit main>", "open-ba": "1370e7b6" },
  "failure":   { "ref": "open-silk:L-233", "state": "PASS" },
  "root_cause":{ "status": "hypothesis", "confirmation": null, "state": "PASS" },
  "property":  { "refs": ["TS-03"], "source": "open-silk:docs/trust/stability-properties.json", "state": "PASS" },
  "test": {
    "refs": ["open-ketoan:apps/api/test/l233-tinh-chat-cung-ma-cung-phien-ban.test.ts"],
    "control": { "source": "open-silk:docs/trust/fl-doi-chung.json", "test_sha": "b63f815e…", "red_fail": 1, "green_pass": 1, "at": "2026-12-24T07:20:00Z", "provenance": "LOCAL" },
    "state": "PASS"
  },
  "evidence":  { "runs": [], "state": "UNKNOWN", "why": "sổ .bizcity/ không có trên main" },
  "silk":      { "refs": ["hoanganh8389/open-silk:trust.idempotency"], "back_link": false, "m1": "FAIL", "state": "FAIL", "why": "SCOPE_NOT_REVIEWED" },
  "open_ba":   { "pointer": "catalog/upstream-snapshot.json#experience/open-silk:L-233", "topic": null, "state": "PASS" },
  "intake":    { "tasks": [], "state": "UNKNOWN" },
  "reuse":     { "receipts": [], "state": "UNKNOWN" },
  "adaptive":  { "follow_up_runs": [], "recurrence": null, "state": "UNKNOWN", "earliest": "2026-12-27" },
  "stage": "LL3"
}
```

- Mỗi khối chỉ có con trỏ và trạng thái; `why` mang mã chặn của framework chủ (không đặt mã mới khi đã có, vd `SCOPE_NOT_REVIEWED`, `NO_VERIFIED_REUSE`).
- `stage` = đoạn cao nhất mà mọi đoạn dưới đều PASS.
- Bản ghi **không lưu trong Git**; nó là đầu ra của một lệnh đọc, như `maturity --json`. Lưu được dưới dạng ảnh chụp trong `catalog/upstream-snapshot.json` của Open BA (đã làm vậy với `experience.items`).

## 7. Ai tính, ở đâu

Ba lựa chọn; **chủ chọn (A)** 2026-12-24:

| | Nơi đặt bộ ghép | Ưu | Nhược |
|---|---|---|---|
| **A** | bizcity-platform `silk.mjs loop <failure_ref>` (cạnh `maturity`, `failures`) | dùng lại thẳng cổng M1–M5, một định nghĩa cho mọi repo; Open BA chỉ đọc, như đang đọc `maturity` | thêm việc cho lane giữ Platform |
| B | open-ba `tools/sync-sources.mjs` mở rộng `experienceFrom` | sẵn có, nhanh | Open BA là nơi tra cứu, không phải nơi định nghĩa; lặp lại logic M4/M5 ⇒ lại hai thước đo |
| C | open-silk `kiem-loi-da-gap.mjs` | gần sổ lỗi | sổ lỗi không biết Silk của repo khác, intake, M4/M5 |

Với (A): Open BA thay `loop: { mapped, tested, proven, verified, closed }` bằng `stage` + mười `state` lấy từ `silk.mjs loop --json`; cũ đọc được tới khi chuyển xong.

## 8. Contributor không khai lại

Mỗi thông tin người làm phải nhập, ghi một lần ở một chỗ, phần còn lại tính ra:

| Thông tin | Nhập ở đâu (đã có) | Hợp đồng lấy bằng |
|---|---|---|
| Lỗi, triệu chứng, nguyên nhân, cách phòng | một dòng `docs/LOI-DA-GAP.md` | `kiem-loi-da-gap --json` |
| Nối bài học ↔ Trust Silk | mã `trust.*` trong dòng sổ (chiều sổ) | `silks` |
| Nối bài học ↔ Business Silk | dòng `Lỗi đã biết` trong sợi (chiều sợi) | `silk.mjs failures` |
| Đối chứng đỏ/xanh | công cụ ghi `fl-doi-chung.json` sau khi chạy đột biến | `controlProof` |
| Lượt chạy | sổ bằng chứng (công cụ ghi) | `runs` |
| Quyết định trước khi code | `silk.mjs intake start` | biên nhận intake |
| Lượt rà phạm vi | `docs/silk/REVIEW.md` (người, không agent) | cổng M1 |

Hai chỗ đang buộc khai trùng, **chủ chốt bỏ** (Q-LL-3): (1) dòng `Silk: REUSE …` trong commit **và** biên nhận intake: giữ biên nhận, dòng commit chỉ còn là nhắc; (2) cột "Nối Silk" của Failure Ledger **và** mã `trust.*` trong dòng: cột tính ra từ `silks`. <!-- [2026-12-24 09:44 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP Q-LL-3 — sửa sai: cột đã tính bằng máy nhưng một chiều (open-silk #962) --> Sửa sai bản trước: cột này **không** gõ tay mà đã tính bằng máy, nhưng chỉ đếm chiều sợi (mục "Lỗi đã biết"), bỏ qua mã Trust Silk của dòng sổ, nên ra 0/199. open-silk #962 tính từ hai chiều: main 0/199 → 11/199, khớp Open BA.

## 9. Không làm

- Không thêm sổ, bảng, kho hay loại Silk mới. Failure Ledger vẫn không phải loại Silk thứ ba (Silk Thread §1b).
- Không chép thân bài học, thân Silk hay kết quả test vào bản ghi hay vào Open BA.
- Không để agent tự ghi `silk-review`, xác nhận nguyên nhân hay chọn cohort: đó là việc của người.
- Không đổi frontmatter Silk, index hay định dạng sổ lỗi để phục vụ hợp đồng.
- Không công bố con số LL6 / LL7 trước khi có biên nhận thật.

## 10. Lộ trình bốn bước

1. **Hợp đồng** ✔ 2026-12-24: chủ duyệt mục 5 và mục 7; định nghĩa LL1–LL7 ghi vào chuẩn Silk Thread §1c.
2. **Bộ ghép** ✔ 2026-12-24: `silk.mjs loop` in `learning_loop@1`; đo thật ở mục 13.
3. **Open BA đổi nhãn**: scoreboard thay "vòng khép kín" bằng cột theo đoạn; thêm BA-REUSE = số bài học đạt LL6.
4. **Đẩy một bài học lên LL7**: L-233 là ứng viên (đã LL3). Cần: bằng chứng lên main (N1), `silk-review` cho `trust.idempotency` (N2), một việc sau đi qua intake REUSE (N6), chạy lại từ 2026-12-27.

## 11. Quyết định của chủ (2026-12-24)

Chủ duyệt cả bốn phương án gợi ý ("đồng ý, để về bizcity platform"):

| # | Việc | Quyết định |
|---|---|---|
| Q-LL-1 | Tên các đoạn, nhãn scoreboard | Dùng bảy đoạn LL1–LL7 (mục 5). Scoreboard Open BA đổi "vòng khép kín" thành "đã chứng minh đỏ/xanh (LL3)" và thêm cột LL4–LL7. |
| Q-LL-2 | Nơi đặt bộ ghép | (A) bizcity-platform `silk.mjs loop`, cạnh `maturity`; Open BA chỉ đọc. Hợp đồng và tài liệu ở PHASE-003 của bizcity-platform. |
| Q-LL-3 | Hai chỗ khai trùng | Bỏ cả hai: tái dùng chỉ tính bằng biên nhận intake (dòng `Silk: REUSE` trong commit chỉ còn là nhắc); cột "Nối Silk" của Failure Ledger tính từ hai chiều (mã `trust.*` của dòng + "Lỗi đã biết" của sợi) — open-silk #962. |
| Q-LL-4 | Đếm tái phát | Hai bước: trước mắt chỉ đếm bài học chuyển "mở lại" trong sổ (máy đếm từ lịch sử Git); sau đó thêm "lỗi mới trùng nguyên nhân" khi có người gắn liên kết lúc ghi dòng mới. Agent chỉ gợi ý ứng viên, không tự gắn. |

Việc theo sau, mỗi việc ở đúng repo và lane của nó: bộ ghép `silk.mjs loop` (bizcity-platform); đổi nhãn scoreboard, đọc `loop --json` (open-ba); cột "Nối Silk" tính ra và đếm "mở lại" (open-silk `kiem-loi-da-gap`).

## 12. Đo lại

```bash
# nguồn của F1–F4: bản ghi sổ lỗi
node <open-silk>/tools/kiem-loi-da-gap.mjs --json --kho open-ketoan=<open-ketoan>
# F6, F8–F10: cổng M1–M5 theo Silk
node <bizcity-platform>/tools/silk.mjs maturity --repo <open-silk> --json
# F7: con trỏ kinh nghiệm của Open BA
npm run sync -- --local <thư mục bản main> && npm run scoreboard -- --sources <thư mục bản main>
```

## 13. Đo thật lần đầu (2026-12-24) <!-- [2026-12-24 09:04 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP FL-07 — bộ ghép silk.mjs loop đã có, đo thật trên main -->

Lệnh (bản main, cây sạch: open-silk `d6a2fa82`, open-ketoan `9ea0b3b0b`, open-ba `1370e7b6`):

```bash
node tools/silk.mjs loop --repo <open-silk> --with hoanganh8389/open-ketoan=<open-ketoan> --open-ba <open-ba>   # thêm --json để có bản ghi đủ mười trường
```

Kết quả: 11 bài học nối Silk · đạt tới **LL1 11 · LL2 11 · LL3 6 · LL4 0 · LL5 0 · LL6 0 · LL7 0**.

| Bài học | Đoạn | Chặn ở đoạn kế |
|---|---|---|
| L-228, L-229, L-230, L-231, L-232, L-242 | LL3 | LL4 UNKNOWN `NO_RUN_RECEIPT` (chưa có biên nhận chạy ở commit đo) |
| L-233 | LL2 | LL3 STALE `CONTROL_STALE` |
| L-211, L-212, L-213, L-234 | LL2 | LL3 FAIL `NO_CONTROL` (chưa có đối chứng đỏ/xanh) |

**Phát hiện:** scoreboard Open BA ghi "7 vòng khép kín" (ảnh chụp ở open-silk `61f59905`), bộ ghép đo ra 6 ở LL3. Chỗ lệch là L-233: đợt A (open-ketoan `409581c40`, `05d72e68d`) sửa tệp test tính chất sau lượt đối chứng, băm `b63f815e…` thành `1a55c561…`, nên đối chứng đỏ/xanh ở `fl-doi-chung.json` hết hiệu lực. Muốn L-233 về lại LL3: chạy lại đối chứng trên tệp test hiện tại rồi ghi lượt mới. Đây đúng là thứ hợp đồng nhắm tới: con số tính lại ở commit đo, không giữ trạng thái cũ.

Đoạn trên LL3 chưa ai đạt vì các nguyên nhân đã biết ở đánh giá trưởng thành: bằng chứng chạy không ở main (N1), chưa Silk nào có `silk-review` (`SCOPE_NOT_REVIEWED`, N2), chưa việc nào qua intake (`NO_VERIFIED_REUSE`, N6).

### 13a. Đo lại sau khi biên nhận được commit (2026-12-24) <!-- [2026-12-24 11:49 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP LL4 — open-silk ADR-0016 §8 -->

N1 đã gỡ cho LL4: open-silk ADR-0016 §8 cho phép commit **gói biên nhận đã lọc** `docs/trust/bien-nhan/` (chỉ manifest + JUnit của lượt test đạt, cây sạch, gắn `--fl L-xxx`; ghi bằng `tools/cong-bo-bien-nhan.mjs`, `kiem-loi-da-gap` đọc mặc định). Đối chứng L-233 đã chạy lại (open-silk #961).

| PR open-silk | Lượt | Bài học lên LL4 |
|---|---|---|
| #970 | hai tệp test BA-1 | L-228, L-229, L-230, L-231 (dùng chung tệp test) |
| #971 | hai tệp test BA-C4 | L-232, L-242 |
| #972 | hai tệp test open-ketoan (đọc qua `--kho`) | L-233 |

Cùng lệnh trên main (open-silk `27e501c7`, open-ketoan `b6e0cd1d4`): **LL1 11 · LL2 11 · LL3 7 · LL4 7 · LL5 0 · LL6 0 · LL7 0**. Open BA #6 ghi cùng con số.

Biên nhận khớp theo **tệp test**, không theo mã bài học: một lượt của tệp test nâng mọi bài học dẫn tệp đó. Lượt đo trên máy (`environment.type: local`), CI vẫn khoá. Còn chặn: L-211, L-212, L-213, L-234 ở LL3 (`NO_CONTROL`); LL5 cần `silk-review` của người; LL6 cần việc qua intake; LL7 chạy lại từ 2026-12-27.

Tài liệu này là ảnh chụp ngày 2026-12-24. Khi bộ ghép có, bản ghi sinh tự động mới là nguồn chính.

Lịch sử: bản đề xuất đầu mở ở open-ba #4 (2026-12-24), dời về đây theo Q-LL-2.
