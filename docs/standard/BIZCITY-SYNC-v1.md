# `bizcity_sync@1` — Giao nhận và đồng bộ giữa các bản cài

<!-- [2026-11-30 07:15 PM Johnny Chu - Chu Hoàng Anh] SYNC-1 — NC-008 NC8-STD (chuẩn mới bizcity_sync@1 0.1); chủ duyệt hướng đi giao nhận xuyên app 2026-11-30 (open-core ADR-0003, PHASE-002 S002-4). Bản 0.1 phủ phần GIAO NHẬN; feed / con trỏ snapshot / đối soát / chuyển chủ vào 0.2. -->

> **Phiên bản:** 0.3.0-draft · 2026-12-04 <!-- [2026-12-04 10:19 AM Johnny Chu - Chu Hoàng Anh] SYNC-BUCKETS --> (0.3.0 thêm §5c đối chiếu theo vùng) · 0.2.0-draft · 2026-12-03 <!-- [2026-12-03 12:02 AM Johnny Chu - Chu Hoàng Anh] SYNC-PULL --> (0.2.0 thêm §5b kéo digest / feed từ chủ giữa các bản cài; 0.1.0: 2026-11-30; 0.1.1 chỉ thêm gói thử kết nối §5a <!-- [2026-12-02 07:06 PM Johnny Chu - Chu Hoàng Anh] SYNC-PING -->) · **Trạng thái:** Đề xuất · **Trụ:** T2 (API) · **Hiện thực đích:** open-core `@bizcity/platform` (`core/events.ts`, PHASE-002 S002-4b…4e) — **chưa có hiện thực**
> **Máy đọc:** [`schema/sync/delivery.schema.json`](../../schema/sync/delivery.schema.json) · vector [`schema/sync/vectors/delivery.vectors.json`](../../schema/sync/vectors/delivery.vectors.json) · **Kiểm:** `node tools/sync-check.mjs --self-test`
> **Đứng trên:** canon R-CANON-13 (mỗi app một CSDL) · [EVENT](BIZCITY-EVENT-v1.md) (phong bì, outbox, AP-6) · [SPINE](BIZCITY-SPINE-v1.md) §4.1 (feed, digest — `schema/spine/sync.schema.json` giữ nguyên) · [ERRORS](BIZCITY-ERRORS-v1.md) (mã lỗi, `details.reason`) · [SECRETS](BIZCITY-SECRETS-v1.md) · NC-008 ADR-P5 ([nghiên cứu](../research/NC-008-BA-TRU-COT-DU-LIEU/30-ADR-DE-XUAT.md))

## 0. Một câu

**Hai bản cài trao nhau sự kiện và chứng từ bằng HTTPS trực tiếp: bên gửi giữ trong outbox tới khi có biên nhận khớp, bên nhận ghi sổ nhận rồi mới trả lời; gửi lại bao nhiêu lần cũng chỉ ra một hiệu ứng, và "đã nhận" không bao giờ bị hiểu là "đã ghi sổ".**

## 1. Phạm vi

| Có trong 0.1 | Để 0.2 |
|---|---|
| phong bì giao nhận (`DeliveryEnvelope`), băm nội dung, chữ ký, điểm nhận, phản hồi, sổ nhận chống trùng, biên nhận giao nhận (`DeliveryReceipt`), biên nhận nghiệp vụ (`BusinessReceipt`), phân lớp lỗi cho bên gửi | nhật ký thay đổi + con trỏ snapshot, snapshot đầu, đối soát có băm, giao thức chuyển chủ có epoch (NC-008 ADR-P5 §1–7, §11; ADR-P3 §3) |

Không hứa: đúng-một-lần trên mạng, ACID xuyên CSDL, thứ tự toàn cục. Hứa: **ít nhất một lần + xử lý chống trùng + thứ tự theo `subject`**.

## 2. Luật

