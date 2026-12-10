# `bizcity_item_lifecycle@1` — Universal Item Framework: loại vật phẩm khai báo, năng lực dùng lại, sáu vòng đời vàng
<!-- [2026-12-05 06:55 PM Johnny Chu - Chu Hoàng Anh] UIF-1 — chủ chỉ đạo 2026-12-05: open-platform giữ trụ cột Universal Item Framework (đề xuất UIF-001) để open-silk xây đạt chuẩn Universal Item Master và open-ketoan có thước đo chuẩn, khuôn cho dev viết nghiệp vụ, làm được sáu vòng đời vàng. -->

> **Phiên bản:** 1.4.0 · 2026-12-10 (thêm §2d Item Serial R-STD-UIF-23…27 <!-- [2026-12-10 12:12 AM Johnny Chu - Chu Hoàng Anh] DU-I5 -->; thay Q-UIF-4) · 1.3.0 · 2026-12-06 (thêm §2c canon cho nghiệp vụ viết thêm R-STD-UIF-17…22, <!-- [2026-12-06 12:52 PM Johnny Chu - Chu Hoàng Anh] UIF-CANON-1 -->; golden-profiles giữ 1.2.0) · 1.2.0 · 2026-12-06 (thêm trường tuỳ biến theo loại `fields`, <!-- [2026-12-06 01:41 AM Johnny Chu - Chu Hoàng Anh] UIF-OS-5 -->) · 1.1.0 · 2026-12-06 (thêm tuỳ chọn `state_labels` và `journey`, <!-- [2026-12-06 12:45 AM Johnny Chu - Chu Hoàng Anh] UIF-OS-4c2 -->) · 1.0.0 · 2026-12-05 · **Trạng thái:** **Chấp nhận** — chủ duyệt văn bản, Q-UIF-1…8 và bốn nguyên tắc master 2026-12-05 (§9, [NC-009](../research/NC-009-UNIVERSAL-ITEM-FRAMEWORK.md) §6) <!-- [2026-12-05 07:04 PM Johnny Chu - Chu Hoàng Anh] UIF-2 --> <!-- [2026-12-05 07:09 PM Johnny Chu - Chu Hoàng Anh] UIF-3 — chủ duyệt văn bản 2026-12-05 -->. Chuẩn đã chấp nhận ≠ app đã đạt: chưa app nào đạt mức UIF nào (§7). Đây là **chuẩn đích và thước đo**, không phải mô tả tính năng đã phát hành.
> **Đứng trên:** [`bizcity_item_master@1`](BIZCITY-ITEM-MASTER-v1.md) (định danh `item_id`, mã có phiên bản, phân loại theo ngày) — chuẩn này **không thay** Item Master, chỉ thêm loại · năng lực · vòng đời lên trên.
> **Máy đọc:** [`golden-profiles.json`](../../schema/item-lifecycle/golden-profiles.json) (sổ năng lực + sáu hồ sơ vàng) · [`item-lifecycle.schema.json`](../../schema/item-lifecycle/item-lifecycle.schema.json) · **Kiểm:** `node tools/item-lifecycle-check.mjs` ([công cụ](../../tools/item-lifecycle-check.mjs)).
> **Nghiên cứu, hiện trạng, quyết định của chủ:** [NC-009](../research/NC-009-UNIVERSAL-ITEM-FRAMEWORK.md).

## 1. Một câu

**One Item Master. Unlimited Item Types. Continuous Lifecycle.** Một mặt hàng có một `item_id`; loại vật phẩm mới là **cấu hình** ghép từ năng lực đã có; mọi bước Mua → Nhận → Tồn → Bán / Sử dụng → Điều chuyển → Thu hồi → Thanh lý đi qua cùng chứng từ và cùng action — như Custom Post Type của WordPress, nhưng giữ toàn vẹn và truy vết của hệ doanh nghiệp.

Ba vai, một chiều phụ thuộc:

| Vai | Repo | Giữ trong trụ cột này |
|---|---|---|
| **Luật + thước đo** | bizcity-platform (repo này) | chuẩn này, sổ năng lực, sáu hồ sơ vàng, schema, `item-lifecycle-check`, ma trận nghiệm thu UIF-AT |
| **Khung** | open-silk (`@bizcity/*`, Common Catalog, PHASE-005) | Item Type Registry, Capability Registry, Lifecycle Policy chạy trên Entity Registry + Document SDK + action runtime **đã có**; không định khoản, không logic ngành |
| **Sự thật tài chính + mẫu vàng** | open-ketoan | ánh xạ DM20 / ACC41, kho, thẻ tài sản, custody, receipt ghi sổ; khai `bizcity.item-lifecycle.json` và chạy sáu luồng vàng trên PostgreSQL thật |

App khác (open-kiot, open-cake, app dựng bằng Business Spec) dùng khung của open-silk, khai loại theo hồ sơ vàng, đo bằng cùng công cụ.

## 2. Luật (R-STD-UIF)

Mã trong ngoặc là mã ở đề xuất UIF-001. Luật gốc về định danh (R-ITEM-*) vẫn do open-ketoan định nghĩa; ở đây không đặt lại (R-PLAT-7).

