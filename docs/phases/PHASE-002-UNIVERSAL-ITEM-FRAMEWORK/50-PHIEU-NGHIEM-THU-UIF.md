# Phiếu nghiệm thu Universal Item Framework (UIF-P-4)

<!-- [2026-12-06 06:00 PM Johnny Chu - Chu Hoàng Anh] UIF-P-4 — phiếu nghiệm thu: phần LÕI đã điền theo bằng chứng thật; phần APP để trống tới khi có app đạt UIF-L1. Không điền trước, không giả PASS. -->

> **Chuẩn:** [`bizcity_item_lifecycle@1`](../../standard/BIZCITY-ITEM-LIFECYCLE-v1.md) 1.0.0 (§2c canon: R-STD-UIF-17…22) · **Việc:** UIF-P-4 trong [CHECKLIST](CHECKLIST.md)
> **Cách dùng:** mỗi lần nghiệm thu một app, chép phiếu này, điền §3 và §4 bằng kết quả máy (`bizcity_conformance_report@1`), ký §5. Ô chưa có bằng chứng ghi **CHƯA**, không ghi PASS.

## 1. Thông tin lần nghiệm thu

| Mục | Giá trị |
|---|---|
| App | ______ (open-ketoan / open-kiot / …) |
| Phiên bản app · commit | ______ |
| Phiên bản lõi open-silk | ______ (lõi mẫu: `0.8.0-beta.5`) |
| Ngày · người chạy | ______ |
| Mức xin nghiệm thu | UIF-L0 / L1 / L2 / L3 |

## 2. Mức độ và cách kiểm

| Mức | Máy kiểm | Điều kiện |
|---|---|---|
| UIF-L0 | `node tools/item-lifecycle-check.mjs --app <app>` | khai báo hợp lệ |
| UIF-L1 | L0 `--strict` + test đường vàng chạy cổng ghi thật trên PostgreSQL | bị bỏ qua không tính |
| Canon | `node <open-silk>/tools/kiem-uif-ung-dung.mjs --app <app> --strict` | AC-1…AC-7 sạch (app cũ: sổ nợ `bizcity.uif-no.json` chỉ được giảm) |
| UIF-L2/L3 | các bài thử ở §4 | theo bảng chuẩn §UIF-AT |

## 3. Phần của app (điền khi nghiệm thu — hiện CHƯA có app đạt UIF-L1)

| Hạng mục | Kết quả | Bằng chứng (lệnh · kết quả · commit) |
|---|---|---|
| L0 `--strict` | CHƯA | |
| Sáu test đường vàng (UIF-AT04) có ca âm, chạy PG thật | CHƯA | |
| Cổng canon `--strict` / sổ nợ | CHƯA | |
| Sự kiện `<module>.item.stepped` khai (AC-6) | CHƯA | |
| UIF-AT09 liên tục giá trị (tiền ở app, UIF-R07) | CHƯA | |
| UIF-AT13 nâng cấp / khôi phục | CHƯA | |
| UIF-AT14 hiệu năng theo tải công bố của app (đo cùng cách UIF-C16, trên máy chủ thật) | CHƯA | |

## 4. Phần của lõi — bằng chứng đã có (kiem-uif, open-silk)

Máy: `node tools/kiem-uif.mjs` với `TEST_DATABASE_URL` (PostgreSQL thật) và `BIZCITY_PLATFORM_DIR`; bảng phủ do **UIF-C15.coverage** (open-silk #391) giữ, đỏ nếu check chứng minh biến mất.

| Bài thử | Lõi chứng minh bằng | Trạng thái |
|---|---|---|
| UIF-AT01 loại mới từ cấu hình, 0 mã / 0 DDL | UIF-C2.six, UIF-C12.template | có |
| UIF-AT02 trường tuỳ biến | UIF-C7.step (bước), UIF-C11.fields (trường) — bảng/xuất/nhập #380 | có (màn hình thuộc lane I) |
| UIF-AT03 xung đột năng lực | UIF-C3.negatives | có |
| UIF-AT04, 05, 07, 08 | UIF-C8.record (cổng ghi, PG thật) | có (sáu luồng vàng **của app** vẫn là §3) |
| UIF-AT06 một dòng nhiều thẻ | UIF-C8.record + UIF-C10.guide (Mẫu 4, `allocate`) | có |
| UIF-AT10 phiên bản | UIF-C5.version, UIF-C8.record | có |
| UIF-AT11 cô lập / quyền | UIF-C4.guard, UIF-C8.record | có |
| UIF-AT12 giao nhận liên app | UIF-C8.record | có (đối soát receipt giữa hai app thật: CHƯA) |
| UIF-AT15 truy vết | UIF-C8.record, UIF-C9.journey | có |
| UIF-AT16 không lõi trùng | UIF-C13.app-gate (AC-7) | có (mức tĩnh, không phải chứng minh đúng) |
| UIF-AT14 gọn CSDL + hiệu năng (cổng ghi) | UIF-C16.perf (open-silk #395): PG thật, 210 lần gọi — không N+1 (lô 7 bước 27 truy vấn / 10 cho 1 bước), trễ không xấu đi theo kích thước, 4 truy vấn có chỉ mục dùng được, 0 bảng mới | có — số tuyệt đối (p95 ~560 ms) là mốc máy Windows+Docker, **không phải SLA**; số theo tải công bố của app: CHƯA |
| UIF-AT09, AT13 | — | **CHƯA** ở lõi (tiền ở app; chưa có app L1) |

Ghi chú trung thực: cổng canon là kiểm mẫu mã tĩnh, **không** chứng minh app đúng; chỉ bắt các lối tắt đã biết.

## 5. Kết luận và ký

| Mục | Giá trị |
|---|---|
| Mức đạt được | ______ |
| Ô CHƯA còn lại | ______ |
| Bàn giao (BAN-GIAO) | ______ |
| Người nghiệm thu · ngày | ______ |
| Người chỉ đạo xác nhận | ______ |
