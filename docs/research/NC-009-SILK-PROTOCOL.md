# NC-009 — Silk Protocol: mười hai nhóm hợp đồng giữa các OpenSilk Node

<!-- [2026-11-30 08:18 PM Johnny Chu - Chu Hoàng Anh] NC-009 — chủ (2026-11-30): ba hình "mười hai contract / kiến trúc giao tiếp giữa các OpenSilk Node / Master Data và Data Authority" + "xem tài liệu đã mô tả mười hai nhóm hợp đồng cần chuẩn hoá… ghi nhớ kiến trúc này và phân tích tiếp trong tài liệu". Đợt này: đối chiếu chuẩn + mã ở HEAD, chỉ ra khoảng trống, câu hỏi cho chủ. KHÔNG mã, KHÔNG đổi chuẩn. -->

> **Loại:** nghiên cứu (đối chiếu) · **Trạng thái:** **đã chốt** <!-- [2026-11-30 08:24 PM Johnny Chu - Chu Hoàng Anh] NC-009 — chủ: "theo đề xuất và làm" --> — chủ chốt Q-SP-1…5 theo đề xuất ngày 2026-11-30 (§6)
> **Bằng chứng đọc tại:** bizcity-platform `main` @ `d559874` · open-silk `main` @ `63782c3` (gồm S002-4a #123, ADR-0003 #125, S002-4b #128 #130) · bizcity-open-setup `main` @ `e131b59`
> **Đứng trên:** canon R-CANON-13 (mỗi app một CSDL), R-CANON-18 · [NC-004](NC-004-TRU-COT-XUYEN-DOANH-NGHIEP.md) · [NC-008](NC-008-BA-TRU-COT-DU-LIEU/README.md) · open-silk [ADR-0002](https://github.com/hoanganh8389/open-silk/blob/main/docs/adr/ADR-0002-ba-lop-danh-muc.md), [ADR-0003](https://github.com/hoanganh8389/open-silk/blob/main/docs/adr/ADR-0003-dong-bo-giao-nhan.md), [ADR-0008](https://github.com/hoanganh8389/open-silk/blob/main/docs/adr/ADR-0008-dinh-danh-on-dinh.md)
> Ký hiệu trạng thái: `D` chỉ tài liệu · `C` có mã · `T` có test · `R` test đã chạy có kết quả · `—` chưa có.

## 0. Một câu

**Mỗi app là một OpenSilk Node có CSDL, inbox và outbox của riêng mình; các node hiểu nhau nhờ mười hai nhóm hợp đồng (Silk Protocol) chạy trên PostgreSQL + REST + Outbox / Inbox — không có dịch vụ trung tâm, không đọc CSDL của nhau.**

## 1. Kiến trúc (chủ chốt, ghi lại nguyên ý)

```text
 Open-Cake      Open-Kiot      Open-HRM      Open-Kế Toán      Open-MRP      Custom App
 [OpenSilk Node · Inbox · Outbox · Own Database]   × mỗi app
        │              │             │              │               │             │
        └──────────────┴─────────────┴──── SILK PROTOCOL ───────────┴─────────────┘
           Node Identity · Discovery · Trust & Security · Master Data · Data Authority · Document
           Event Envelope · Delivery & ACK · Synchronization · Reconciliation · Versioning · Traceability
                                PostgreSQL + REST API + Outbox / Inbox
```

- **Silk Protocol là lớp chuẩn logic**, không phải một dịch vụ chạy. Hiện thực nằm trong từng node (open-silk cho app TypeScript; app PHP / khác qua bộ kiểm hộp đen).
- Đường nối giữa hai node chỉ có khi đã được cấp quyền (ghép cặp); không bắt buộc mọi node nối với mọi node.
- **Nguyên tắc dữ liệu chủ (chủ chốt 2026-11-30):**
  1. Mỗi đối tượng nghiệp vụ có **định danh xuyên suốt** và **nguồn dữ liệu chủ rõ ràng**.
  2. **Khi chưa kết nối**, mỗi app làm chủ danh mục của chính mình.
  3. **Khi kết nối**, phải có cơ chế **ánh xạ, đối soát và chuyển quyền sở hữu có kiểm soát**.
  4. **Nguồn chủ không cố định** là Kế toán cho mọi loại dữ liệu: xác định theo **Workspace × trục dữ liệu × phạm vi tổ chức**.

## 2. Mười hai nhóm hợp đồng — đối chiếu với chuẩn và mã

| # | Hợp đồng | Câu hỏi | Chuẩn đang có (bizcity-platform) | Mã open-silk `63782c3` | TT | Khoảng trống | Mã việc |
|---|---|---|---|---|---|---|---|
| 1 | **Node Identity** | Tôi là ai? | SITE-PROVISIONING 1.0.0 (cấp site), MULTISITE 1.0.0 (`site` / `tenant`), SPINE 1.2 (`site` slug), `bizcity.app.json` (`id` của **app**, không phải của bản cài) | không có khái niệm "bản cài này" ở lõi: `registerPeer` nhận `from` do app tự truyền (`core/peer-delivery.ts`); `data_authority.owner_instance` là chuỗi app tự đặt (`core/master-data.ts`) | D | thiếu **mã bản cài ổn định** (instance id), nơi cấp (open-setup `Bizcity App Instance` — mới là ý định ở `AGENTS.md:14`, 0 dòng mã), nơi lõi đọc ra | **mới** — đề xuất S002-0 (§5) · open-setup C7 |
| 2 | **Discovery** | Tôi có năng lực gì? | APP-SKELETON 1.1.0 (`bizcity.app.json`: `contracts[]`, `axes.owns/uses`), MODULE 1.6.0-draft (`events.emits/subscribes`), ERRORS `CAPABILITY_MISSING` | `core.meta.about` (`core/about.ts`) chỉ trả tên + phiên bản app và phiên bản OpenSilk | C (một phần) | chưa có điểm đọc **có xác thực** cho node khác: hợp đồng + phiên bản hỗ trợ, loại sự kiện phát / nhận, trục làm chủ / dùng, điểm nhận | **mới** — đề xuất trong SYNC 0.2 (§5) |
| 3 | **Trust & Security** | Ai được kết nối với tôi? | SECURITY 1.0.0, SECRETS 1.0.0, IDENTITY 1.1.0 (người dùng), **SYNC 0.1 §4** (HMAC theo cặp bản cài, `Bizcity-Key-Id`, cửa sổ 300 giây, thu hồi), PHASE-002 Q-DD-1 | **ký** có (`sync-wire.signHmac`, #130); **kiểm chữ ký phía nhận chưa có** (`timingSafeEqual` chỉ ở mật khẩu); cất khoá: `tenant_secrets` (`core/secrets.ts`) | C (ký) · — (kiểm) | điểm nhận + kiểm chữ ký + danh bạ peer được phép; cấp / xoay / thu hồi khoá ở open-setup | S002-4c · open-setup C7 |
| 4 | **Master Data Identity** | Có đang nói về cùng một đối tượng? | SPINE 1.2.0 (bản chuẩn), MASTER-DATA 1.1.0, ITEM-MASTER 0.3.0-draft; open-silk ADR-0008 (ULID cho hàng / khách / chứng từ; mã + ngày cho đối tác / chi nhánh / kho / nút tổ chức) | `newId` ULID + vector, `entity_links` (0007), `resolveCodeAt` + vector `wireRef` (`contracts/src/identity-authority.ts`, `contracts/vectors/identity-authority.vectors.json`, #116) | C, T, R | trục **nhân viên**, **định mức sản xuất** chưa có trong spine (§3) | S004-DM-4 · §6 Q-SP-2 |
| 5 | **Data Authority** | Ai có quyền sửa dữ liệu gốc? | MASTER-DATA 1.1.0; open-silk ADR-0001 D4, ADR-0002; NC-008 ADR-P3 §3 (chuyển chủ có epoch) | `data_authority (tenant_id, axis, owner_instance, epoch, state local/transferring/replica)` + `assertWritable`; `decideLocalWrite`, `decideIncomingChange` | C, T, R (chỉ chế độ `local`) | **giao thức chuyển chủ chưa có mã**; khoá chính `(tenant, axis)` chưa có **phạm vi tổ chức** (§4) | S004-DB-4, S007-T-11 · §6 Q-SP-3 |
| 6 | **Document** | Chứng từ có cấu trúc và vòng đời thế nào? | DOCUMENT 1.5.0-draft, LINEAGE 0.4.0-draft, WORKFLOW 0.1.0-draft | bốn bảng chứng từ, cấp số, phiên bản chỉ thêm, `document_links`, workflow YAML (`core/document-spine.ts`, `core/documents.ts`) | C, T, R | liên kết `pending` qua bản cài; UNIQUE số; chứng từ phản chiếu ở node nhận | S004-CT-1…5 |
| 7 | **Event Envelope** | Gửi dữ liệu theo định dạng nào? | EVENT 1.3.0-draft (trong một node) · **SYNC 0.1 `SyncEvent`** (giữa các node: `tenant` slug, `source.instance`, `entity`, `authorityEpoch`, `docRef`) | `EventEnvelope` (`core/events.ts`), `SyncEvent` (`core/sync-wire.ts`) | C, T, R | EVENT 1.4 chưa phát hành (hai phong bì song song); `entity` / `authorityEpoch` / `docRef` chưa được điền khi phát | NC8-STD (EVENT 1.4) · S002-4c |
| 8 | **Delivery & ACK** | Gửi, nhận, xác nhận, thử lại thế nào? | **SYNC 0.1** R-STD-SYNC-1…11, vector SC-SYNC-1…4 | gửi: nhận – gửi – chốt (#128), webhook dùng chung (#130); **nhận: chưa có** | C, T, R (gửi) · — (nhận) | sổ nhận, điểm nhận, biên nhận nghiệp vụ, đệm / cách ly | S002-4c, 4d, 4e |
| 9 | **Synchronization** | Đồng bộ ban đầu và thay đổi thế nào? | SPINE §4.1 + `schema/spine/sync.schema.json` (changefeed, `since`, `as_of`) · NC-008 ADR-P5 §1–7 (nhật ký thay đổi, con trỏ snapshot `xid`) | **0 dòng** (`registerSyncFeed`, `sync_changes`, `sync_cursors`: không tìm thấy); feed chỉ có ở open-ketoan `modules/sync` | D | toàn bộ phía lõi | S002-3 = S004-W5-3, S004-DB-1…3 |
| 10 | **Reconciliation** | Làm sao biết dữ liệu đã khớp? | `sync.schema.json` (`digest`), NC-008 ADR-P5 §11 | **0 dòng** (`defineReconciler`: không tìm thấy) | D | digest có băm theo vùng, khoanh tới dòng, sửa có kiểm toán | S004-W5-4 |
| 11 | **Version & Compatibility** | Các phiên bản có hiểu nhau không? | RELEASE 1.0.0, CONFORMANCE-REPORT 1.1.0, EVENT STD-EVT-4 (đổi khuôn ⇒ tăng `version`, phát song song), SYNC §6 (`SYNC_SCHEMA_UNSUPPORTED`) | phiên bản gói thống nhất (R-CORE-1), ma trận app (`tools/ma-tran-app.mjs`); **không có thương lượng phiên bản giữa node** | C (trong một repo) · — (giữa node) | node khai `contract@major` + dải `version` loại sự kiện nhận được; bên gửi kiểm trước khi gửi; T19 N / N−1 | Discovery (#2) · S007-R-4 |
| 12 | **Trace & Observability** | Dữ liệu đang ở đâu, lỗi ở đâu? | OBSERVABILITY 1.0.0, TRACE-PACK 0.1.0-draft, LINEAGE 0.4.0-draft | `trace_parent` trên outbox, gửi `traceparent` sang peer (#128), Bàn soi đọc sự kiện + bằng chứng theo trace (`inspect/actions.ts`) | C, T | `core.trace.lookup` xuyên node; trạng thái gửi / nhận cho màn hộp thư | S002-5 · S007-I-5 |

**Đọc nhanh:** chuẩn đã phủ gần đủ (11 / 12 có ít nhất một tệp chuẩn; Node Identity mới rải rác ở ba chuẩn). Mã thì lệch: **#4 #5 #6 #7 có mã + test; #8 có nửa gửi; #1 #2 #9 #10 #11 gần như chưa có**. Bốn chuẩn liên quan trực tiếp (DOCUMENT, LINEAGE, EVENT, ITEM-MASTER) còn `draft` và **không có phép kiểm** trong `standards.json`.

## 3. Trục dữ liệu chủ — hình của chủ so với spine đang chốt

| Trục | Định danh (hình) | Nguồn chủ minh hoạ (hình) | Spine / ADR hiện hành | Khớp? |
|---|---|---|---|---|
| Mặt hàng | `item_id` | Open-Kế Toán | SPINE 1.2 `item_id` ULID bất biến; ADR-0001 kế toán là chủ khi nối | ✔ |
| Khách hàng | `contact_id` | Open-Cake | SPINE 1.2 `contact_id` ULID, chủ open-cake | ✔ |
| Nhân viên | `employee_id` | Open-HRM | **chưa có** trong spine; nhân viên tạm ở `user_meta`, "trục employee ghi nợ" (open-silk AGENTS) | ✗ — thêm trục cần ADR (SPINE §7) |
| Kho | `warehouse_id` | Open-Kế Toán / WMS | ADR-0008 D2: kho là **trục khoá bằng mã** — lên dây `{ code, as_of }`, **không bao giờ gửi ID**; `uid` chỉ nội bộ một bản cài | ⚠ **mâu thuẫn tên** — xem Q-SP-1 |
| Định mức sản xuất | `bom_id` | Open-MRP | **chưa có** | ✗ — trục mới khi có MRP |
| Chứng từ | `doc_ref` | App phát sinh chứng từ | SPINE 1.2 `doc_ref` = `<module>.<loại>:<id>` + `version` | ✔ |
| Sổ kế toán | `ledger_entry_id` | Open-Kế Toán | không phải trục spine; sổ tham chiếu bằng `doc_ref` (vd `ledger.event:pos:CN01:sale:8812@1`, PHASE-002 §0); `bizcity.ledger.entry.posted` mang `docKey` | ⚠ — tên định danh chưa chốt, xem Q-SP-4 |

**Bản chiếu (replica):** hình "Item Master Authority — Open-Kế Toán · `01JITEM…` · Version 5 ⇒ Kiot / Cake / MRP giữ bản chiếu cùng ID, cùng Version 5" khớp với cơ chế đã có: bản chiếu khoá theo định danh của chủ, áp theo `entity_version` (bỏ bản cũ hơn), sự kiện mang `entity { ref, version }` + `authorityEpoch` (SYNC 0.1 §3), bản chiếu kiểm bằng `decideIncomingChange`. Thiếu: **nguồn cấp bản chiếu** (feed, #9) và **đối soát** (#10).

## 4. Vòng đời quyền làm chủ: đứng riêng → nối → ánh xạ → đối soát → chuyển chủ

| Bước | Điều kiện | Cơ chế đã có | Còn thiếu |
|---|---|---|---|
| ① Đứng riêng | app chưa nối node nào | `data_authority.ensureLocal` (chủ = chính nó, epoch 1, `local`); `assertWritable` cho ghi | — |
| ② Ghép cặp | chủ hai node đồng ý nối | SYNC §4 (khoá cặp bản cài) | Node Identity (#1), danh bạ peer + cấp khoá ở open-setup |
| ③ Ánh xạ | hai node cùng có danh mục của trục | `entity_links` (ánh xạ ID xuyên bản cài); NC-008 MD-07: trùng giữa hai app đứng riêng ⇒ **đề xuất** ánh xạ, không tự gộp | bộ đề xuất ánh xạ (so mã / tên / mã vạch) + màn duyệt |
| ④ Đối soát | trước và sau chuyển chủ | — | digest có băm (#10), khoanh tới dòng |
| ⑤ Chuyển chủ | chủ duyệt | `state` `transferring` chặn ghi (`AXIS_TRANSFERRING`); `epoch` chỉ tăng (trigger 0007) | giao thức đủ bước: đóng băng → rút → ánh xạ → duyệt → `epoch + 1` → kích hoạt; huỷ được ở bước 1–4 (NC-008 ADR-P3 §3, S004-DB-4) |
| ⑥ Sau chuyển | chủ cũ thành bản chiếu | `replica` ⇒ `AXIS_READ_ONLY`; sự kiện epoch cũ ⇒ cách ly (`decideIncomingChange`) | chủ cũ ghi muộn bị chặn và có ca thử (T17) |

**Nguồn chủ theo Workspace × trục × phạm vi tổ chức.** Hôm nay `data_authority` khoá `(tenant_id, axis)`: một đơn vị, một trục, một chủ. Hình của chủ cần thêm **phạm vi tổ chức**: ví dụ cùng tenant, trục *kho*, kho của chi nhánh A do WMS làm chủ, kho chi nhánh B do Kế toán làm chủ. Hai cách:

| Cách | Mô tả | Được | Mất |
|---|---|---|---|
| A — thêm cột phạm vi | `data_authority (tenant, axis, scope_kind, scope_ref)`, `scope` mặc định `*` | đúng hình; một nơi quyết | đổi khoá chính bảng cơ chế (migration có dữ liệu); `assertWritable` phải biết bản ghi thuộc phạm vi nào |
| B — tách tenant | mỗi phạm vi tổ chức có quyền riêng = một tenant riêng | không đổi bảng | trái NC-004 / spine (`tenant ↔ blog_id`, chi nhánh là cây trong tenant) |

Đề xuất **A**, làm cùng S004-DB-4 (một lần đổi bảng), `scope` mặc định `*` để mọi dòng hiện có giữ nghĩa cũ. Cần chủ chốt (Q-SP-3).

## 5. Thứ tự đề xuất (không mở phase mới — gắn mã việc đang có)

| Ưu tiên | Việc | Hợp đồng | Mã việc | Vì sao trước |
|---|---|---|---|---|
| P0 | sổ nhận + điểm nhận + kiểm chữ ký | #3, #8 | S002-4c | đang dở: gửi đã có, nhận chưa |
| P0 | **mã bản cài ổn định ở lõi** (đọc từ cấu hình / open-setup; `registerPeer.from`, `owner_instance`, `source.instance` dùng chung một giá trị) | #1 | **đề xuất S002-0** (PHASE-002) | nhỏ; ba chỗ đang tự đặt chuỗi, càng để lâu càng khó gom |
| P1 | đọc năng lực có xác thực (`node info`: instance, hợp đồng + phiên bản, loại sự kiện phát / nhận, trục làm chủ / dùng) — viết ở **SYNC 0.2**, không mở chuẩn mới | #2, #11 | đề xuất S002-4f | bên gửi biết trước bên nhận hiểu được gì ⇒ ít `SYNC_SCHEMA_UNSUPPORTED` |
| P1 | feed + con trỏ snapshot + bản chiếu | #9 | S002-3, S004-DB-1…3 | nguồn cấp bản chiếu (hình Item Master) |
| P1 | đối soát | #10 | S004-W5-4 | điều kiện trước của chuyển chủ |
| P1 | chuyển chủ có epoch (+ phạm vi tổ chức nếu Q-SP-3 = A) | #5 | S004-DB-4, S007-T-11 | điểm khác biệt chính của OpenSilk (§4) |
| P2 | EVENT 1.4 (gộp `SyncEvent` vào phong bì chung) | #7 | NC8-STD | khi đã có hai node chạy thật |
| P2 | truy nguồn xuyên node + màn hộp thư | #12 | S002-5, S007-I-5 | cần sổ nhận trước |
| P2 | phép kiểm máy cho DOCUMENT, LINEAGE, EVENT, ITEM-MASTER | #6, #7, #4 | NC8-STD | bốn chuẩn đang `draft` không có `checks` |

## 6. Câu hỏi cho chủ — đã chốt 2026-11-30: cả năm câu theo cột "Đề xuất"

| Mã | Câu hỏi | Đề xuất |
|---|---|---|
| **Q-SP-1** | Hình ghi `warehouse_id` cho trục kho; ADR-0008 D2 (đã chốt 2026-11-29) quy định kho lên dây bằng `{ code, as_of }`, **không gửi ID**. Giữ ADR-0008 hay đổi? | **Giữ ADR-0008.** `warehouse_id` trong hình hiểu là *định danh logic của trục*; trên dây là mã + ngày hiệu lực, `uid` chỉ nội bộ. Sửa chú thích hình cho khỏi hiểu nhầm |
| **Q-SP-2** | Thêm trục **nhân viên** (`employee_id`, chủ Open-HRM) và **định mức** (`bom_id`, chủ Open-MRP) vào spine ngay, hay khi có app? | **Khi có app đầu tiên làm chủ** (R-PLAT-3: ≥ 2 app cần hoặc hạ tầng chung). Ghi sẵn tên + kiểu (ULID) ở SPINE §7 "dự kiến" để app mới không tự đặt |
| **Q-SP-3** | Nguồn chủ theo **phạm vi tổ chức** (§4): cách A (cột phạm vi trong `data_authority`) hay B (tách tenant)? | **A**, làm cùng S004-DB-4 |
| **Q-SP-4** | `ledger_entry_id` có lên dây không, hay sổ chỉ tham chiếu bằng `doc_ref` của sự việc kế toán + `bizcity.ledger.entry.posted`? | **Không lên dây.** Node khác tham chiếu sự việc kế toán bằng `doc_ref`; bút toán là nội bộ của Accounting Kernel (đảo / điều chỉnh sinh bút toán mới, ID không ổn định với bên ngoài) |
| **Q-SP-5** | Node Identity + Discovery: chương mới trong `bizcity_sync@1` 0.2 hay chuẩn riêng `bizcity_node@1`? | **Trong SYNC 0.2.** Chỉ node có giao nhận mới cần; tránh thêm một chuẩn nhỏ phải giữ đồng bộ |

## 7. Không làm

Dịch vụ trung tâm bắt buộc · broker · mạng liên kết công khai hay tự tin node lạ · đọc CSDL node khác · chủ dữ liệu cố định một app cho mọi trục · tự gộp danh mục trùng giữa hai node (chỉ đề xuất ánh xạ) · đổi tên gói, loại sự kiện, định dạng mã vì đổi thương hiệu.