| Mã | Luật |
|---|---|
| **R-STD-UIF-1** (UIF-R01) | Một mặt hàng một `item_id` bất biến ([ITEM-MASTER](BIZCITY-ITEM-MASTER-v1.md)); mã, nhãn, loại, mục đích không thay ID. |
| **R-STD-UIF-2** (R02) | Loại (type), nhóm (category), mục đích (purpose), năng lực (capability), trạng thái vòng đời, phân loại hạch toán là **sáu khái niệm khác nhau** (§3); không dùng một cột `type` điều khiển tất cả. |
| **R-STD-UIF-3** (R03) | Khác mục đích không sinh mặt hàng mới (100 laptop cùng model: bán, cấp phát, trưng bày, ghi tăng — một `item_id`); biến thể vật lý thật vẫn có ID riêng theo R-ITEM. |
| **R-STD-UIF-4** (R04) | Loại mới = tổ hợp năng lực + policy **đã đăng ký**: không sửa lõi, không DDL, không bảng danh mục theo loại (`gold_items`, `tool_items`… bị cấm). Năng lực hoàn toàn mới = module có test và kiểm chuẩn riêng. |
| **R-STD-UIF-5** (R05) | Chỉ nguồn chủ ghi dữ liệu trục; bản chiếu nhận feed hoặc gửi đề nghị qua API ([SPINE](BIZCITY-SPINE-v1.md)); không CSDL chung giữa app. |
| **R-STD-UIF-6** (R06) | Mọi biến động số lượng, người giữ, giá trị đi bằng chứng từ / sự kiện nguồn có phiên bản, actor, receipt ([DOCUMENT](BIZCITY-DOCUMENT-v1.md), [EVENT](BIZCITY-EVENT-v1.md)); không UPDATE trạng thái để giả nghiệp vụ. |
| **R-STD-UIF-7** (R07) | Khung không định khoản; open-ketoan là nơi duy nhất ghi sổ của book. Hồ sơ không được khai SQL, tài khoản Nợ / Có hay mã chạy tuỳ ý (schema chặn). |
| **R-STD-UIF-8** (R08) | Loại, năng lực, policy có phiên bản, hiệu lực, chủ, audit; chứng từ đã xác nhận lưu phiên bản loại đã dùng; đổi cấu hình không viết lại lịch sử. |
| **R-STD-UIF-9** (R09) | Lớp mềm (meta) chỉ giữ thứ hợp canon; tiền, số lượng giao dịch, tồn, serial / lô / người giữ, thuế dùng tính sổ ở cột / bảng có kiểu và ràng buộc. |
| **R-STD-UIF-10** (R10) | Không qua cổng kiểm thì không phát hành; không có bằng chứng ⇒ UNKNOWN, không PASS (R-ECP-SCORE). |
| **R-STD-UIF-11** (R11) | Lõi trước ([CORE-FIRST](BIZCITY-CORE-FIRST-v1.md)): dùng lại Common Catalog, Entity Registry, Document SDK, action runtime; không package / service mới chỉ để đổi tên. |
| **R-STD-UIF-12** (R12) | Cùng nghiệp vụ qua cùng domain action dù gọi từ UI, API, MCP, import, POS hay agent ([ACTION](BIZCITY-ACTION-v1.md)); không cửa ghi tắt. |

## 2b. Bốn nguyên tắc master — xuyên suốt, liền mạch, bóc tách được, trace được
<!-- [2026-12-05 07:04 PM Johnny Chu - Chu Hoàng Anh] UIF-2 --> Chủ chốt 2026-12-05: Item Master đã chuẩn hoá thì vòng đời vật phẩm cũng chuẩn hoá theo nguyên tắc master. Bốn nguyên tắc này là khuôn chung của mọi master trên bốn trục ([SPINE](BIZCITY-SPINE-v1.md)); chuẩn này áp chúng cho vật phẩm và biến thành phép kiểm.

| Mã | Nguyên tắc | Nghĩa với vật phẩm | Đo bằng |
|---|---|---|---|
| **R-STD-UIF-13** | **Xuyên suốt** | một `item_id` từ mua tới thanh lý, ở mọi app; mọi bản ghi vòng đời (dòng chứng từ, movement, sự kiện người giữ, thẻ tài sản, dòng sổ) mang `tenant`, `item_id`, `type_version`, `doc_ref`; không app nào cấp định danh thứ hai cho cùng mặt hàng | `keys` của hồ sơ (SC-UIF-2) và của loại app (SC-UIF-4); UIF-AT05, AT13 |
| **R-STD-UIF-14** | **Liền mạch** | không nhập lại master giữa app: bản chiếu qua changefeed `items` ([MASTER-DATA](BIZCITY-MASTER-DATA-v1.md) §3.1); bước sau **lập từ** chứng từ bước trước, không gõ lại mặt hàng / số lượng; tham chiếu loại mang phiên bản | `link` = `source` trên chuyển; UIF-AT12; số lần nhập lại master giữa app = 0 |
| **R-STD-UIF-15** | **Bóc tách được** | mỗi bản ghi mang đủ định danh để tách theo từng chiều — mục đích, vị trí, lô / serial, người giữ, thẻ, lệnh sản xuất; một dòng nhiều đơn vị tách thành nhiều đơn vị / thẻ, tổng số lượng và giá trị bảo toàn; sáu khái niệm (§3) độc lập; tắt một module không làm mất master | `keys` suy từ năng lực (bảng dưới); UIF-AT05, AT06, AT09 |
| **R-STD-UIF-16** | **Trace được** | mỗi chuyển sau bước đầu nối chứng từ của nó với chứng từ bước trước bằng `document_links` với vai cố định (chín vai `DocLink.role` của [SPINE](BIZCITY-SPINE-v1.md): `source`, `reverses`, `adjusts`, `ledger`…); đi được hai chiều: từ chứng từ thanh lý / trả hàng về nguồn mua, lô / đơn vị, movement, receipt | `link` trên chuyển (SC-UIF-2, SC-UIF-4); UIF-AT15 |

