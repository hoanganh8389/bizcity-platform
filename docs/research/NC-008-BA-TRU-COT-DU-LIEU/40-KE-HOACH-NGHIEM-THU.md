# NC-008 · 40 — Kế hoạch theo đợt và ma trận nghiệm thu

<!-- [2026-11-28 10:15 PM Johnny Chu - Chu Hoàng Anh] NC-008 W0 — kế hoạch W0–W6 gắn vào phase đang có (open-core PHASE-002 / 003 / 004, Cake PHASE-019, platform PHASE-001); không mở PHASE mới khi chưa chốt. -->

## 0. Luật làm

- **Không mở phase mới.** Mỗi việc gắn vào phase đang có, ghi mã việc đã có hoặc đề xuất mã mới trong phase đó.
- Riêng PHASE-004 của open-core đang ở nhánh `docs/phase-004-core-doc-lap`: **merge tài liệu PHASE-004 trước** (việc W0-3) để kế hoạch có chỗ đứng.
- **R-FLOW ở mọi repo:** nhận việc (CLAIMS) bằng PR chỉ-tài-liệu trước khi code.
  - Trùng phạm vi ⇒ dừng, hỏi.
  - Ở open-ketoan, mọi việc chạm nền phải đợi NT-HT-003 / NT-MH-011 / NT-BH-061 (AUDIT §6 B1).
- **Mỗi đợt ≤ 4 bước, ra một thứ thấy được.** "Xong" = có mã + test chạy thật + bằng chứng. Tài liệu / mockup không phải xong.
- **Đợt chạy song song được** khi không chạm cùng hợp đồng / migration / claim.

## 1. Bảy đợt