| Mã | Cấp | Luật | Kiểm bằng |
|---|---|---|---|
| R-STD-SYNC-1 | 0 | Sự kiện gửi sang bản cài khác ghi vào outbox **cùng giao dịch** với dữ liệu (EVENT §5). Không gọi HTTP trước commit | open-core S002-4a (T01) |
| R-STD-SYNC-2 | 0 | Bên gửi **không** giữ giao dịch CSDL hay khoá dòng trong lúc gọi mạng: nhận việc (giao dịch ngắn, có hạn giữ chỗ) → gửi → chốt (giao dịch ngắn) | open-core S002-4b (T22) |
| R-STD-SYNC-3 | 0 | Mọi lần thử của một sự kiện tới một đích mang **cùng `event.id` và cùng nội dung** | SC-SYNC-2, SC-SYNC-3 |
| R-STD-SYNC-4 | 0 | Bên nhận xác thực chữ ký + quyền **trước** khi ghi; chỉ trả 2xx **sau** khi sổ nhận đã commit | open-core S002-4c (T03, T13) |
| R-STD-SYNC-5 | 0 | Sổ nhận khoá theo **(bản cài nguồn, `event.id`, đơn vị đích)** + `bodyHash`: cùng băm ⇒ trả biên nhận đã lưu; khác băm ⇒ `CONFLICT` / `SYNC_CONTENT_MISMATCH`, cách ly, **không ghi đè** | SC-SYNC-3 |
| R-STD-SYNC-6 | 0 | 2xx **chỉ** nghĩa là *đã nhận*. Bên gửi chỉ đánh dấu xong khi có `DeliveryReceipt` khớp (`eventId`, `target`); 2xx không kèm biên nhận khớp ⇒ gửi lại | SC-SYNC-4 |
| R-STD-SYNC-7 | 0 | Kết quả nghiệp vụ đi bằng `BusinessReceipt` riêng; không bên nào suy ra *đã ghi sổ* từ biên nhận giao nhận. Với kế toán: `posted` chỉ sau `bizcity.ledger.entry.posted` | open-core S002-4e (T14) |
| R-STD-SYNC-8 | 1 | Bên gửi phân lớp phản hồi theo §6: tạm thời ⇒ thử lại có giãn nhịp + jitter, tôn trọng `Retry-After` có trần; vĩnh viễn ⇒ dừng, báo người | SC-SYNC-4 |
| R-STD-SYNC-9 | 1 | Mỗi bản cài đích một làn gửi; đích lỗi không chặn đích khác. Trong (đích, đơn vị, `subject`): giao theo thứ tự; việc đầu chết ⇒ chặn `subject` đó **của đích đó** | open-core S002-4b (T09, T21) |
| R-STD-SYNC-10 | 1 | Sổ nhận giữ khoá + băm **lâu hơn** mọi khoảng có thể phát lại (đề xuất ≥ 180 ngày; nội dung tỉa được sau 90 ngày). Định danh nghiệp vụ (`doc_ref@version`, khoá nguồn của sự việc kế toán) là lớp chặn thứ hai | open-core (T16) |
| R-STD-SYNC-11 | 1 | Không gọi URL lấy từ nội dung sự kiện; đích chỉ lấy từ danh bạ bản cài đã ghép cặp. Không theo chuyển hướng | review + SC-SYNC-4 (3xx = vĩnh viễn) |

## 3. Phong bì — `DeliveryEnvelope`

Thân `POST` tới điểm nhận:

```json
{
  "contract": "bizcity_sync@1",
  "event": {
    "id": "0193a4b2-7c1e-7b4a-9d2e-5f6a7b8c9d0e",
    "type": "cake.order-request.submitted",
    "version": 1,
    "tenant": "tiem-banh-a",
    "occurredAt": "2026-11-30T10:15:00Z",
    "source": { "module": "cake.order", "instance": "cake-tiem-banh-a" },
    "subject": "cake.order_request:01JD7Z",
    "actor": { "kind": "user", "id": "wp:12" },
    "correlationId": "req-9f2",
    "causationId": null,
    "entity": { "ref": "cake.order_request:01JD7Z", "version": 2 },
    "docRef": "cake.order_request:01JD7Z",
    "data": { "lines": [{ "itemId": "01JD7ZK5QX3N8M2V4B6C9D1E0F", "qty": "24", "unit": "hop" }], "total": "1250000.00" }
  },
  "target": { "instance": "pos-tiem-banh-a", "tenant": "tiem-banh-a" }
}
```

