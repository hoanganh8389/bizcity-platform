# NC-008 · 30 — ADR đề xuất (chờ chủ chốt)

<!-- [2026-11-28 10:15 PM Johnny Chu - Chu Hoàng Anh] NC-008 W0 — 7 ADR đề xuất cho ba trụ; trạng thái "đề xuất" tới khi chủ chốt Q-NC8-1…10 (README §5). Khi chốt: ADR cấp hệ vào bizcity-platform docs/adr (ADR-0002…), ADR lõi vào open-core docs/adr. -->

Mỗi ADR gồm: **Bối cảnh · Quyết định đề xuất · Phương án bị loại · Hệ quả · Câu hỏi**.

Nơi lưu khi được duyệt:
- **P1, P3, P5:** ADR cấp hệ ở bizcity-platform, vì chúng đổi chuẩn.
- **P2, P4, P6, P7:** ADR lõi ở open-core.

---

## ADR-P1 — Ranh giới: lõi giữ cơ chế, app giữ dữ liệu

**Bối cảnh:**
- Sơ đồ 1 của chủ và R-CHAIN-0 nói cùng một điều.
- Lõi hiện **rò** theo cả hai chiều:
  - lõi khai kiểu ~50 bảng kế toán (`db/types.ts:2021-2125`) và truy vấn bảng kế toán (`masterdata/*`);
  - Cake tự viết outbox, máy action, lớp mềm, kho tệp.

**Quyết định đề xuất:**
1. **Lõi sở hữu cơ chế và bảng cơ chế**, gồm:
   - định danh, mã có phiên bản, ánh xạ;
   - sổ ghi chủ dữ liệu, feed, con trỏ, sổ nhận, đối soát;
   - chứng từ, quy trình, kiểm toán, meta.
2. **Lõi không có bảng nghiệp vụ.** Hàng, ĐVT, đối tác, cây tổ chức, kho, lô, sổ cái thuộc app chủ.
3. **App bản sao** giữ bảng bản sao. Bảng này do lõi **sinh** từ `defineAxis`, nên mọi app có cùng hình.
4. **Gói:** giữ hai gói `@bizcity/contracts` + `@bizcity/platform`.
   - Năng lực mới đặt trong thư mục `src/masterdata/`, `src/core/documents/`, `src/sync/` với export công khai riêng.
   - **Chưa tách** `@bizcity/master-data` / `documents` / `sync`. Chỉ tách khi API công khai ổn định qua ≥ 2 bản phát hành và có ≥ 2 app dùng (R-PLAT-3).
5. **Chiều phụ thuộc:**
   - `contracts` ← `platform` ← app;
   - sync không import danh mục hay chứng từ; danh mục và chứng từ **đăng ký** feed và handler vào sync qua cổng (`registerSyncFeed`, `registerInboxHandler`).

**Phương án bị loại:**
- *Ba gói mới ngay:* API chưa ổn định, dễ vòng phụ thuộc, tăng chi phí phát hành lockstep (NC-003 Q-CORE).
- *Lõi có bảng danh mục chung kiểu Odoo `product.product`:* trái R-CHAIN-0, R-PLAT-3; biến lõi thành ERP nguyên khối.

**Hệ quả:**
- `masterdata/*` và kiểu bảng kế toán rời lõi (PHASE-004 W2, đang có trên nhánh).
- Thêm luật kiểm `kiem-khung`: lõi không có migration tạo bảng tên `items|partners|branches|warehouses|…`.

---

## ADR-P2 — Danh mục chung và định danh bất biến

**Bối cảnh:**
- Brief §3.1 liệt kê 16 danh mục.
- Kế toán đã có mô hình ID / mã / phân loại tách ba (ADR-0017, 0018 của kế toán).
- Cake sinh ULID riêng; Kiot dùng số tự tăng.

**Quyết định đề xuất:**
1. **ID trên dây theo trục:**

   | Trục | Khoá |
   |---|---|
   | hàng | `item_id` ULID |
   | đối tác, chi nhánh, kho, nút tổ chức | **`code`** (có phiên bản) + `uid` ổn định |
   | khách | `contact_id` ULID |
   | chứng từ | `doc_ref` |

   **ID vật lý (bigint) không bao giờ lên dây.** Feed kế toán phải sửa (Q-NC8-7).