Định danh tối thiểu mọi bản ghi vòng đời phải mang (`keys`, hàm `traceKeys` của bộ kiểm):

| Khi | Phải mang |
|---|---|
| mọi hồ sơ | `tenant`, `item_id`, `type_version`, `purpose`, `doc_ref`, `qty` (đơn vị nhỏ nhất, R-SPINE-11..13), `uom` |
| bản chất vật lý / dịch vụ | `location` / `acceptance_ref` — dịch vụ không có vị trí kho |
| theo dõi lô / serial | `lot` / `serial` |
| bật `assign_holder` | `holder` |
| bật `recognize_asset` | `asset_id` |
| bật `produce` | `production_order` |

Đây là định danh trên bản ghi, **không phải bảng mới**: phần lớn đã có cột (`item_id` trên `ledger_lines`, `inventory_movements` — [ITEM-MASTER](BIZCITY-ITEM-MASTER-v1.md) §3a); thiếu thì bổ sung theo luật trục cứng (R-STD-UIF-9). App bật thêm năng lực thì thêm định danh tương ứng (hàng hoá bật cấp phát ⇒ phải ghi người giữ).

## 2c. Canon cho nghiệp vụ viết thêm — kế toán và mọi app dùng vật phẩm (R-STD-UIF-17…22)

<!-- [2026-12-06 12:50 PM Johnny Chu - Chu Hoàng Anh] UIF-CANON-1 — chủ chỉ đạo 2026-12-06: nghiệp vụ kế toán viết thêm từ giờ phải dùng UIF từ lõi open-silk; có khuôn + canon. -->

Mười sáu luật trên nói cho **chuẩn**. Mục này nói cho **mã nghiệp vụ viết từ nay** (open-ketoan là app đầu tiên; kho, POS, tài sản làm cùng cách). Bộ kiểm chạy được: `tools/kiem-uif-ung-dung.mjs` của open-silk (mã AC-x ở cột cuối). Khuôn: `templates/item-business-app` của open-silk.

| Mã | Luật | Kiểm |
|---|---|---|
| **R-STD-UIF-17** | **Khai, không dựng.** Mọi thứ có vòng đời vật phẩm (hàng, vật tư, công cụ, tài sản, dịch vụ: mua, nhập, xuất, cấp phát, ghi tăng, thanh lý) viết **mới** thì khai thành loại trong `bizcity.item-lifecycle.json`. Không bảng theo loại, không enum trạng thái vòng đời riêng của app. | AC-1, AC-2 |
| **R-STD-UIF-18** | **Tiền ở sổ của app, không ở lõi.** App kế toán ghi sổ từ chứng từ nguồn của mình, khi nhận sự kiện `<module>.item.stepped` (liên kết bằng `doc_ref` + `item_id` + `type_version`). Người nhận idempotent theo id sự kiện. Không đọc tiền từ lõi, không ghi tiền vào khai báo hay sự kiện bước. | AC-4, AC-6 |
| **R-STD-UIF-19** | **Thuộc tính riêng là `fields` của loại.** Không `ALTER` bảng mặt hàng, không bảng phụ cho trường đơn giản. | AC-1 |
| **R-STD-UIF-20** | **Năng lực / chuyển mới đề xuất lên chuẩn**, không thêm cục bộ trong app (R-STD-UIF-4). Cần gấp thì dùng `extra_transitions` có `link`. | AC-1 (strict) |
| **R-STD-UIF-21** | **Cũ được nợ, mới không được.** Mã có trước canon ghi số vi phạm vào sổ nợ `bizcity.uif-no.json` (theo luật, theo tệp); số chỉ được giảm, tệp mới vi phạm là chặn. Mã viết từ ngày canon có hiệu lực: sổ nợ rỗng, kiểm `--strict`. | mọi AC |
| **R-STD-UIF-22** | **Phát hành chỉ qua cổng:** khai báo qua `item-lifecycle-check --strict`; có test đường vàng chạy cổng ghi thật trên PostgreSQL (test bị bỏ qua không tính); mọi bước ghi qua `recordItemSteps`, không `UPDATE` thẳng trạng thái / người giữ (R-STD-UIF-6, 12); không chép runtime của lõi (R-STD-UIF-11, UIF-AT16). | AC-1…AC-7 |

**Cổng đo gì và không đo gì.** Cổng là kiểm **tĩnh theo mẫu chữ** (bảng theo loại, UPDATE thẳng trạng thái, chép runtime, khoá tiền trong khai báo, có khai báo / test đường vàng / khai sự kiện). Nó bắt lối đi tắt phổ biến; **không chứng minh nghiệp vụ đúng** — bằng chứng là test đường vàng của app trên PostgreSQL thật (UIF-L1). Thiếu bộ kiểm khai báo (open-platform) ⇒ `SKIP`, không `PASS`.

**Với AI agent:** repo nghiệp vụ nào dùng UIF chép `AGENTS.md` của khuôn `item-business-app` vào gốc repo (bảy luật trên, viết cho người và agent); agent không thêm bảng vòng đời, không ghi tắt trạng thái, không đưa tiền vào lõi.

## 2d. Item Serial — một định danh cho mỗi đơn vị vật lý (R-STD-UIF-23…27)