| Đợt | Nội dung | Nơi | Gắn vào | Cổng qua đợt |
|---|---|---|---|---|
| **W0** Audit & ADR | (1) NC-008 (bộ này) · (2) chủ chốt Q-NC8-1…10 · (3) merge tài liệu PHASE-004 lên main open-core · (4) ADR-P* đã chốt vào `docs/adr` (platform: P1, P3, P5; core: P2, P4, P6, P7) | platform, core | — | ADR có trạng thái "đã nhận" + ma trận khoảng trống được duyệt |
| **W1** Dọn chuẩn | sửa 6 chỗ tự mâu thuẫn (AUDIT §5.2): một đường feed, 9 vai khoá, `business_documents`, bỏ `tenantId` khỏi phong bì, nghĩa tenant / sổ / pháp nhân, trục `org_unit`. Ra: SPINE 1.3, MASTER-DATA 1.2, EVENT 1.4, DOCUMENT 1.6, **`bizcity_sync@1` 0.1-draft** + vector | platform | PHASE-001 (LD-PLAT-4) + việc mới `NC8-STD-1…5` | `standard-check` + `spine-check` + vector mới ĐẠT; open-ketoan feed hiện tại vẫn qua SC-SPINE-5 |
| **W2** Danh mục ở lõi | `newId(kind)` + vector · `defineAxis` + bảng bản sao sinh tự động · `entity_links` · `data_authority` (chỉ `local`) · `defineValidator` · rút lớp mềm 0103 của Cake (S003-2) · **dời `masterdata/*` + kiểu bảng kế toán ra khỏi lõi** | core | PHASE-004 W2-1…7 + S003-2 + việc mới `S004-DM-1…5` | mỗi app chạy **một mình** được; `kiem-khung`: lõi không tạo bảng nghiệp vụ; MD-01, 02, 04, 05, 07 ĐẠT trên Postgres |
| **W3** Chứng từ | spine gọi `saveVersion` + tăng `version` · UNIQUE `doc_no` · liên kết `pending` · kiểu `LineSnapshot` · loại `catalog.proposal` (quản) · kế toán `defineDocumentType` cho 0158 (phản chiếu) · `core.trace.lookup` | core, ketoan | PHASE-004 W4-3, W4-4 · PHASE-002 S002-5, S002-6 · S003-5 | DOC-01…04 ĐẠT; không đổi số / lịch sử chứng từ kế toán; đầu phiếu mồ côi = 0 |
| **W4** Đồng bộ | `sync_changes` + con trỏ snapshot · `registerSyncFeed` (**rút** từ `sync.service.ts` kế toán) · snapshot + `snapshot_as` · `sync_cursors` · `event_inbox` · phong bì 1.4 · đẩy = tín hiệu · `defineReconciler` (digest có băm, theo vùng) · giao thức chuyển `local → ketoan` | core | PHASE-002 S002-3, S002-4 · PHASE-004 W5-1…4 | SYNC-01…07 ĐẠT kể cả **tiêm lỗi** (crash trước / sau commit / ACK); hai app CSDL riêng |
| **W5** Dùng thật | **Kế toán:** chuyển sang lõi (PHASE-001 S001-6…9, sau B1) + feed qua `registerSyncFeed` + sửa ID trên dây + feed `warehouses`, `item_classes`, `org_units` + phát `partner.changed`. **Cake:** bỏ ba hàng chờ ⇒ outbox lõi; `pos-events` ⇒ phong bì + `event_inbox`; `ext_*` ⇒ `entity_links` (expand → backfill → so khớp → chuyển → bỏ); bật kéo feed. **Kiot:** ADR mới theo `bizcity_sync@1` bằng PHP + `kiot_links` khớp `entity_links` + bộ kiểm hộp đen. **open-setup:** `Bizcity App Instance` (C7) + API đọc danh bạ | ketoan, cake, kiot, setup | open-core PHASE-001 · PHASE-004 W5-5 · PHASE-002 S002-7 · Cake PHASE-019 S019-2, 7, 8 · Kiot PHASE-003 S003-3, 4 · open-setup C7 | E2E-01…03 ĐẠT; không ghi chủ hai nơi; nâng cấp CSDL thật không mất dữ liệu (MIG-01, 02) |
| **W6** Phát hành & vận hành | CI liên repo (tgz thật, không skip CSDL), ma trận phiên bản N / N-1, màn điều hành đồng bộ trong web-shell, số đo (`backlog`, tuổi việc chờ cũ nhất, độ trễ đồng bộ, tỷ lệ xung đột, lệch đối soát), sổ tay (con trỏ hết hạn, chuyển chủ, đổi khoá, sao lưu / khôi phục) | core, mọi app | PHASE-003 · Cake S016-7 / Q5 / Q7 | REL-01, REL-02 ĐẠT; bản phát hành lõi có bằng chứng; mỗi app có bằng chứng riêng |

Thứ tự phụ thuộc:

```text
W0 ─► W1 ─► W2 ─┬─► W4 ─► W5 ─► W6
                └─► W3 ──┘
```

- W2 và W3 song song được.
- W5 phía kế toán chờ B1. Trong lúc chờ, phần Cake và Kiot của W5 vẫn chạy với **kế toán giả** đúng hợp đồng (như PHASE-010 của Cake đang làm).

## 2. Chuẩn cần sửa (W1)

| Chuẩn | Từ → đến | Thay đổi chính |
|---|---|---|
| `bizcity_spine@1` | 1.2 → 1.3 | thêm trục `org_unit`, `warehouse`, `class`; §4.1 trỏ `bizcity_sync@1`; ID trên dây theo ADR-P2 §1; nghĩa `tenant` / `book` / pháp nhân theo NC-007 |
| `bizcity_master_data@1` | 1.1 → 1.2 | `version` số nguyên + `hash`; một đường `/api/v1/sync/:axis`; bản sao không có quyền ghi (R-MD-1 giữ) |
| `bizcity_event@1` | 1.3 → 1.4 | bỏ `tenantId`; thêm `source_instance`, `authority_epoch`, `entity_version`, `schema_version`; `event_inbox` thay `event_consumptions` trong văn bản |
| `bizcity_document@1` | 1.5 → 1.6 | hai chế độ quản / phản chiếu; 9 vai khoá; liên kết `pending`; UNIQUE `doc_no`; snapshot dòng |
| **`bizcity_sync@1`** | mới 0.1-draft | ADR-P5 §1–11 + giao thức chuyển chủ ADR-P3 §3 + vector SC-SYNC-1…7 |
| `bizcity_item_master@1` | sửa đầu tệp | khớp phiên bản đầu tệp với changelog (0.3 / 0.5) |