2. **Một bộ sinh ID** ở lõi: `newId(kind)` → ULID, có vector kiểm cho TS và PHP. Cake bỏ `newUlid()` riêng.
3. **Biến thể = `item_id`**, nối với hàng cha qua `parent_item_id`. **Không** có `variant_id`.
4. **Thương hiệu = `class{kind:'brand'}`**. **Không** có `brand_id`.
5. **Phân kho = kho con.** `location` / bin là khái niệm khác, chưa làm.
6. **Combo = `combo_id` + `combo_version`**, khác `item_id` (ADR-0035 của kế toán). Chỉ vào lõi khi kế toán có mã.
7. **Lô = `LotRef`** (tham chiếu). Inventory Engine sinh lô.
8. **Không tự gộp** theo tên hoặc barcode.
   - Gộp hay tách là một **thao tác của chủ** có phê duyệt, ghi `merged_into` + `entity_links` từ ID cũ sang ID mới.
   - Lịch sử chứng từ giữ ID cũ.
9. **Phiên bản thực thể:**
   - `entity_version` là số nguyên, tăng một ở chủ mỗi lần đổi;
   - `content_hash` là băm nội dung chuẩn hoá (JSON sắp khoá, số thập phân dạng chuỗi, bỏ trường máy);
   - hiệu lực nghiệp vụ (`valid_from/to`) tách khỏi thời điểm ghi (`recorded_at`).
10. **Snapshot trên dòng chứng từ** gồm `{item_id, code_at, name_at, uom, ratio, item_version}`. Không tính lại quá khứ theo danh mục mới.

**Phương án bị loại:**
- *Mã (SKU) làm khoá:* mã đổi được, ADR-0017 đã bác.
- *UUID ngẫu nhiên:* không sắp theo thời gian, khó đọc khi điều tra.
- *`version` = epoch ms:* không đơn điệu khi hai lần sửa cùng mili-giây hoặc khi đồng hồ lùi; không bắt được "cùng version khác nội dung".

**Hệ quả:**
- Đổi MASTER-DATA 1.2 (`version` số nguyên + `hash`).
- Thêm vector `newId` + `content_hash` (TS và PHP phải ra cùng băm).

---

## ADR-P3 — Chủ dữ liệu: R-CHAIN-0 cố định, chuyển giao có "đời" chỉ ở cạnh `local → ketoan`

**Bối cảnh:**
- Brief §3.4 muốn sổ ghi chủ theo `(workspace, entity_type, scope)`, có epoch, chặn chủ cũ (fencing), chuyển giao.
- NC-007 đã chốt: kế toán là chủ cấu trúc doanh nghiệp, đồng bộ một chiều, app gửi đề xuất.
- NC-007 cũng chốt: danh mục cục bộ **thành bản sao chỉ đọc sau một lần đối chiếu**.
  - Cạnh chuyển giao này **đã có trong luật** nhưng chưa có giao thức.

**Quyết định đề xuất:**
1. **Mặc định:**
   - chuỗi có kế toán ⇒ chủ trục danh mục / tổ chức / đối tác = kế toán;
   - Cake là chủ khách / lượt chạm; Kiot là chủ giao dịch bán lẻ;
   - **không** có chủ "linh hoạt" theo phạm vi.
2. **Bảng `data_authority`** ở **mỗi app**, không đặt ở máy chủ trung tâm:

   ```text
   axis · scope(tenant) · owner_instance · epoch · state(local|transferring|replica) · since · history[]
   ```

   - App đứng riêng: `state = local`, `owner_instance` = chính nó, `epoch = 1`.
3. **Giao thức chuyển `local → ketoan`** (một lần cho mỗi trục và mỗi tenant):
   1. **Bắt tay:** kiểm workspace / tenant, khoá, phiên bản chuẩn.
   2. **Đóng băng ghi** trục đó ở app (`state = transferring`). Cổng ghi trả 423 `AXIS_TRANSFERRING`.
   3. **Xả outbox** của trục; chụp mốc.
   4. **Đối chiếu:**
      - app gửi danh sách hàng cục bộ;
      - kế toán trả **đề xuất ánh xạ**: khớp theo mã / barcode chỉ là **gợi ý**, không tự gộp;
      - người có quyền **duyệt** từng nhóm.
   5. Kế toán cấp `item_id` / mã cho phần còn thiếu ⇒ app ghi `entity_links(local → canonical)`.
   6. **Tăng `epoch`** lên 2, đặt `owner_instance = ketoan`, `state = replica`. Snapshot từ feed kế toán.
   7. **Chặn chủ cũ:**
      - mọi sự kiện, đề xuất mang `authority_epoch < 2` của trục đó bị cách ly;
      - cổng ghi của app chỉ còn đề xuất.
   - **Huỷ được** ở bước 1–4: mở băng, giữ `local`.
   - **Sau bước 6** chỉ sửa tiến (forward repair), có kiểm toán.