<!-- [2026-12-10 12:12 AM Johnny Chu - Chu Hoàng Anh] DU-I5 — chủ chỉ đạo 2026-12-09 (đặc tả chuyển giao Document × UIF v1.1 §I5): UIF bắt buộc có `item_serials` do OpenSilk sở hữu, bảng con của Item Master; `seri_item_id` xuyên suốt hàng hoá, CCDC, tài sản. Thay Q-UIF-4 (bằng chứng thiếu: open-ketoan tài liệu 48 + migration 0223). -->

`item_id` định danh **mặt hàng** (SKU / model). `seri_item_id` định danh **từng đơn vị vật lý** cần quản lý riêng (một chiếc laptop, một máy POS, một xe). Quan hệ: một `item_id` — 0..N `seri_item_id`. Hiện thực: open-silk ADR-0017 (bảng lõi `item_serials`, `item_serial_lines`; `itemSerials`, `recordSerialSteps` qua `@bizcity/module-sdk`).

| Mã | Luật | Kiểm |
|---|---|---|
| **R-STD-UIF-23** | **Một định danh vật lý, do lõi cấp.** `seri_item_id` là ULID, cấp một lần qua SDK của lõi, không đổi khi đổi mục đích, loại, kho, người giữ, mã thẻ, sửa chữa, bán / trả. Mã thẻ / tem (`code`), số hãng (`serial_no`: IMEI, số khung), khoá bản ghi tài sản của app (`asset_id`) là **nhãn hoặc khoá nghiệp vụ** trỏ về `seri_item_id`, không phải định danh thứ hai. App không tự sinh ID đơn vị (`DEFAULT` sinh ID ngoài `item_serials` là vi phạm). | bộ kiểm định danh cạnh tranh (open-silk PHASE-005 · 33 §3) |
| **R-STD-UIF-24** | **Bảng định danh không mang tiền.** `item_serials` chỉ giữ định danh + thuộc tính chung (mặt hàng, số hãng, vùng duy nhất, mã tem, nguồn phát sinh). Nguyên giá, tài khoản, khấu hao, phân bổ, thuế ở hồ sơ của app (R-STD-UIF-7). | lược đồ lõi |
| **R-STD-UIF-25** | **Theo dõi theo chính sách, không sinh serial giả.** Chính sách `none / lot / unit / lot_unit` khai ở mặt hàng / loại của app. `unit` ⇒ dòng chứng từ có số lượng nguyên và đủ đúng chừng ấy `seri_item_id` riêng trước khi duyệt; `none` / `lot` (hàng theo số lượng, dịch vụ, chi phí trả trước, CCDC gộp) ⇒ không kèm mã từng chiếc. | `validateUnitTracking` |
| **R-STD-UIF-26** | **Duy nhất có vùng, chống sinh đôi.** Số hãng duy nhất theo vùng khai (`serial_ns` rỗng = trong một mặt hàng; `imei`, `vin`… = trong cả đơn vị) — không mặc định duy nhất toàn cầu. Nguồn phát sinh (chứng từ, dòng, thứ tự đơn vị) duy nhất: gửi lại, chạy đồng thời không sinh đôi. Đổi mặt hàng của đơn vị chỉ qua action điều chỉnh có duyệt; đơn vị không xoá. | test lõi `item-serials.test.mjs` |
| **R-STD-UIF-27** | **Bước theo từng đơn vị đi qua cổng, truy hai chiều.** Mọi nghiệp vụ trên một đơn vị (nhập, bán, trả, điều chuyển, cấp phát, bàn giao, ghi tăng, thu hồi, thanh lý) ghi qua `recordSerialSteps` với `(seri_item_id, doc_ref, line_key)`; trạng thái hiện tại phải khớp `fromState` (không bán / cấp hai lần). Từ đơn vị ra mọi dòng chứng từ, từ dòng chứng từ ra các đơn vị. Không lưu mảng serial trong JSON dòng phiếu làm nguồn có thẩm quyền. | AC-3 (ghi tắt) + test đường vàng |

## 3. Sáu khái niệm, không trộn

| Khái niệm | Trả lời | Ví dụ |
|---|---|---|
| Item Identity | cái gì (model / dịch vụ) | Laptop model X |
| Item Type | khuôn thuộc tính + hành vi được phép, **kế thừa một hồ sơ vàng** | `retail.display_equipment` ⟶ `tool` |
| Category | nhóm để tìm, báo cáo | Điện tử |
| Capability | năng lực đã hiện thực + kiểm chuẩn | `stock`, `issue`, `recall` |
| Purpose | mục đích của **một giao dịch** | mua để bán, xuất làm CCDC |
| Lifecycle state | trạng thái **vật lý / custody** của một lượng hoặc một đơn vị | `in_stock`, `in_use`, `recalled` |

Ba chiều trạng thái khác (danh mục draft / active / retired; chứng từ draft / posted / reversed; ghi nhận tài chính của book) **không** nằm trong đồ thị vòng đời. Một model có thể đồng thời có lượng đang tồn, lượng đang cấp phát, lượng đã bán. Màn "Hành trình Item" là **khung nhìn** dựng từ chứng từ, sổ kho, custody, receipt — không phải nguồn sửa tay.

## 4. Sáu hồ sơ vòng đời vàng

