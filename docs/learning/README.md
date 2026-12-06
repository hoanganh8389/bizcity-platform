# Sổ học năng lực — ca và báo cáo (bizcity-platform)

<!-- [2026-12-06 09:40 PM Johnny Chu - Chu Hoàng Anh] CLL-04 — thư mục giữ ca CLL của toàn hệ và báo cáo sinh; quan sát nằm ở repo nguồn. -->

Theo [`bizcity_capability_learning@1`](../standard/BIZCITY-CAPABILITY-LEARNING-v1.md) §2:

| Ở đâu | Gì | Ai ghi |
|---|---|---|
| `cases/cll-<NNNN>.json` (thư mục này) | **ca**: gom quan sát cùng năng lực, phân loại CAP-1…8, quyết định, bằng chứng, lần dùng lại, lịch sử chỉ thêm | nhóm Lõi (Q-CLL-7); CAP-2 / CAP-3 do chủ dự án duyệt |
| `docs/learning/obs-<NNNN>.json` ở **repo nguồn** | **quan sát** khi có tín hiệu học | repo nguồn (open-silk, open-ketoan, open-cake, open-kiot) |
| `docs/receipts/<work-item>.json` ở repo nguồn | mảnh `capability_learning` của biên nhận work item | repo nguồn |
| [BAO-CAO.md](BAO-CAO.md) | báo cáo **sinh** — không sửa tay | `capability-check --collect` |

Mã ca do repo này cấp theo số kế tiếp trong `cases/`; agent không tự cấp. Kiểm trước khi gộp:

```bash
node tools/capability-check.mjs --repo .                    # ca của repo này (SC-CLL-1…3)
node tools/capability-check.mjs --collect --repos ../open-silk,../open-ketoan,../open-cake,../open-kiot,. --report --out docs/learning/BAO-CAO.md
```

Chưa có ca nào (2026-12-06).