## 3. Ma trận nghiệm thu (brief §11) ↔ đợt ↔ cách kiểm

Cách kiểm:
- **PG** = test tích hợp trên Postgres thật, `TEST_DATABASE_URL` bắt buộc.
- **V** = vector hợp đồng (TS + PHP).
- **FI** = tiêm lỗi.
- **E2E** = ba app, CSDL riêng.

| ID | Kiểm | Kết quả bắt buộc | Đợt | Repo | Cách |
|---|---|---|---|---|---|
| MD-01 | đổi SKU / tên / barcode | ID và lịch sử giao dịch không đổi; feed phát `entity_version + 1` | W2 | core, ketoan | PG |
| MD-02 | ĐVT 12 → 10 | chứng từ cũ giữ snapshot 12; chứng từ mới dùng tỷ lệ đang hiệu lực | W2–W3 | core, ketoan | PG |
| MD-03 | combo 3+1, tách / trả | giữ `item_id` cấu phần; không tạo item rác — **chờ kế toán PHASE-037 có mã** | W5 | ketoan | PG |
| MD-04 | kho / phân kho sai cây, cây có vòng | bị chặn, lỗi có trường + trace | W2 | ketoan (chủ), core (`defineValidator`) | PG |
| MD-05 | ngừng dùng thực thể đã có giao dịch | lịch sử đọc được; thao tác mới theo luật; feed trả tombstone | W2 | core | PG |
| MD-06 | chuyển `local → ketoan`, chủ cũ ghi sau chuyển | một chủ; sự kiện `epoch` cũ bị cách ly; ánh xạ không mất; huỷ được ở bước 1–4 | W4 | core, cake | PG + FI |
| MD-07 | trùng danh mục giữa hai app đứng riêng | ra **đề xuất** ánh xạ, không tự gộp | W4 | core | PG |
| DOC-01 | vòng đời và quyền | chuyển trái phép bị chặn ở cả REST và MCP | W3 | core | PG |
| DOC-02 | phiên bản, băm, liên kết, cấp số đồng thời | không ghi đè, không trùng số, cùng version khác băm ⇒ 409 | W3 | core | PG (đồng thời) |
| DOC-03 | phản chiếu cùng giao dịch | đầu phiếu mồ côi = 0; trả hàng là liên kết riêng | W3 | core, cake | PG |
| DOC-04 | danh mục đổi + `doc_ref` chưa tới | snapshot cũ nguyên; liên kết `pending` → `resolved` qua đối soát | W3–W4 | core | PG |
| DOC-05 | gửi lại vào intake kế toán | ghi sổ đúng một lần; không vượt khoá kỳ / cổng kiểm chuẩn | W5 | ketoan | PG (đã có phần lớn ở kế toán) |
| SYNC-01 | snapshot khi chủ đang ghi | không mất thay đổi giữa snapshot và con trỏ | W4 | core | PG + FI |
| SYNC-02 | sự kiện trùng / lệch thứ tự / hổng | dedupe; không ghi đè bản mới bằng bản cũ; kéo bù | W4 | core | PG |
| SYNC-03 | crash trước / sau commit / ACK | thử lại an toàn; con trỏ đúng; không áp hai lần | W4 | core | FI |
| SYNC-04 | offline, khởi động lại, con trỏ hết hạn | bắt kịp hoặc snapshot lại; không mất dữ liệu | W4 | core | PG + FI |
| SYNC-05 | cùng version khác băm; `epoch` cũ | xung đột / cách ly; không ghi đè | W4 | core | PG + V |
| SYNC-06 | sai workspace / tenant / khoá | từ chối; không rò dữ liệu qua API / đệm / feed / trace | W4 | core | PG |
| SYNC-07 | đối soát lệch ID / băm | phát hiện, khoanh vùng xuống từng dòng, sửa có kiểm toán | W4 | core | PG |
| **SYNC-08** (thêm) | giao dịch dài commit muộn hơn giao dịch sau | dòng của giao dịch muộn **vẫn được trả** (AUDIT §5.3) | W4 | core | PG (hai kết nối) |
| E2E-01 | Cake → Kiot → Kế toán, sữa 900 g, 2 thùng = 24 hộp | cùng `item_id` / `doc_ref`; đúng số lượng; trace đủ; ghi sổ một lần; đổi quy đổi sau đó không làm 24 thành 20 | W5 | ba app | E2E |
| E2E-02 | cài ba app theo thứ tự khác nhau | chạy riêng được và nối được; không mất ID | W5 | ba app | E2E |
| E2E-03 | nhiều tenant / chi nhánh / sổ | cô lập đúng; điều chuyển không ghi sổ hai lần | W5 | ketoan, kiot | E2E |
| MIG-01 | cài mới + nâng cấp CSDL cũ trên Postgres thật | lược đồ chuẩn; sổ / số dư / kiểm toán / tham chiếu bảo toàn | W5 | ketoan, cake | PG |
| MIG-02 | migration bị ngắt giữa chừng | chạy tiếp / sửa được theo sổ tay | W5 | core | FI |
| REL-01 | cài bản phát hành lõi (tgz) vào các app | build / typecheck / test / kiểm chuẩn đều ĐẠT; **không skip CSDL** | W6 | core + app | CI |
| REL-02 | ranh giới phụ thuộc và SQL | lõi không import app; không đọc CSDL chéo; không ghi sổ cái ngoài kernel | W6 | core | tĩnh (`kiem-khung`) |