Sáu hồ sơ là **cấu hình mặc định và bộ nghiệm thu bắt buộc**, không phải enum đóng: loại tuỳ biến (quà tặng, trưng bày, bao bì, vàng trang sức…) kế thừa một hồ sơ (`extends`). Đường vàng = các bước bắt buộc liên tiếp từ trạng thái đầu; nhánh tuỳ chọn bật khi loại bật năng lực tương ứng. Chi tiết trạng thái, chuyển, ca âm, fixture ở [`golden-profiles.json`](../../schema/item-lifecycle/golden-profiles.json).

| # | Hồ sơ | Ví dụ | Đường vàng | Nhánh phải xét | Theo dõi |
|---|---|---|---|---|---|
| 01 | `goods` — Hàng hóa | quần áo, điện thoại, thực phẩm | `mua` → `nhap_kho` → `ton_kho` → `ban` | điều chuyển, khách trả → kiểm → nhập lại, trả NCC, xuất hủy | số lượng · lô · serial |
| 02 | `service` — Dịch vụ | vận chuyển, sửa chữa, tư vấn | `mua` → `nghiem_thu` → `su_dung` | nghiệm thu từng phần, hủy / điều chỉnh, bán → cung ứng; **không tồn kho vật lý** | khối lượng nghiệm thu |
| 03 | `consumable` — Vật tư tiêu hao | túi đóng hàng, giấy in, hóa chất | `mua` → `nhap_kho` → `ton_kho` → `tieu_hao` | điều chuyển, xuất dùng → thu hồi phần chưa dùng, hủy | số lượng · lô |
| 04 | `raw_material` — Nguyên vật liệu | gỗ, thép, bột sữa, linh kiện | `mua` → `nhap_kho` → `ton_kho` → `xuat_dung` → `san_xuat` | điều chuyển, trả dư, hao hụt; liên kết định mức, lệnh, thành phẩm | số lượng · lô |
| 05 | `tool` — Công cụ dụng cụ | máy quét mã, kệ, bàn ghế | `mua` → `nhan` → `cap_phat` → `dieu_chuyen` → `thu_hoi` → `thanh_ly` | bàn giao, nhập kho, tái cấp phát, sửa chữa | số lượng hoặc serial · người giữ · phân bổ |
| 06 | `fixed_asset` — Tài sản cố định | máy móc, phương tiện, thiết bị | `mua` → `nghiem_thu` → `ghi_tang` → `su_dung` → `dieu_chuyen` → `thu_hoi` → `thanh_ly` | bàn giao, kiểm kê, sửa chữa, tái sử dụng, ghi giảm | thẻ / serial · nguyên giá · khấu hao · người giữ |

Ánh xạ DM20 của open-ketoan (đề xuất, chờ Q-UIF-3): hàng bán, quà → `goods`; dịch vụ → `service`; vật tư → `consumable`; CCDC, trưng bày → `tool`; tài sản → `fixed_asset`; `raw_material` chưa có loại DM20 tương ứng. Chi phí trả trước / chờ phân bổ là **hồ sơ ghi nhận tài chính**, không phải loại vật phẩm. Không đổi tên, không bỏ loại DM20 đang chạy.

Một số điều chuẩn khoá lại:

- **Một phiếu một mục đích** là luật hiện hành của open-ketoan; lẫn mục đích ⇒ tách chứng từ hoặc chứng từ chuyển mục đích, không đổi luật này qua chuẩn.
- **Thu hồi không đưa tài sản / CCDC về hàng bán** khi không có chứng từ chuyển mục đích (UIF-NEG-TOOL-3). Bán tài sản thanh lý ≠ bán hàng tồn.
- **Tiêu hao là kết thúc**: không có chuyển `consumed → in_stock` (UIF-NEG-CONS-1).
- **Khấu hao, phân bổ, ghi tăng** là năng lực nhóm `tai_chinh`: khung chỉ gọi cổng / nhận receipt từ open-ketoan theo policy đã duyệt, không tự tính (UIF-NEG-FA-3). `depreciate` và `allocate_cost` xung đột trên cùng một loại.

## 5. Sổ năng lực và ma trận mặc định

Năng lực = hợp đồng do một module hiện thực một lần (id, phiên bản, provider, action / loại chứng từ, schema vào / ra, quyền, `requires`, `conflicts`, bản chất `physical` · `service` · `any`, test nghiệm thu). Loại chỉ **trỏ** tới năng lực; năng lực chưa có handler hoặc chưa có quyền không bật được, server chặn cả lời gọi thẳng (ẩn nút không phải bảo mật). Bản chất `physical` không bật được cho hồ sơ `service`.

`Y` bắt buộc · `O` tuỳ chọn theo mục đích và policy · `—` không áp dụng mặc định. Bảng này phải khớp `golden-profiles.json` (SC-UIF-3).

| Năng lực | `goods` | `service` | `consumable` | `raw_material` | `tool` | `fixed_asset` |
|---|---|---|---|---|---|---|
| `purchase` | Y | Y | Y | Y | Y | Y |
| `receive` | Y | — | Y | Y | Y | Y |
| `accept_service` | — | Y | — | — | — | — |
| `return_supplier` | Y | — | O | O | — | — |
| `stock` | Y | — | Y | Y | O | O |
| `reserve` | O | — | — | — | — | — |
| `release` | O | — | — | — | — | — |
| `transfer` | Y | — | Y | Y | Y | Y |
| `lot_tracking` | O | — | O | O | — | — |
| `serial_tracking` | O | — | — | — | O | O |
| `sell` | Y | Y | — | — | O | O |
| `return_customer` | Y | — | — | — | — | — |
| `use` | — | Y | — | — | — | Y |
| `consume` | O | — | Y | — | — | — |
| `issue` | O | — | O | Y | Y | — |
| `produce` | — | — | — | Y | — | — |
| `assign_holder` | O | — | — | — | Y | Y |
| `handover` | — | — | — | — | Y | O |
| `recall` | O | — | O | O | Y | Y |
| `inspect` | — | — | — | — | O | O |
| `repair` | — | — | — | — | O | O |
| `reissue` | — | — | — | — | O | O |
| `dispose` | O | — | O | — | Y | Y |
| `write_off` | O | — | O | O | — | O |
| `retire_instance` | — | — | — | — | — | — |
| `recognize_asset` | — | — | — | — | — | Y |
| `allocate_cost` | — | O | O | O | O | — |
| `depreciate` | — | — | — | — | — | Y |
| `settle` | — | O | — | — | — | — |
| `reverse` | O | Y | O | O | O | O |