| Trường của `SyncEvent` | Nghĩa | Khác EVENT 1.3 |
|---|---|---|
| `id`, `type`, `version`, `occurredAt`, `subject`, `actor`, `correlationId`, `causationId`, `data` | như EVENT §3 | — |
| `tenant` | slug đơn vị (SPINE) | **thay** `tenantId` số nội bộ — số nội bộ không có nghĩa ở bản cài khác |
| `source.instance` | bản cài phát | **mới**. Bên nhận đối chiếu với khoá đã ký; không tin trường tự khai |
| `entity` | `{ ref, version }` của thực thể đổi — để phát hiện bản cũ / hổng phiên bản | **mới**, tuỳ loại sự kiện |
| `authorityEpoch` | epoch chủ dữ liệu của trục lúc phát (MASTER-DATA) | **mới**, bắt buộc với sự kiện danh mục |
| `docRef` | chứng từ nguồn (SPINE `doc_ref`) | **mới**, bắt buộc với sự kiện chứng từ |

`Target` = bản cài + đơn vị đích. Phong bì `bizcity_event@1` 1.4 sẽ dùng cùng các trường mới; tới khi EVENT 1.4 phát hành, `SyncEvent` là bản trên dây giữa các bản cài, `EventEnvelope` 1.3 vẫn là bản trong một bản cài.

Tiền và số lượng trong `data` theo quyết định số thập phân đang hiệu lực của lõi (open-core ADR-0009); chuẩn này không đổi kiểu dữ liệu trên dây.

## 4. Băm nội dung và chữ ký

**`bodyHash`** = `sha256:` + hex SHA-256 của **JSON chuẩn hoá của `event`** (không gồm `target`: cùng sự kiện gửi nhiều đích có cùng băm). JSON chuẩn hoá: khoá đối tượng sắp tăng theo điểm mã ở mọi cấp; không khoảng trắng; chuỗi và số như `JSON.stringify`; bỏ trường `undefined`. Không dùng số thực trong `data` (tiền / số lượng là chuỗi thập phân).

> **Bẫy PHP:** `json_decode(..., true)` không phân biệt `{}` với `[]`. Giải thành đối tượng (`stdClass`) hoặc giữ cờ rỗng; vector có ca đổi thứ tự khoá để bắt lỗi sắp xếp. Mã hoá bằng `JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES` mới khớp. Đã kiểm chéo bằng PHP 8.1 trên vector 0.1.

**Chữ ký** — cùng khuôn webhook đang chạy của lõi (EVENT §7a), không phát minh mật mã mới:

| Header | Giá trị |
|---|---|
| `Bizcity-Signature` | `t=<giây Unix>,v1=<hex HMAC-SHA256(khoá, "<t>.<thân thô>")>` |
| `Bizcity-Key-Id` | mã khoá của cặp bản cài (hai khoá hiệu lực song song khi xoay) |
| `Bizcity-Source-Instance` | bản cài gửi — phải khớp khoá và `event.source.instance` |
| `Idempotency-Key` | `event.id` |
| `traceparent` | W3C, nếu có |

Khoá máy-máy theo **cặp bản cài**, do open-setup cấp (Q-DD-1, open-core PHASE-002); không dùng khoá `biz-…` của Hub. Cửa sổ thời gian 300 giây. Khoá thu hồi ⇒ từ chối ngay. Trước khi open-setup có ghép cặp, khoá cấu hình tay ở kho bí mật của đơn vị ([SECRETS](BIZCITY-SECRETS-v1.md)) và ghi rõ là tạm.

## 5. Điểm nhận và sổ nhận

Một điểm nhận cho mọi sự kiện và chứng từ từ bản cài khác (đường cụ thể do hiện thực công bố trong `bizcity.app.json`; open-core giữ `POST /api/v1/documents/inbound` của PHASE-002 làm bí danh nếu cần). Thứ tự:

1. chữ ký, cửa sổ thời gian, khoá còn hiệu lực ⇒ sai: `UNAUTHORIZED`;
2. bản cài nguồn được phép gửi loại sự kiện này tới đơn vị đích ⇒ sai: `FORBIDDEN`; đích không có ở bản cài này ⇒ `NOT_FOUND`;
3. phong bì đúng `DeliveryEnvelope`, trong trần kích thước, `type` + `version` được hỗ trợ ⇒ sai: `VALIDATION_ERROR`;
4. đặt ngữ cảnh đơn vị đích **trước** mọi câu SQL; tính `bodyHash`;
5. ghi sổ nhận theo khoá (nguồn, `event.id`, đơn vị đích) — quyết định ở bảng dưới;
6. commit ⇒ trả lời.

| Sổ nhận đã có | HTTP | Thân |
|---|---|---|
| chưa có | **202** | `DeliveryReceipt` `inbox: "received"` |
| có, cùng `bodyHash` | **200** | `DeliveryReceipt` đã lưu, `duplicate: true`, `inbox` = trạng thái hiện tại |
| có, khác `bodyHash` | **409** | `InboundError` `CONFLICT` / `SYNC_CONTENT_MISMATCH`; ghi một dòng cách ly; dòng cũ giữ nguyên |

Trạng thái sổ nhận (`inbox`): `received` · `processed` · `buffered` (hợp lệ nhưng thiếu điều kiện: danh mục chưa tới, hổng phiên bản, chờ duyệt) · `quarantined` (đã xác thực nhưng sai chuẩn / xung đột: khác băm, epoch cũ, sai chủ) · `failed` (lỗi xử lý quá số lần — chuyện vận hành, khác cách ly). Không ai sửa nội dung gốc để qua cổng.

## 5a. Gói thử kết nối — `PingReceipt` <!-- [2026-12-02 07:06 PM Johnny Chu - Chu Hoàng Anh] SYNC-PING — chủ duyệt 2026-12-02 (open-silk Q-K-2 = A) -->

Người vận hành cần biết *ngay bây giờ* bên kia có nhận và trả biên nhận khớp cho gói của mình không, kể cả khi chưa có gói thật nào. Gói thử trả lời câu đó mà không làm bẩn sổ nhận, hộp thư hay số đếm.

- **Phong bì:** `DeliveryEnvelope` bình thường, `event.type = "bizcity.sync.ping.sent"`, `version: 1`, `data: {}`, `subject` tuỳ bên gửi (gợi ý `peer:<instance đích>`). Ký như mọi gói (§4).
- **Bên nhận:** kiểm như §5 bước 1 (chữ ký, cửa sổ, khoá), phong bì (bước 3), nguồn trong phong bì = nguồn đã ký, đích + đơn vị có thật (bước 2 phần đích). **Không** đòi khai loại này trong danh sách loại được phép của nguồn. Qua hết ⇒ **200** + `PingReceipt`. **Không** ghi sổ nhận, không chạy handler, không phát sự kiện, không giữ khoá chống trùng (gửi lại cùng mã ⇒ lại 200). Sai ở bước nào ⇒ đúng lỗi của bước đó (§6).
- **Bên gửi:** gửi thẳng, **không** qua hàng gửi, không tự gửi lại, không tính vào ngắt mạch. Xong chỉ khi 200 + `PingReceipt` khớp `eventId` + `target`. 2xx với `DeliveryReceipt` (bên nhận đời cũ cất gói thử như sự kiện) hoặc biên nhận lệch ⇒ "không khớp". 400 `SYNC_SCHEMA_UNSUPPORTED` hay 403 `SYNC_PEER_NOT_ALLOWED` từ bên nhận đời cũ ⇒ "bên kia chưa hỗ trợ gói thử".
- `PingReceipt` = `{ contract, kind: "ping", eventId, source, target, bodyHash, receivedAt }`. Không có `inbox` vì không có gì được cất: `DeliveryReceipt.inbox` giữ nghĩa "trạng thái dòng sổ nhận".

## 5b. Kéo từ chủ — digest và feed giữa các bản cài <!-- [2026-12-03 12:02 AM Johnny Chu - Chu Hoàng Anh] SYNC-PULL -->