4. **Mất mạng:** bản sao đọc bản đã có. Sửa trên app = **đề xuất xếp hàng**. **Không tự đề bạt** bản sao thành chủ.
5. **Chiều ngược `ketoan → local`** (tách chuỗi): **không hỗ trợ** trong đợt này. Cần ADR riêng.

**Phương án bị loại:**
- *Chủ linh hoạt theo `(workspace, axis, scope)` có bầu chọn hoặc lease:* cần đồng thuận phân tán, dễ split-brain, trái R-CHAIN-0.
  - Giữ lại làm hướng mở nếu chủ chọn ② ở Q-NC8-1.
- *Sổ chủ trung tâm ở open-setup:* đặt open-setup lên đường ghi, trái nguyên tắc standalone.

**Hệ quả:**
- Viết lại NC-007 R-CAT-3 thành giao thức.
- Phong bì sự kiện thêm `authority_epoch`.
- Bộ kiểm MD-06.

---

## ADR-P4 — Chứng từ: hai chế độ quản / phản chiếu, nối phiên bản, tham chiếu chờ

**Bối cảnh:**
- Lõi đã có hai chế độ (S003-14b), nhưng chuẩn DOCUMENT 1.5 không nói.
- `saveVersion` không được spine gọi.
- `doc_no` không duy nhất.
- Vai liên kết lệch giữa chuẩn, schema và NC-007.

**Quyết định đề xuất:**
1. **Đưa vào DOCUMENT 1.6:**
   - **Quản (managed):** lõi giữ vòng đời và số; app viết guard và hiệu ứng phụ idempotent.
   - **Phản chiếu (mirror):** app giữ trạng thái; lõi giữ đầu phiếu + hoạt động **cùng giao dịch**.
     - Mã lõi buộc cùng giao dịch bằng cách nhận `tx` bắt buộc.
     - Thêm bộ kiểm "đầu phiếu mồ côi" (DOC-03).
   - **Cấm** một loại chứng từ vừa quản vừa phản chiếu.
2. **Danh sách chế độ theo loại** (đề xuất, chốt từng loại khi chuyển):

   | Loại | Chế độ | Lý do |
   |---|---|---|
   | `cake.order_request` | phản chiếu | trạng thái do cửa hàng đẩy về |
   | chứng từ kế toán (0158) | phản chiếu | trigger từ bảng nguồn |
   | `catalog.proposal` | **quản** | mới, không có bảng nguồn |
   | chứng từ Kiot | phản chiếu | sổ bán lẻ là nguồn |

3. **Nối phiên bản:**
   - `transition`, `update`, `mirror` gọi `saveVersion`; băm đổi ⇒ `version + 1` trên đầu phiếu;
   - cùng `version` khác băm ⇒ 409 `VERSION_CONTENT_MISMATCH` (đã có trong chuẩn).
4. **UNIQUE `(tenant, doc_type, doc_no)`** khi `doc_no` khác rỗng. Trùng ⇒ cấp lại số.
5. **Khoá 9 vai liên kết:** source, reverses, replaces, settles, attachesTo, ledger, applies, uses, adjusts.
   - NC-007 sửa `supersedes` → `replaces`, `attachment` → `attachesTo`.
   - Tên bảng đầu phiếu là **`business_documents`**.
6. **Tham chiếu chờ:**
   - `document_links` thêm `state pending|resolved` + `resolved_at`;
   - liên kết tới `doc_ref` của app khác chưa đồng bộ được phép ghi `pending`;
   - đối soát chạy lại; **không giả vờ đã hợp lệ**.
7. **Ranh giới sổ cái:**
   - hoàn tất ≠ đã ghi sổ;
   - chứng từ đi vào sổ cái **chỉ qua cửa intake của kế toán** (`bizcity_ledger_intake@1`), idempotent `doc_key@version`;
   - lõi **không** có `defineLedger` cho tới khi có sổ thứ hai thật (Kiot), theo NC-006 R-LG-5.
8. **Trả hàng sau giao** = chứng từ trả riêng, liên kết `reverses` / `source` với đơn gốc. Không đổi đơn đã hoàn tất thành huỷ (khớp S003-14b).

**Phương án bị loại:** *bắt mọi loại chứng từ thành quản ngay* — phá chứng từ kế toán đang chạy bằng trigger.

---

## ADR-P5 — Đồng bộ trên dây: một đường feed, nhật ký thay đổi có mốc an toàn, sổ nhận, đối soát băm

