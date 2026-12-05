# NC-009 — Universal Item Framework: trụ cột vật phẩm xuyên app (đề xuất UIF-001)
<!-- [2026-12-05 06:55 PM Johnny Chu - Chu Hoàng Anh] UIF-1 — chủ chỉ đạo 2026-12-05: "Đảm bảo open-platform lưu ý trụ cột này để open-silk được xây dựng đạt chuẩn Universal Item Master và để open-ketoan có thước đo chuẩn, định hình khuôn cho dev viết nghiệp vụ và làm được 6 vòng đời tiêu chuẩn golden." -->

> **Ngày:** 2026-12-05 · **Mức:** K1 (chuẩn nháp + bộ kiểm khai báo; chưa đổi hành vi app nào) · **Trạng thái:** chủ chốt Q-UIF-1…8 + bốn nguyên tắc master, duyệt chuẩn 1.0.0 2026-12-05 (§6) <!-- [2026-12-05 07:09 PM Johnny Chu - Chu Hoàng Anh] UIF-3 — chủ duyệt văn bản 2026-12-05 --> <!-- [2026-12-05 07:04 PM Johnny Chu - Chu Hoàng Anh] UIF-2 -->
> **Chuẩn sinh ra:** [`bizcity_item_lifecycle@1`](../standard/BIZCITY-ITEM-LIFECYCLE-v1.md) 0.1.0-draft · máy đọc [`schema/item-lifecycle/`](../../schema/item-lifecycle/) · kiểm `node tools/item-lifecycle-check.mjs`
> **Nguồn:** tài liệu đề xuất *OpenSilk — Universal Item Framework (UIF-001) 0.1.0-draft* (chủ gửi 2026-12-05) + hình "sáu nhóm vòng đời mặc định".

## 1. Vì sao là trụ cột của open-platform

Item Master hiện chuẩn về **định danh** (`item_id` bất biến, mã có phiên bản, phân loại theo ngày — [`bizcity_item_master@1`](../standard/BIZCITY-ITEM-MASTER-v1.md)) nhưng chưa có chuẩn chung cho **loại · năng lực · vòng đời**. Thiếu chuẩn này thì mỗi app tự thêm loại bằng bảng, enum, form riêng; open-silk không biết xây registry tới đâu là đủ; open-ketoan không có thước đo để nói "đã làm đúng vòng đời CCDC / TSCĐ". Theo AGENTS (đổi chuẩn ⇒ PR ở đây trước), chuẩn đặt ở open-platform; open-silk hiện thực; open-ketoan chứng minh bằng sáu luồng vàng.

| Câu hỏi | Trả lời ở đâu |
|---|---|
| open-silk phải xây gì để gọi là Universal Item Master? | chuẩn §1 (vai), §5 (sổ năng lực), §6 (khuôn khai báo), mức UIF-L2 / L3 |
| open-ketoan đo bằng gì? | sáu hồ sơ vàng máy đọc + `item-lifecycle-check --app --strict` (UIF-L0 / L1) + UIF-AT04…09 |
| Dev viết nghiệp vụ vật phẩm theo khuôn nào? | chuẩn §6: chọn hồ sơ → bật năng lực → hiện thực chuyển bằng action có sẵn → trỏ test |

## 2. Đề xuất UIF-001 tóm tắt (giữ ý, không chép nguyên văn)

- **Mandate:** không xây lại Item Master; không bảng danh mục theo loại; không engine theo ngành; không đổi quy tắc kế toán khi chưa có ADR + chủ nghiệp vụ đồng ý.
- **Mười hai bất biến** UIF-R01…R12 ⇒ chuẩn §2 thành R-STD-UIF-1…12 (mã mới tiền tố R-STD theo R-PLAT-7).
- **Sáu lớp logic, không phải sáu package**: Item Master · Type Registry · Field Registry · Capability Registry · Lifecycle Policy · Accounting Policy Binding — mỗi lớp dùng lại cái đang có (Common Catalog, Entity Registry, `item_classes` DM20, Document SDK, action runtime, ledger port).
- **Sáu hồ sơ vòng đời** (hàng hoá, dịch vụ, vật tư, nguyên vật liệu, CCDC, TSCĐ) là cấu hình mặc định + bộ nghiệm thu, không phải enum đóng. Chi phí trả trước / chờ phân bổ là hồ sơ ghi nhận tài chính, không phải loại vật phẩm.
- **Mười sáu phép nghiệm thu** UIF-AT01…16 + fixture tối thiểu cho từng hồ sơ ⇒ chuẩn §7 và trường `fixture` / `negatives` trong `golden-profiles.json`.
- **Lộ trình** UIF-00 audit → 01 hợp đồng → 02 registry → 03 UI / DX → 04 vòng đời → 05 tích hợp kế toán → 06 liên app → 07 phát hành.

