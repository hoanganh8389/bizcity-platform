# ADR-0010: Cổng Silk chuyển dần từ nhắc sang chặn

<!-- [2027-01-01 06:16 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — bản đề xuất kèm số đo; chưa bật ở đâu -->

**Trạng thái:** **Đề xuất, chờ chủ duyệt** · **Ngày:** 2027-01-01 · **Mức:** K2 khi bật · **Liên quan:** Q-SCG-2 và Q-SCG-3 (open-backend PHASE-009 tài liệu 56, 57), [`bizcity_silk_thread@1`](../standard/BIZCITY-SILK-THREAD-v1.md) §6

Tài liệu này không đổi gì đang chạy: `silk gate` vẫn chỉ nhắc ở mọi repo (Q-SCG-2).

## Bối cảnh

Chủ dự án yêu cầu không để mất điều đã học giữa các lane. Hai ca thật: open-kiot #337 và #340 ghi luật đã chốt vào ADR nhưng khai `NO-OP — … cập nhật khi có mã`, và cổng cũ trả `COVERED`. Chặn ngay cũng sai: ở open-backend cổng cũ báo thiếu 18/30 PR, trong đó 16 chỉ vì PR thêm một dòng vào sổ lỗi.

## Số đo

Chạy bóng trên PR đã gộp, tới ngày 01/01/2027, cùng đầu vào cho hai bản cổng. "Cũ" là commit `0a8e909`. PR dồn nhánh không tính.

| Repo | PR | MISSING cũ → mới | INVALID cũ → mới | Trung vị mỗi PR |
|---|---:|---|---|---|
| open-cake | 30 | 1 → 1 (2 khi có `gate.json`) | 0 → 0 | 2,5 s → 1,6 s |
| open-kiot | 40 | 6 → 6 | 8 → 9 | 45 s → 4,2 s |
| open-ketoan | 28 | 3 → 3 | 0 → 0 | 31 s → 3,1 s |
| open-backend | 30 | 18 → 2 | 0 → 0 | 27 s → 1,9 s |

Thời gian đo khi máy đang chạy nhiều việc khác, chỉ dùng để so bậc.

Soát tay các dòng đổi trạng thái và các dòng MISSING:

| Kết luận | PR |
|---|---|
| Cổng mới bắt đúng, cổng cũ bỏ qua | open-kiot #337, #340 (hoãn), #304 (ADR-0007 được chốt, không có dòng Silk); open-cake #72 (khi có `gate.json`) |
| Bắt được, còn tranh luận | open-kiot #333: kế hoạch chờ duyệt, lý do ghi "tạo khi có mã" |
| Hết báo nhầm | 16 PR open-backend bị báo chỉ vì chạm sổ lỗi; open-kiot #330 (chỉ sửa ca e2e); open-kiot #324 (sợi do nhánh con làm, mô tả PR đã khai) |
| Vẫn báo nhầm, chưa sửa | open-kiot #331, #328 (giao diện mà một sợi dẫn cả tệp); #317 (nâng lõi); open-backend #1373 (tách hàm) |
| Hết báo nhầm nhưng nay chỉ còn nhắc thiếu `gate.json` | open-backend #1366, #1368, #1372, #1377, #1383, #1390: trước báo thiếu vì sổ lỗi, thật ra có chạm quyền, đồng bộ, migration hoặc nạp module; cần `gate.json` để xét đúng |
| Vẫn bỏ sót, chưa sửa | open-kiot #336 và open-cake #74: quyết định của chủ nằm trong kế hoạch phase, không ở ADR; open-ketoan #3016: quyền ở `modules/access`, ngoài `gate.json` |

`RULES_TOUCHED_UNDECLARED` hiện ở 11/40 PR open-kiot, đều là PR lớn; chưa soát từng dòng nên chỉ nhắc, không đề xuất chặn.

Chưa soát tay: các dòng INVALID do sai version hoặc chỉ mục của open-kiot #301 tới #312.

## Quyết định đề xuất

Mỗi bậc cần chủ duyệt riêng. Bật theo **mã**, không bật `--strict` cho cả cổng.

| Bậc | Chặn gì | Ở đâu | Điều kiện để xét |
|---|---|---|---|
| 0 (hiện tại) | không chặn; thiếu quyết định thì người điều phối chưa coi việc là xong | mọi repo | — |
| 1 | `NOOP_NO_REASON`, `NOOP_PLACEHOLDER`, `NOOP_DEFERRED`, `VERSION_NOT_BUMPED`, `SOURCE_MISSING`, `REUSE_RULE_UNKNOWN`, `REUSE_VERSION_MISMATCH` | lúc gộp PR của open-kiot và open-cake | hai tuần chạy nhắc; mọi lần báo các mã này được soát và không có lần nào sai |
| 2 | thêm `MISSING`, chỉ khi dấu hiệu là đường trong `gate.json`, migration hoặc ADR vừa chốt; không chặn khi dấu hiệu duy nhất là "tệp một sợi đang dẫn" | hai repo trên | báo nhầm ≤ 5% trên ít nhất 30 PR nghiệp vụ |
| 3 | bậc 1 và 2 | open-ketoan, open-backend | open-backend có `gate.json` cho quyền, cách ly đơn vị, đồng bộ, migration |

- `UNKNOWN` không bao giờ là đạt, nhưng không chặn khi thiếu công cụ hoặc thư viện: in rõ là chưa đo.
- Chặn ở bước gộp PR, nơi đọc được mô tả PR. Hook trước khi đẩy chỉ thấy commit nên chỉ nhắc.
- Ngoại lệ vá gấp: chủ duyệt, ghi trong mô tả PR lý do và hạn bổ sung; trạng thái vẫn là thiếu, không đổi thành đạt.
- Lùi: bỏ mã khỏi danh sách chặn; không phải sửa sợi hay PR cũ.

## Câu hỏi cho chủ

| Mã | Câu hỏi | Đề xuất |
|---|---|---|
| Q-OSFL-1 | Duyệt thang bốn bậc theo mã? | Duyệt thang, chưa bật bậc nào |
| Q-OSFL-2 | `NOOP_DEFERRED` có áp cho kế hoạch còn chờ duyệt (ca #333)? | Có: ghi "chưa có quyết định nào được chốt" thay cho "tạo khi có mã" |
| Q-OSFL-3 | Chặn bằng kiểm trên GitHub hay người điều phối tự chạy lúc gộp, khi CI chưa bật lại? | Người điều phối chạy, dán kết quả vào PR |

## Phương án đã bỏ

- **Bật `--strict`:** chặn cả UNKNOWN và báo nhầm trên tệp giao diện.
- **Coi mọi tài liệu kế hoạch là nghiệp vụ:** nhiễu. Repo khai thêm đường đặc tả trong `gate.json`; quyết định chốt thì ghi ở ADR hoặc đặc tả.