**Bối cảnh:**
- Có ba đường feed (AUDIT §5.2).
- Con trỏ `updated_at` có thể sót dòng (AUDIT §5.3).
- Không có sổ nhận, không có con trỏ phía nhận.
- Digest không có băm.

**Quyết định đề xuất — chuẩn mới `bizcity_sync@1`:**
1. **Một đường:**
   - `GET /api/v1/sync/:axis?since=<cursor>&limit=` và `GET /api/v1/sync/:axis/digest?scope=&range=`;
   - hai tên kia là bí danh một bản phát hành, rồi bỏ.
2. **Nhật ký thay đổi ở chủ:**

   ```text
   sync_changes(seq bigserial, axis, tenant, entity_id, entity_version, op, xid xid8, at)
   ```

   - ghi bằng trigger cùng giao dịch với dòng nghiệp vụ;
   - `xid = pg_current_xact_id()`;
   - trong một trang, dòng trả về sắp theo `seq`.
3. **Con trỏ mang snapshot giao dịch, không mang mốc thời gian hay `seq`:**
   - mỗi lần đọc, máy chủ chụp `pg_current_snapshot()` và mã hoá nó vào con trỏ trả về (kèm `seq` cuối để phân trang trong cùng một snapshot);
   - lần đọc sau trả các dòng **chưa thấy** trong snapshot cũ: `NOT pg_visible_in_snapshot(xid, <snapshot cũ>)`, chỉ mục trên `xid`;
   - một giao dịch còn mở lúc đọc trước (dù `seq` của nó nhỏ hơn) sẽ được trả ở lần đọc sau khi nó commit. **Không có cách nào con trỏ nhảy qua dòng commit muộn.**
   - Lọc kiểu "`seq` > con trỏ" hay "`xid` < xmin hiện tại" đều **không đủ**: một giao dịch đã commit với `seq` lớn hơn có thể được trả trước một giao dịch còn mở có `seq` nhỏ hơn.
   - con trỏ là chuỗi mờ (base64url). Danh sách giao dịch đang mở trong snapshot thường ngắn; nếu dài quá trần (ví dụ 1 000 xid) thì máy chủ chờ rồi chụp lại.
   - Đổi lại, phải chịu một điều kiện: `xid` chỉ so được trong cùng một cụm Postgres. Khôi phục từ bản sao lưu hay đổi cụm ⇒ mọi con trỏ cũ trả 410 ⇒ snapshot lại.
4. **Snapshot:**
   - `since` rỗng ⇒ trả trang danh mục hiện hành theo `(entity_id)`;
   - trang đầu chụp snapshot giao dịch và mang nó trong con trỏ phân trang; trang cuối trả `meta.snapshot_as` = con trỏ feed chứa đúng snapshot đó;
   - các trang sau đọc dữ liệu **hiện hành** (không giữ giao dịch mở nhiều phút), nên có dòng mới hơn snapshot. Không sai, vì:
     - xong snapshot, người nhận kéo feed **từ `snapshot_as`** ⇒ mọi thay đổi sau lúc chụp sẽ đến lại;
     - người nhận áp theo `entity_version` (bỏ bản cũ hơn bản đang giữ), nên đến hai lần hay đến lệch thứ tự đều hội tụ về bản mới nhất.
5. **Giữ nhật ký:** mặc định 30 ngày.
   - Con trỏ cũ hơn mốc giữ ⇒ 410 `CURSOR_EXPIRED` ⇒ snapshot lại.
   - Xoá là **tombstone** (`op = delete|archive`), không biến mất.
6. **Phía nhận:**
   - `sync_cursors(peer_instance, axis, cursor, snapshot_as, last_ok_at, state)`;
   - **áp dữ liệu + ghi con trỏ cùng giao dịch**;
   - không đẩy con trỏ qua dòng lỗi: dòng lỗi vào cách ly, con trỏ dừng ở trước nó.
7. **Đẩy chỉ là tín hiệu:**
   - webhook `bizcity.sync.changed{axis, seq}` báo có thay đổi;
   - người nhận **kéo** để lấy dữ liệu;
   - mất đẩy không mất dữ liệu.
8. **Sổ nhận** `event_inbox(source_instance, event_id, body_hash, received_at, state)`:
   - cùng `event_id` + cùng băm ⇒ bỏ qua;
   - cùng `event_id` + **khác băm** ⇒ cách ly;
   - áp + ghi sổ nhận cùng giao dịch, **ACK sau commit**;
   - dùng cho sự kiện, sự kiện cửa hàng của Cake và chứng từ đến.