Bản chiếu (bản cài không phải chủ của trục) **kéo** từ chủ: digest để đối chiếu (R-SPINE-8, `RC-SPINE-<trục>`) và feed để áp phần đã đổi (MASTER-DATA §3.1). Cùng khuôn trả về của MASTER-DATA §3.1; khác ở cách xác thực: chữ ký cặp bản cài (§4), không phải khoá API.

| Đường | Trả về |
|---|---|
| `GET /api/v1/sync/:axis/digest?tenant=<slug>` | `DigestPage` = `{ data: [{ id, version, deleted }], meta: { as_of, count, owner: { instance, epoch } } }`; tối đa 50 000 dòng, quá ⇒ `400 VALIDATION_ERROR / SYNC_TOO_LARGE` (đối chiếu theo vùng: bản sau) |
| `GET /api/v1/sync/:axis?tenant=<slug>&since=<cursor>&limit=<1..1000>` | `ChangePage` (MASTER-DATA §3.1) kèm `meta.owner` |

- **Chữ ký:** header như §4; chuỗi được ký là `GET <đường dẫn + query đúng như gửi>` (vd `GET /api/v1/sync/item/digest?tenant=tiem-banh-a`), không có thân. Đổi trục, đơn vị hay con trỏ ⇒ chữ ký sai. Cửa sổ 300 giây.
- **Quyền:** bản cài kéo phải được khai ở chủ là nguồn được phép **đọc trục đó** cho đơn vị đó (open-silk: `registerPeerSource({ reads })`). Chưa khai ⇒ `403 FORBIDDEN / SYNC_PEER_NOT_ALLOWED`. Trục / đơn vị không có ⇒ `404 NOT_FOUND / SYNC_TARGET_UNKNOWN`.
- **Chỉ chủ phục vụ:** bản cài không phải chủ hiện hành của trục (theo sổ chủ dữ liệu) ⇒ `409 CONFLICT / SYNC_NOT_OWNER`, `details.owner` = chủ nó biết (nếu có). Bản chiếu không phát lại dữ liệu nó chỉ giữ bản sao.
- **`version`** = epoch ms của `updated_at` của dòng ở chủ (tăng theo dòng); `deleted` = ngừng / lưu trữ (bia mộ, không biến mất).
- **Con trỏ feed là chuỗi MỜ** do chủ cấp (≤ 200 ký tự). Bản chiếu chỉ chuyền lại, không phân tích, không tự dựng. `since` rỗng ⇒ chủ chụp toàn trục trước, rồi theo thay đổi. <!-- [2026-12-03 12:18 AM Johnny Chu - Chu Hoàng Anh] SYNC-PULL — con trỏ không theo mốc thời gian (ADR-0003 §2.6, open-silk) -->
- **Feed không sót, không theo mốc thời gian:**
  - Chủ ghi nhật ký thay đổi bằng trigger cùng giao dịch, có `xid`.
  - Chủ chỉ phát tiền tố đã chốt: mọi id ≤ mốc đều thuộc giao dịch đã kết thúc. Một giao dịch dài còn chạy thì giữ feed lại trước id của nó, không bị vượt qua.
  - Dòng bị xoá hẳn ⇒ dòng `deleted: true`.
  - Thay đổi trùng với phần đã chụp được hấp thụ bằng `version` (bên nhận bỏ DUPLICATE / STALE).
- **Con trỏ không còn dùng được** (CSDL khác, đã khôi phục, cũ hơn hạn giữ nhật ký) ⇒ `409 CONFLICT / SYNC_CURSOR_EXPIRED`. Bản chiếu kéo lại từ `since` rỗng.
  - Đối chiếu digest vẫn là lưới cuối.
  - **Ghi chú lệch ADR:** NC-008 ADR-P5 viết `410`; chuẩn dùng `409` + lý do để không thêm mã HTTP mới vào danh mục lỗi. Chủ duyệt bản này là chốt.

## 5c. Đối chiếu theo vùng — mã băm từng vùng rồi chỉ kéo vùng lệch <!-- [2026-12-04 10:19 AM Johnny Chu - Chu Hoàng Anh] SYNC-BUCKETS -->