## 3. Đã kiểm khi lập NC (2026-12-05)

Chỉ kiểm **tệp có mặt** ở nhánh `main`, không chạy lại test của hai repo.

| Tham chiếu của đề xuất | Có ở `main` | Ghim |
|---|---|---|
| open-silk `docs/phases/PHASE-005-…/20-ENTITY-REGISTRY.md`, `30-ITEM-MASTER-MO-RONG.md` | có | open-silk `7b23409` |
| open-silk `packages/catalog/src/item.ts`, `migrations/item/0911_cc_item.sql`, `packages/contracts/src/item-master.ts`, `packages/platform/src/entity/entity.ts` | có | open-silk `7b23409` |
| open-silk `…/31-UNIVERSAL-ITEM-FRAMEWORK.md` (vị trí đề xuất) | **chưa** — việc UIF-00 của open-silk | — |
| open-ketoan `docs/nghiep-vu/40-vong-doi-vat-pham-tu-mua.md`, `docs/huong-dan/loai-hang.md`, migration `0201`, `0205`, `0206` | có | open-ketoan `ea7daad2` |
| "Bizcity Platform — Canon trục cứng và lớp mềm" (`bizcity-platform/docs/canon/…`) | **không có ở repo này** — canon ở open-hub `docs/canon/`; sửa liên kết khi đưa đề xuất vào open-silk | — |

Khoảng trống đề xuất nêu (chưa xác minh bằng chạy thật, giữ là việc của UIF-00): Common Catalog chưa có type / capability / lifecycle; DM20 chưa là registry điều phối; chưa chứng minh tạo loại bằng cấu hình không migration; giới hạn giá trị thẻ khi giá vốn xuất kho đổi (tài liệu 40); khoá duy nhất theo dòng sổ nguồn ở 0205 với một dòng mua nhiều thẻ; FK ghép tenant cho thẻ, người giữ, đảo sự kiện vòng đời, dữ liệu nhạy cảm trong meta.

## 4. Ra quyết định thiết kế của chuẩn 0.1.0-draft

1. **Trạng thái trong hồ sơ vàng chỉ là chiều vật lý / custody.** Danh mục, chứng từ, ghi sổ là ba chiều khác — tránh "một cột status chung" (đề xuất §7).
2. **Đường vàng = các bước bắt buộc liên tiếp**, khớp hình chủ gửi; nhánh tuỳ chọn gắn với năng lực `O`. Bộ kiểm buộc chuyển bắt buộc chỉ dùng năng lực `Y`.
3. **Thêm năng lực `use`** (đưa vào sử dụng / ghi nhận sử dụng) — đề xuất §6 chưa có nhưng hình cần ("Sử dụng" ở dịch vụ và TSCĐ). Còn lại giữ đúng tên ở §6.
4. **Hồ sơ không được chứa SQL, bút toán, mã chạy** — schema `additionalProperties: false` trên năng lực / chuyển, vector âm có `sql`, `handler`, `posting`, `table`.
5. **Bộ kiểm đo khai báo (UIF-L0), không giả runtime.** L1–L3 là test của app, báo theo `bizcity_conformance_report@1`; chưa app nào đạt mức nào (R-ECP-SCORE).

## 5. Giao việc theo repo