9. **Phong bì `bizcity_event@1` 1.4:**
   - thêm `source_instance`, `authority_epoch`, `entity_version`, `schema_version`;
   - **bỏ `tenantId`**, chỉ dùng `tenant` slug (spine);
   - không tin `source_app` tự khai: nguồn suy từ khoá HMAC của cặp instance (Q-DD-1).
10. **Xung đột** (bảng brief §5.4 giữ nguyên):
    - sự kiện cũ (`entity_version ≤` bản đang giữ) ⇒ bỏ, ghi vết;
    - nhảy version ⇒ giữ, kéo bù;
    - cùng version khác băm ⇒ xung đột, cách ly;
    - `epoch` cũ ⇒ cách ly;
    - sai workspace / tenant / khoá ⇒ từ chối.
11. **Đối soát:**
    - digest `{id, version, hash}` theo vùng; trước hết so **đếm + băm gộp theo vùng** (theo tiền tố `entity_id`), lệch mới đi xuống từng dòng;
    - sửa bằng kéo lại hoặc snapshot vùng, có kiểm toán, **không SQL tay** sang CSDL app khác;
    - **chỉ báo "đồng bộ xong"** khi con trỏ và digest cùng mốc khớp.
12. **Truyền tải:**
    - MVP là Postgres + REST + webhook;
    - NATS JetStream là adapter tuỳ chọn (NC-002 Q-OC-3);
    - Redis không là nguồn sự thật.

**Phương án bị loại:**
- *`updated_at` + cửa sổ lùi cố định:* đơn giản nhưng vẫn có xác suất sót khi giao dịch dài hơn cửa sổ.
- *Logical replication / Debezium:* chép CSDL chéo app (trái R-CANON-13), nặng vận hành.
- *Đảm bảo chính xác-một-lần ở truyền tải:* không cần; ít-nhất-một-lần + áp idempotent là đủ.

**Hệ quả:**
- MASTER-DATA 1.2 trỏ sang `bizcity_sync@1`.
- Kế toán thêm trigger `sync_changes`; giữ đường `updated_at` song song một bản phát hành.
- Kiot hiện thực bằng PHP theo cùng vector.

---

## ADR-P6 — Một bảng ánh xạ `entity_links`

**Bối cảnh:** có ba kiểu ánh xạ, mỗi app một kiểu:
- Cake: cột `ext_*` trên từng bảng + `contact_links`;
- Kiot: `kiot_links`;
- OKT / open-pos: `tgs_catalog_*`.

**Quyết định đề xuất:**

```text
entity_links(tenant, entity_type, local_id, peer_instance, remote_id, remote_code, link_kind(canonical|alias|merged_from|proposal),
             valid_from, valid_to, created_by, evidence_ref)   -- chỉ thêm; đổi = đóng valid_to + thêm dòng
```

- Khuôn theo `kiot_links` (ADR-0010 của Kiot). Đây là mô hình tổng quát nhất.
- Cake dời cột `ext_*` và `contact_links` sang bảng này qua expand → backfill → so khớp → chuyển → bỏ.
- Trạng thái đẩy (`push_status`) **không** nằm ở bảng ánh xạ. Nó nằm ở chứng từ `catalog.proposal` (ADR-P4).

**Phương án bị loại:** *cột `ext_*` trên mỗi bảng* — mỗi trục mới phải thêm sáu cột, không giữ được lịch sử.

---

## ADR-P7 — Nâng cấp và phát hành

**Quyết định đề xuất:**
1. **Expand → backfill (idempotent, theo lô, có điểm dừng) → so khớp (đếm + digest + số dư) → chuyển qua cờ → bỏ cũ.**
   - Không ghi chủ hai nơi.
2. **Migration lõi đi theo gói**, đánh dấu nguồn (`schema_migrations.source`).
   - Không sửa tệp đã phát hành.
   - Kiểm cả cài mới lẫn nâng cấp từ CSDL cũ.
3. **CI liên repo:**
   - cài **tgz thật** vào Cake / kế toán (`ma-tran-app.mjs --chay-that`);
   - test CSDL **không được bỏ qua âm thầm**: thiếu `TEST_DATABASE_URL` ở CI ⇒ đỏ;
   - ghim phiên bản bộ kiểm.
4. **Phiên bản tương thích:** chuẩn N / N-1 cho phong bì và feed. App khai `contracts` trong manifest; bắt tay kiểm phiên bản.
5. **Kế toán:** chuyển sang lõi **sau khi** NT-HT-003, NT-MH-011, NT-BH-061 trả claim hoặc có PR khoá thiết kế.
   - Không vượt R-FLOW.
   - Không đổi lịch sử sổ.