## 6. Khuôn cho dev viết nghiệp vụ (`bizcity.item-lifecycle.json`)

Mỗi app có nghiệp vụ vật phẩm đặt ở gốc repo một tệp `bizcity.item-lifecycle.json` (`bizcity_item_lifecycle_app@1`, schema `$defs.appFile`) — khai các loại của app, mỗi loại kế thừa một hồ sơ vàng:

```json
{
  "schema": "bizcity_item_lifecycle_app@1",
  "app": "open-ketoan",
  "golden_version": "1.1.0",
  "types": [
    {
      "key": "retail.display_equipment",
      "label": "Thiết bị trưng bày",
      "extends": "tool",
      "capabilities": ["purchase", "receive", "issue", "assign_holder", "handover", "transfer", "recall", "dispose", "serial_tracking"],
      "transitions": ["mua", "nhan", "cap_phat", "dieu_chuyen", "thu_hoi", "thanh_ly", "ban_giao"],
      "keys": ["tenant", "item_id", "type_version", "purpose", "doc_ref", "qty", "uom", "location", "serial", "holder"],
      "tests": ["apps/api/test/uif-tool.test.ts"]
    }
  ]
}
```

Dev làm theo bốn bước:

1. **Chọn hồ sơ vàng** gần nhất (`extends`) — không viết engine, bảng danh mục hay form riêng cho loại.
2. **Bật năng lực** từ sổ (§5): đủ năng lực `Y` của hồ sơ; năng lực `O` khi nghiệp vụ cần. Năng lực chưa có trong sổ ⇒ đề nghị năng lực mới ở open-silk (đường A của CORE-FIRST), không viết tắt trong app.
3. **Hiện thực chuyển** bằng action + chứng từ có sẵn: đủ mọi chuyển bắt buộc; chuyển riêng của app khai ở `extra_transitions`, có `link` tới chứng từ bước trước, không đi ra từ trạng thái cuối. Khai `keys` = định danh mọi bản ghi vòng đời của loại mang theo (§2b).
4. **Trỏ test** chạy đường vàng + ca âm (`negatives`) + fixture của hồ sơ trên PostgreSQL thật; chạy `node <bizcity-platform>/tools/item-lifecycle-check.mjs --app bizcity.item-lifecycle.json --strict`.

**Khai hành trình (tuỳ chọn, 1.1.0).** App cấp cổng `ITEM_JOURNEY` (hành trình theo mặt hàng, chủ chốt Q-UIF-12 = C) thì khai ở gốc tệp: `"journey": { "provides": true, "fields": ["actor", "stateVerified", "partial"], "tests": ["…"] }`. `fields` chỉ nhận ba trường tuỳ chọn trên mục / kết quả (Q-UIF-15/16); không trường tiền. `provides = true` mà không có `tests` ⇒ cảnh báo (công bố trung thực cần bằng chứng). Không khai = app không có hành trình theo mặt hàng, màn hiện `docs-only`.

**Nhãn trạng thái (1.1.0, Q-UIF-14).** Mỗi hồ sơ vàng có `state_labels` (`vi`, `en`) cho **mọi** trạng thái; bộ kiểm chặn thiếu hoặc nhãn thừa. Màn hình dùng nhãn này, app không tự đặt nhãn khác cho trạng thái vàng.

**Trường tuỳ biến theo loại (tuỳ chọn, 1.2.0).** Loại có thể khai `fields` — tối đa 20, mỗi trường `{ kind: text | number | date | bool | enum, label, required?, max? (text), values? (enum) }`. **Không có `money` và không có quan hệ** (UIF-R07; định khoản là của app). Loại con kế thừa và chỉ được thêm, không đổi kiểu trường của cha; phiên bản mới của loại chỉ được thêm trường (giá trị đã lưu không được mồ côi). `number` lưu và trao đổi là **chuỗi thập phân chính xác**, không float; `date` là `YYYY-MM-DD`. Giá trị đọc theo loại + phiên bản **đã ghim** của mặt hàng. Khuôn hiện thực tham chiếu: open-silk `catalog.item.fields[.set]`.

## 7. Mức đạt và nghiệm thu

| Mức | Nghĩa | Kiểm |
|---|---|---|
| **UIF-L0** | tệp khai hợp lệ, mọi loại khớp hồ sơ vàng (năng lực, chuyển bắt buộc, bản chất) | `item-lifecycle-check --app` (SC-UIF-4) |
| **UIF-L1** | L0 `--strict` (đủ sáu hồ sơ) + sáu luồng vàng chạy trên PostgreSQL thật, có ca âm | test của app — UIF-AT04, AT05, AT07, AT08 |
| **UIF-L2** | L1 + loại thứ N tạo từ cấu hình không sửa mã / DDL, phiên bản, cô lập, truy vết đầy đủ | UIF-AT01…03, AT06, AT09…11, AT15 |
| **UIF-L3** | L2 + liên app, nâng cấp / khôi phục, hiệu năng, không lõi trùng | UIF-AT12…14, AT16 |

