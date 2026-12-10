# PHASE-002 — Universal Item Framework: open-silk dựng khung, open-ketoan chứng minh bằng sáu vòng đời vàng

<!-- [2026-12-05 07:13 PM Johnny Chu - Chu Hoàng Anh] UIF-4 — phase xuyên repo thứ hai: giao việc Universal Item Framework -->

> **Áp dụng cho:** open-silk (open-core) · open-ketoan · bizcity-platform; open-kiot, open-cake, app Business Spec khi có nghiệp vụ vật phẩm
> **Trạng thái:** ◐ — chuẩn [`bizcity_item_lifecycle@1`](../../standard/BIZCITY-ITEM-LIFECYCLE-v1.md) 1.0.0 đã chấp nhận (PR #67, 2026-12-05); chờ hai repo giữ chỗ việc.
> **Trạng thái từng việc:** [CHECKLIST.md](CHECKLIST.md) · **Phiếu nghiệm thu:** [50-PHIEU-NGHIEM-THU-UIF.md](50-PHIEU-NGHIEM-THU-UIF.md) · **Giao việc theo repo:** [30-GIAO-VIEC-THEO-REPO.md](30-GIAO-VIEC-THEO-REPO.md) · **Nghiên cứu:** [NC-009](../../research/NC-009-UNIVERSAL-ITEM-FRAMEWORK.md)

## 0. Một câu

**Một Item Master, loại vật phẩm là cấu hình, sáu vòng đời vàng là thước đo; master xuyên suốt, liền mạch, bóc tách được, trace được.**

## 1. Ai làm chủ cái gì

| Thứ | Chủ | Ghi chú |
|---|---|---|
| Chuẩn, sổ năng lực, sáu hồ sơ vàng, bộ kiểm `item-lifecycle-check` | **bizcity-platform** | đã xong (UIF-P-1…3) |
| Registry loại / năng lực / vòng đời, trường tuỳ biến, màn tự sinh | **open-silk** (lane T: catalog, Entity Registry) | trên Entity Registry + Document SDK + action runtime **có sẵn**; không định khoản, không logic ngành |
| Ánh xạ DM20, kho, thẻ tài sản, custody, receipt ghi sổ, sáu luồng vàng | **open-ketoan** | sự thật tài chính; mẫu vàng chạy PostgreSQL thật |
| Khai loại theo nghiệp vụ riêng | open-kiot, open-cake, app Business Spec | dùng khung, không fork registry |

## 2. Thứ tự

**W0** chủ chốt (xong) ⇒ **W1** open-silk UIF-00 audit (gap matrix theo commit) + open-ketoan ánh xạ DM20 / tệp khai ⇒ **W2** open-silk registry + kiểm khai báo; open-ketoan test sáu luồng ⇒ **W3** UI / DX, liên app ⇒ **W4** nghiệm thu UIF-AT01…16, phát hành.

Mỗi repo **tự giữ chỗ** việc trong CLAIMS / LANES của mình trước khi code; phase này chỉ giao việc và đo.