| Repo | Việc (đầu tiên) | Đo |
|---|---|---|
| bizcity-platform | PR này: chuẩn, schema, golden, `item-lifecycle-check`; sau khi chủ chốt §6 ⇒ 0.2.0 | `npm test` |
| open-silk | UIF-00 audit theo commit → `31-UNIVERSAL-ITEM-FRAMEWORK.md` (gap matrix reuse / extend / keep) → UIF-02…04 trên Entity Registry + Document SDK có sẵn; template / Business Spec khai được sáu hồ sơ | UIF-L2 (AT01–03, 06, 09–11, 15) |
| open-ketoan | ánh xạ DM20 → hồ sơ vàng (Q-UIF-3); `bizcity.item-lifecycle.json` ở gốc; sáu test luồng vàng + ca âm trên PostgreSQL thật; xét 0205 với một dòng nhiều thẻ | `--app --strict` ĐẠT (L0) → UIF-L1 |
| open-kiot, open-cake, app Business Spec | khai loại theo hồ sơ vàng khi có nghiệp vụ vật phẩm, không fork registry | UIF-L0 |

Nợ ghi ở [`no-chuan.json`](../standard/no-chuan.json) cho open-ketoan; open-silk ghi việc ở `open-silk/docs/phases/CLAIMS.md` (repo đó giữ chỗ việc lõi), không ghi nợ ở đây trước khi chủ chốt.

## 6. Quyết định của chủ (2026-12-05)
<!-- [2026-12-05 07:04 PM Johnny Chu - Chu Hoàng Anh] UIF-2 -->

Chủ đánh dấu "Đúng" Q-UIF-1, Q-UIF-4 trên bản này rồi trả lời *"đồng ý, đã chuẩn hóa item master thì chuẩn hóa theo nguyên tắc master xuyên suốt, liền mạch, bóc tách được, trace được"* ⇒ cả tám câu theo đề xuất, cộng một nguyên tắc.

| Mã | Câu hỏi | Quyết định |
|---|---|---|
| Q-UIF-1 | Registry loại / năng lực đặt vật lý ở đâu? | **Đúng như đề xuất:** một nguồn chủ, mở rộng `item_classes` / Common Catalog, không danh mục thứ hai |
| Q-UIF-2 | Kế thừa loại và phân giải phiên bản? | `extends` tới hồ sơ vàng; loại kế thừa loại tối đa 3 tầng, không vòng; chứng từ lưu phiên bản loại lúc xác nhận |
| Q-UIF-3 | Ánh xạ bảy loại DM20 ↔ sáu hồ sơ? | hàng bán, quà → `goods`; vật tư → `consumable`; CCDC, trưng bày → `tool`; tài sản → `fixed_asset`; dịch vụ → `service`; không đổi tên loại cũ |
| Q-UIF-4 | Theo dõi đơn vị vật lý? | **Đúng như đề xuất:** lô / serial có sẵn; instance chỉ thêm khi UIF-00 chứng minh thiếu |
| Q-UIF-5 | Một dòng nhiều thẻ, giá vốn đổi sau ghi tăng? | phân bổ bảo toàn số lượng + giá trị, receipt, chứng từ điều chỉnh; giữ khoá 0205 tới khi có khoá thay thế đã diễn tập |
| Q-UIF-6 | Ai tạo / publish loại và policy? | agent lập nháp; người có thẩm quyền duyệt; cấu hình không chứa mã chạy |
| Q-UIF-7 | Hành trình liên app, chuyển chủ? | Silk Protocol + quyền chủ + khung nhìn + evidence ref; không CSDL chung |
| Q-UIF-8 | Sáu hồ sơ thay bảy loại DM20 làm bộ nghiệm thu vàng? | **có**; DM20 giữ làm loại của app |
| Nguyên tắc | Chuẩn hoá theo nguyên tắc nào? | master **xuyên suốt, liền mạch, bóc tách được, trace được** ⇒ chuẩn §2b, R-STD-UIF-13…16: `keys` (định danh mọi bản ghi vòng đời phải mang) trên từng hồ sơ / loại, `link` (vai `document_links`) trên từng chuyển; bộ kiểm chặn khi thiếu |

Chủ duyệt văn bản 2026-12-05 ⇒ chuẩn 1.0.0. Tiếp theo: open-silk mở UIF-00; open-ketoan trả ba mục nợ R-STD-UIF-4 / 6 / 16.