Ma trận nghiệm thu (đề xuất UIF-001 §14). Mỗi kết quả ghi theo [`bizcity_conformance_report@1`](BIZCITY-CONFORMANCE-REPORT-v1.md): phạm vi, phiên bản app / lõi, commit, fixture, môi trường, kết quả, bằng chứng, chặn. N/A cần lý do được duyệt.

| ID | Phép kiểm | Kết quả bắt buộc |
|---|---|---|
| UIF-AT01 | tạo loại mới từ hồ sơ có sẵn | không sửa mã lõi / app, không DDL theo loại; cấu hình có phiên bản |
| UIF-AT02 | thêm trường tuỳ biến | form, danh sách, lọc, nhập / xuất, kiểm hợp lệ thống nhất; không bảng cho trường đơn giản |
| UIF-AT03 | xung đột năng lực | `stock` cho dịch vụ, năng lực chưa đăng ký bị chặn (công cụ: SC-UIF-2 / 4 trên khai báo) |
| UIF-AT04 | sáu luồng đầu-cuối | sáu fixture riêng, đường vàng + nhánh + ca âm |
| UIF-AT05 | một model nhiều mục đích | cùng `item_id`, không nhân đôi tồn / giá trị |
| UIF-AT06 | một dòng mua nhiều đơn vị / thẻ | phân bổ đúng; retry, đồng thời không ghi tăng trùng |
| UIF-AT07 | dịch vụ | nghiệm thu từng phần, điều chỉnh, không có movement kho |
| UIF-AT08 | custody | cấp phát → bàn giao → thu hồi → tái cấp phát / thanh lý đúng lịch sử, không cấp trùng |
| UIF-AT09 | liên tục giá trị | giá vốn tạm / chính thức và thẻ đối soát; kỳ khóa không sửa ngầm |
| UIF-AT10 | phiên bản | đổi loại / trường / policy không viết lại lịch sử; bản cũ đọc được |
| UIF-AT11 | cô lập và quyền chủ | chặn vượt tenant, ghi bản chiếu, lách qua API / MCP, publish không đủ quyền |
| UIF-AT12 | giao nhận liên app | retry, lệch thứ tự, trùng, chờ / cách ly, đối soát; receipt phân biệt đã nhận với đã ghi sổ |
| UIF-AT13 | nâng cấp và khôi phục | nâng lõi trên app có loại tuỳ biến, khôi phục, đối soát; không mất dữ liệu / trường |
| UIF-AT14 | gọn CSDL và hiệu năng | truy vấn, chỉ mục, N+1, meta; số đo thật theo tải công bố, không số giả |
| UIF-AT15 | truy vết đầy đủ | từ chứng từ thanh lý / trả hàng về nguồn mua, lô / đơn vị, movement, receipt theo quyền |
| UIF-AT16 | không lõi trùng | app mẫu ngoài monorepo dùng bản phát hành, không chép runtime / registry |

Bộ kiểm ở repo này (`item-lifecycle-check`):

| Mã | Kiểm |
|---|---|
| SC-UIF-1 | vector hình đúng / sai + `golden-profiles.json` đúng schema |
| SC-UIF-2 | sáu hồ sơ nhất quán: năng lực có trong sổ, đúng bản chất, `requires` / `conflicts`, đường vàng liền, mọi trạng thái tới được, không đi ra từ trạng thái cuối, dịch vụ không có chuyển vật lý; mọi chuyển sau bước đầu có `link`; `keys` đủ theo §2b |
| SC-UIF-3 | chuẩn ↔ golden: §4 đường vàng, §5 ma trận khớp từng ô |
| SC-UIF-4 | tệp khai của app (`--app`, `--strict`) đo theo sáu hồ sơ vàng, gồm `keys` (thiếu ⇒ cảnh báo, khai thiếu ⇒ chặn) và `link` của chuyển thêm |
| SC-UIF-SELF | `--self-test`: 23 golden / app sai dựng sẵn phải bị bắt, app đúng phải qua |

## 8. Dữ liệu — trục cứng, lớp mềm

Không bảng danh mục theo loại. Dùng lại: `items` / `cc_items`, `item_codes` / `cc_item_codes`, ĐVT, nhóm ([ITEM-MASTER](BIZCITY-ITEM-MASTER-v1.md), [MASTER-DATA](BIZCITY-MASTER-DATA-v1.md)); `business_documents`, `document_versions`, `document_links` ([DOCUMENT](BIZCITY-DOCUMENT-v1.md), [LINEAGE](BIZCITY-LINEAGE-v1.md)); `inventory_movements`, lô / serial hiện có; `assets`, `asset_events`; `accounting_events`, `ledger_lines`. Bảng thẻ tài sản, lô, serial, giao dịch, phân bổ là **thực thể phát sinh**, không vi phạm một Item Master. Một migration nền thêm tham chiếu loại / hồ sơ được phép khi audit chứng minh cần; sau đó thêm loại = 0 DDL. Phân biệt `item_id` · `lot_id` · `instance_id` / serial · `asset_id` · dòng chứng từ nguồn · movement / event id.

