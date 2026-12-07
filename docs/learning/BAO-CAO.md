# Báo cáo sổ học năng lực (`bizcity_capability_learning@1`)

> **Tệp sinh — không sửa tay.** Sinh lại: `node tools/capability-check.mjs --collect --repos <thư mục,…> --report --out <tệp>`.
> Mã băm phần ổn định: `e48f7f77709e2d9a` · chạy lúc 2026-12-07T02:35:55.884Z (thời điểm không nằm trong mã băm).

## Độ phủ

| Repo | Loại | HEAD | Trùng origin/main | Quan sát | Biên nhận | Tình trạng |
|---|---|---|---|---|---|---|
| bizcity-platform | platform | `72cedbbf` | có | 0 | 0 | ok |
| open-cake | app | `4bf6c858` | có | 1 | 0 | ok |
| open-ketoan | app | `1069e985` | có | 1 | 0 | ok |
| open-kiot | app | `42b29157` | có | 1 | 0 | ok |
| open-silk | core | `5d4bd81f` | có | 0 | 1 | ok |

## Theo năng lực

| capability_key | Quan sát | Repo | Ca |
|---|---|---|---|
| `db.runtime-role` | open-cake:obs-0001, open-kiot:obs-0001 | open-cake, open-kiot | cll:0001 (published) |
| `dev.cli` | open-ketoan:obs-0001 | open-ketoan | cll:0002 (decided) |

## Ca

- Theo trạng thái: decided 1 · published 1
- Theo phân loại: CAP-3 2
- Quan sát chờ phân loại: không

## Chỉ số (thiếu mẫu số ⇒ `not_measured`, không ghi 0 %)

| Chỉ số | Giá trị | Tử / mẫu | Ghi chú |
|---|---|---|---|
| learning_conversion | 50 | 1 / 2 | ca đang mở đã ≥ verified / ca đang mở (cohort CLL, tách FW01 của FL) |
| cross_app_reuse | 0 | 0 / 1 | ca có app độc lập dùng lại / ca đã published (BR04 / FW04) |
| time_to_reuse_days | not_measured | mẫu 0 | trung vị ngày từ quan sát đầu tới lần dùng lại độc lập (FW02) |

## Phát hiện

Không có.