**Mỗi kết quả nghiệm thu phải lưu:**
- commit SHA, lệnh, môi trường;
- số pass / fail / skip;
- log bằng chứng.

Không dùng điểm tự chấm thay cho nghiệm thu.

## 4. Việc ngay sau khi chủ chốt

1. Merge tài liệu PHASE-004 vào main open-core.
2. Thêm `S004-DM-1…5`, `S004-DB-1…4` vào checklist của PHASE-004.
3. Thêm `NC8-STD-1…5` vào platform PHASE-001.
4. Cho mỗi ADR-P* đã chốt: chuyển vào `docs/adr` của repo đúng chỗ, đổi trạng thái "đã nhận".
5. Mở claim W1 ở bizcity-platform. W1 chỉ đụng tài liệu chuẩn + vector, không đụng app.

## 5. Chia việc ở open-core (2026-11-29)

<!-- [2026-11-29 12:29 AM Johnny Chu - Chu Hoàng Anh] NC-008 — chủ: một phiên làm ranh giới / tương thích open-ketoan, một phiên chuẩn hoá ba trụ cột; phân định bằng LANES. -->

- open-core chia **hai lane** theo [`docs/phases/LANES.md`](https://github.com/hoanganh8389/open-core/blob/main/docs/phases/LANES.md):
  - lane **R**: ranh giới + tương thích open-ketoan;
  - lane **T**: ba trụ cột của NC-008 này.
- Giữ chỗ việc và giữ số ở `docs/phases/CLAIMS.md`.
- **Mã việc ở open-core:**
  - `S004-DM-*` = Danh mục;
  - `S004-CT-*` = Chứng từ;
  - `S004-DB-*` + `S004-W5-*` = Đồng bộ.
- **Số đợt:** open-core dùng số đợt của PHASE-004, không dùng số đợt của tài liệu này. Đợt đồng bộ ở đây là W4; ở PHASE-004 là W5.
- **Ba nghĩa không được trộn:**
  - `MD-1…MD-5` (một chữ số) là **bất biến** của ADR-0001 open-core;
  - `MD-01…MD-07` (hai chữ số, §3) là **ca nghiệm thu**;
  - `S004-DM-n` là **việc**.