## 9. Quyết định của chủ (2026-12-05)
<!-- [2026-12-05 07:04 PM Johnny Chu - Chu Hoàng Anh] UIF-2 -->

| Mã | Quyết định |
|---|---|
| Q-UIF-1 | một nguồn chủ cho loại / năng lực: mở rộng `item_classes` / Common Catalog, không danh mục thứ hai |
| Q-UIF-2 | `extends` tới hồ sơ vàng, loại kế thừa loại tối đa 3 tầng, không vòng; chứng từ lưu phiên bản loại lúc xác nhận (`type_version` trong `keys`) |
| Q-UIF-3 | ánh xạ DM20 như §4; không đổi tên loại cũ |
| Q-UIF-4 | ~~dùng lô / serial có sẵn; instance chỉ thêm khi UIF-00 chứng minh thiếu~~ — **thay bằng §2d (1.4.0, chủ chỉ đạo 2026-12-09)**: thiếu đã chứng minh (open-ketoan tài liệu 48, migration 0223) <!-- [2026-12-10 12:12 AM Johnny Chu - Chu Hoàng Anh] DU-I5 --> |
| Q-UIF-5 | phân bổ bảo toàn số lượng + giá trị, receipt, chứng từ điều chỉnh; giữ khoá 0205 tới khi có khoá thay thế đã diễn tập |
| Q-UIF-6 | agent lập nháp, người có thẩm quyền duyệt; cấu hình không chứa mã chạy |
| Q-UIF-7 | hành trình liên app qua Silk Protocol + quyền chủ + khung nhìn + evidence ref; không CSDL chung |
| Q-UIF-8 | sáu hồ sơ (tách nguyên vật liệu) là bộ nghiệm thu vàng; DM20 giữ làm loại của app |
| Nguyên tắc | master **xuyên suốt, liền mạch, bóc tách được, trace được** (§2b, R-STD-UIF-13…16) |

## 10. Changelog

- **1.4.0 (2026-12-10):** chủ chỉ đạo 2026-12-09 (đặc tả chuyển giao Document × UIF v1.1 §I5) <!-- [2026-12-10 12:12 AM Johnny Chu - Chu Hoàng Anh] DU-I5 -->; thêm §2d Item Serial — R-STD-UIF-23…27: `seri_item_id` do lõi cấp, bảng con của Item Master, không tiền, theo dõi theo chính sách không sinh serial giả, duy nhất có vùng, bước theo từng đơn vị qua cổng. Thay Q-UIF-4 ở §9. Hiện thực: open-silk ADR-0017. Cộng thêm, không đổi luật cũ; `golden-profiles.json` giữ 1.2.0.

- **1.3.0 (2026-12-06):** chủ chỉ đạo UIF-CANON-1 <!-- [2026-12-06 12:52 PM Johnny Chu - Chu Hoàng Anh] UIF-CANON-1 -->; thêm §2c — R-STD-UIF-17…22 cho nghiệp vụ viết thêm (kế toán đầu tiên): khai không dựng, tiền ở sổ app, trường tuỳ biến là `fields`, năng lực mới đề xuất lên chuẩn, cũ được nợ / mới không, phát hành chỉ qua cổng `kiem-uif-ung-dung` của open-silk. Chỉ văn bản: `golden-profiles.json`, schema, vector không đổi (vẫn 1.2.0).

- **1.2.0 (2026-12-06):** chủ duyệt UIF-OS-5 <!-- [2026-12-06 01:41 AM Johnny Chu - Chu Hoàng Anh] UIF-OS-5 -->; `appType.fields` tuỳ chọn (`$defs.itemField`); bộ kiểm thêm ràng buộc chéo enum / values / max; vector. Cộng thêm, không phá app khai 1.0.0 / 1.1.0.

- **1.1.0 (2026-12-06):** chủ duyệt Q-UIF-14…17 <!-- [2026-12-06 12:45 AM Johnny Chu - Chu Hoàng Anh] UIF-OS-4c2 -->; `golden-profiles.json` 1.1.0 thêm `state_labels`; tệp khai app thêm `journey` tuỳ chọn; bộ kiểm thêm kiểm nhãn trạng thái + cảnh báo journey không test; thêm vector. Thay đổi cộng thêm, không phá app khai 1.0.0 (chỉ cảnh báo lệch `golden_version`).

- **1.0.0 (2026-12-05):** chủ duyệt văn bản <!-- [2026-12-05 07:09 PM Johnny Chu - Chu Hoàng Anh] UIF-3 — chủ duyệt văn bản 2026-12-05 -->; nội dung như 0.2.0-draft; `golden-profiles.json` 1.0.0.
- **0.2.0-draft (2026-12-05):** chủ chốt Q-UIF-1…8; §2b bốn nguyên tắc master (R-STD-UIF-13…16); `golden-profiles.json` thêm `keys` mỗi hồ sơ và `link` (vai `DocLink`) mỗi chuyển; tệp khai app thêm `keys`; bộ kiểm thêm phép kiểm định danh / liên kết, tự kiểm 23 ca sai.

- **0.1.0-draft (2026-12-05):** bản đầu từ đề xuất UIF-001 — sáu khái niệm, R-STD-UIF-1..12, sổ 30 năng lực, sáu hồ sơ vàng máy đọc, khuôn `bizcity.item-lifecycle.json`, mức UIF-L0..L3, UIF-AT01..16, `tools/item-lifecycle-check.mjs` (SC-UIF-1..4, `--self-test`). Chưa app nào đạt mức nào.