Digest cả trục (§5b) có trần 50 000 dòng. Trục lớn hơn đối chiếu **theo vùng**: chủ trả số dòng + mã băm của từng vùng; bản chiếu tự tính cùng cách trên bản sao của mình, so từng vùng, và chỉ kéo digest của **vùng lệch**. Cùng chữ ký, quyền đọc, luật "chỉ chủ phục vụ" như §5b.

| Đường | Trả về |
|---|---|
| `GET /api/v1/sync/:axis/digest/buckets?tenant=<slug>&bits=<4 \| 8 \| 12>` | `DigestBuckets` = `{ data: [{ bucket, count, hash }], meta: { as_of, bits, count, owner: { instance, epoch } } }` — chỉ vùng có dòng, xếp theo `bucket` tăng dần; `bits` mặc định 8 |
| `GET /api/v1/sync/:axis/digest?tenant=<slug>&bucket=<hex>` | `DigestPage` (§5b) chỉ gồm dòng của vùng đó; quá 50 000 dòng ⇒ `400 VALIDATION_ERROR / SYNC_TOO_LARGE` (dùng `bits` lớn hơn) |

- **Vùng của một dòng** = `bits / 4` ký tự hex **đầu** của `sha256(UTF-8(id))` (chữ thường). `bits` chỉ nhận 4, 8, 12 (16 · 256 · 4 096 vùng). `bucket` ở đường thứ hai phải đúng 1, 2 hoặc 3 ký tự hex thường; độ dài quyết định `bits`.
- **Mã băm của vùng** = `"sha256:" + hex(sha256(UTF-8(nối các dòng bằng "\n")))`, mỗi dòng là `id + "\t" + version + "\t" + (deleted ? "1" : "0")`, `version` viết thập phân không dấu, không số 0 đầu. Các dòng **xếp theo byte UTF-8 của `id`** (Postgres: `ORDER BY id COLLATE "C"`; JS: `Buffer.compare`, **không** dùng `Array.prototype.sort` mặc định).
- Dòng đã ngừng (bia mộ) **vẫn tính** (`deleted = 1`), như digest §5b: bản chiếu giữ bia mộ thì vùng khớp.
- **Cách đối chiếu:** vùng chỉ có ở chủ ⇒ mọi dòng của vùng là "thiếu"; vùng chỉ có ở bản chiếu ⇒ "thừa"; cả hai có mà khác `hash` ⇒ kéo digest của vùng đó rồi so từng dòng (`diffDigest`). Vùng cùng `hash` ⇒ khớp, không kéo.
- Vector: `schema/sync/vectors/buckets.vectors.json` (vùng, mã băm, thứ tự byte với chữ có dấu và ký tự ngoài BMP, vùng rỗng không trả).

## 6. Phản hồi và phân lớp ở bên gửi

| HTTP | `error.code` | `details.reason` | Lớp ở bên gửi |
|---|---|---|---|
| 202 / 200 + `DeliveryReceipt` khớp `eventId` + `target` | — | — | **xong** |
| 2xx khác, hoặc biên nhận không khớp | — | — | **tạm thời** (gửi lại cùng mã) |
| 400 | `VALIDATION_ERROR` | `SYNC_ENVELOPE_INVALID` · `SYNC_SCHEMA_UNSUPPORTED` · `SYNC_TOO_LARGE` | vĩnh viễn |
| 401 | `UNAUTHORIZED` | `SYNC_SIGNATURE_INVALID` · `SYNC_SIGNATURE_EXPIRED` · `SYNC_KEY_REVOKED` | vĩnh viễn (cần người: khoá / đồng hồ) |
| 403 | `FORBIDDEN` | `SYNC_PEER_NOT_ALLOWED` | vĩnh viễn |
| 404 | `NOT_FOUND` | `SYNC_TARGET_UNKNOWN` | vĩnh viễn |
| 409 | `CONFLICT` | `SYNC_CONTENT_MISMATCH` | vĩnh viễn — bên gửi đã đổi nội dung của một mã sự kiện: lỗi của bên gửi |
| 429 | `RATE_LIMITED` | `SYNC_BUSY` | tạm thời, `Retry-After` (trần 3 600 giây) |
| 503 | `NOT_READY` | — | tạm thời, `Retry-After` |
| 5xx khác, hết giờ, mất kết nối | `INTERNAL_ERROR` / — | — | tạm thời |
| 3xx | — | — | vĩnh viễn (không theo chuyển hướng — R-STD-SYNC-11) |

