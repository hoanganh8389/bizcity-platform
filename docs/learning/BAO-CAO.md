# Báo cáo sổ học năng lực (`bizcity_capability_learning@1`)

> **Tệp sinh — không sửa tay.** Sinh lại: `node tools/capability-check.mjs --collect --repos <thư mục,…> --report --out <tệp>`.
> Mã băm phần ổn định: `e463fbbe118297d2` · chạy lúc 2026-12-07T10:37:09.978Z (thời điểm không nằm trong mã băm).

## Độ phủ

| Repo | Loại | HEAD | Trùng origin/main | Quan sát | Biên nhận | Tình trạng |
|---|---|---|---|---|---|---|
| bizcity-platform | platform | `7041fa60` | có | 0 | 0 | ok |
| open-cake | app | `b0d6296a` | có | 1 | 0 | ok |
| open-ketoan | app | `1356ca00` | có | 1 | 0 | ok |
| open-kiot | app | `99c44541` | có | 1 | 0 | ok |
| open-silk | core | `0878e2d6` | có | 0 | 1 | ok |

## Theo năng lực

| capability_key | Quan sát | Repo | Ca |
|---|---|---|---|
| `db.runtime-role` | open-cake:obs-0001, open-kiot:obs-0001 | open-cake, open-kiot | cll:0001 (published) |
| `dev.cli` | open-ketoan:obs-0001 | open-ketoan | cll:0002 (reused) |

## Ca

- Theo trạng thái: published 1 · reused 1
- Theo phân loại: CAP-3 2
- Quan sát chờ phân loại: không

## Chỉ số (thiếu mẫu số ⇒ `not_measured`, không ghi 0 %)

| Chỉ số | Giá trị | Tử / mẫu | Ghi chú |
|---|---|---|---|
| learning_conversion | 100 | 2 / 2 | ca đang mở đã ≥ verified / ca đang mở (cohort CLL, tách FW01 của FL) |
| cross_app_reuse | 50 | 1 / 2 | ca có app độc lập dùng lại / ca đã published (BR04 / FW04) |
| time_to_reuse_days | 0.8 | mẫu 1 | trung vị (FW02) |

## Phát hiện

Không có.