Thân lỗi theo [ERRORS](BIZCITY-ERRORS-v1.md) (`InboundError`); không lộ dữ liệu của đơn vị khác, không lặp lại nội dung đã gửi. Mã `reason` `SYNC_*` khai ở bảng [ERRORS](BIZCITY-ERRORS-v1.md) §4 (1.1.0).

## 7. Biên nhận nghiệp vụ — `BusinessReceipt`

Handler của bản cài nhận phát trong **cùng giao dịch** với kết quả nghiệp vụ, đi về bên gửi bằng chính outbox (chiều ngược) và tra được bằng lời gọi trạng thái có xác thực.

| `outcome` | Nghĩa | `reason` |
|---|---|---|
| `processed` | nghiệp vụ đã chạy | — |
| `pending_approval` | đã nhận, chờ người duyệt ở bản cài nhận | — |
| `posted` | đã ghi sổ (chỉ Accounting Kernel phát) | — |
| `rejected` | nghiệp vụ từ chối (kỳ khoá, chứng từ trùng, sai chính sách…) | bắt buộc |
| `buffered` | chờ điều kiện (danh mục, phiên bản) | bắt buộc |
| `quarantined` | xung đột / sai chuẩn, cần người | bắt buộc |

`produced` liệt kê `doc_ref` các chứng từ bản cài nhận đã tạo (để truy nguồn LINEAGE).

## 8. Kiểm

| Mã | Kiểm | Lane |
|---|---|---|
| SC-SYNC-1 | vector `DeliveryEnvelope` (gồm gói thử), `DeliveryReceipt`, `PingReceipt`, `BusinessReceipt`, `InboundError` đúng / sai theo schema; chuẩn nhắc đủ mọi định nghĩa và mọi `reason` | vector |
| SC-SYNC-2 | băm chuẩn hoá (đổi thứ tự khoá ⇒ cùng băm; đổi một chữ số ⇒ khác băm) + chữ ký (đúng, khoá xoay, thu hồi, quá cửa sổ, thân bị sửa, khoá lạ) | vector |
| SC-SYNC-3 | quyết định sổ nhận: mới / trùng / cùng mã khác nội dung | vector |
| SC-SYNC-1b <!-- [2026-12-03 12:02 AM Johnny Chu - Chu Hoàng Anh] SYNC-PULL --> | vector `DigestPage` đúng / sai (thiếu meta.owner, version âm, trường lạ) | vector |
| SC-SYNC-1c <!-- [2026-12-04 10:19 AM Johnny Chu - Chu Hoàng Anh] SYNC-BUCKETS --> | vector vùng + mã băm vùng (`buckets.vectors.json`) và `DigestBuckets` đúng / sai | vector |
| SC-SYNC-4 | phân lớp phản hồi ở bên gửi (15 ca, gồm 2xx không biên nhận, biên nhận lệch đích, `Retry-After` quá trần, 3xx) | vector |
| SC-SYNC-5…8 | feed, con trỏ snapshot, đối soát, chuyển chủ | 0.2 |

Hiện thực nào (TypeScript, PHP, khác) cũng phải ra đúng đáp án của tệp vector. Hành vi giao dịch (T01–T23) kiểm ở repo hiện thực trên Postgres thật — xem open-core PHASE-002 CHECKLIST "Mã nghiệm thu".

## 9. Câu hỏi mở

Không có câu hỏi chặn 0.1: hướng đi đã được chủ duyệt 2026-11-30 (open-core ADR-0003 §7). Con số giữ khoá (R-STD-SYNC-10) và trần `Retry-After` là đề xuất, xem lại khi có số đo tải.
