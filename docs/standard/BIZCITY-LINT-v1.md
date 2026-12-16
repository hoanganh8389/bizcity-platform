# `bizcity_lint@1` — OpenSilk Lint: luật máy kiểm rút từ lỗi đã gặp

<!-- [2026-12-14 10:16 PM Johnny Chu - Chu Hoàng Anh] LINT-01 — chuẩn mới theo OPENSILK-LINT-STANDARD-v1 của chủ (giao 2026-12-14). -->

> **Phiên bản:** 0.1.0-draft · 2026-12-14 · **Trạng thái:** Nháp, cả năm luật ở nấc shadow (chỉ cảnh báo) · **Trụ:** T7
> **Đứng cạnh:** [CODE-QUALITY](BIZCITY-CODE-QUALITY-v1.md) (cùng bánh cóc) · [VERIFICATION-RUN](BIZCITY-VERIFICATION-RUN-v1.md) (sổ bằng chứng) · [SILK-THREAD](BIZCITY-SILK-THREAD-v1.md)
> **Quyết định:** [ADR-0006](../adr/ADR-0006-opensilk-lint.md) · **Phase:** [PHASE-010](../phases/PHASE-010-LINT/README.md) · **Bảng điểm:** [ledger/lint](../../ledger/lint/BANG-DIEM.md)

## 0. Một câu

**Một lỗi đã hiểu thì thành một luật máy kiểm được, để lần sau không phải trả công tìm lại.** Lint là một phần của Trust Engine. Lint đọc mã và nêu nghi vấn; test chạy mã và chứng minh hành vi. Cái này không thay cái kia.

## 1. Dùng hằng ngày

| Việc | Lệnh |
|---|---|
| Trước khi mở PR | `node ../bizcity-platform/tools/lint.mjs check --repo . --changed origin/main` |
| Xem một luật | `node ../bizcity-platform/tools/lint.mjs rules LINT-004` |
| Nhận chuẩn lần đầu | thêm `bizcity.lint.json`, chạy `debt --repo . --init`, mở PR có người duyệt |
| Đã sửa bớt nợ | `debt --repo . --shrink` |
| Luật lên phiên bản mới | `debt --repo . --rebase LINT-00x`, PR có người duyệt |

Thoát 0 là không có vi phạm bị chặn; cảnh báo ⚠ vẫn phải đọc: sửa, hoặc ghi vào PR vì sao không sửa. Thoát 1 gồm cả BỊ CHẶN và CHƯA ĐO, không coi là đạt. Repo chưa có `bizcity.lint.json` thì chưa phải làm gì.

## 2. Năm luật đầu tiên

Nguồn duy nhất là [`schema/lint/registry.json`](../../schema/lint/registry.json): bất biến, điều báo, điều **chưa thấy được**, ngoại lệ, cách sửa, chi phí, xuất xứ. Bảng này chỉ để tra nhanh.

| Mã | Tên | Bắt điều gì |
|---|---|---|
| LINT-001 | no-self-proving-tests | test so kết quả với chính nó, hoặc với giá trị do test tự đặt |
| LINT-002 | no-duplicate-persisted-payload | một khối dữ liệu lớn lưu hai nơi không có lý do |
| LINT-003 | no-volatile-prompt-prefix | giờ, mã ngẫu nhiên nằm ở đầu prompt, làm mất đệm |
| LINT-004 | no-unscoped-resource-mutation | sửa, xoá dữ liệu đơn vị mà không thấy ranh giới đơn vị |
| LINT-005 | no-redundant-api-copy | mô tả API chỉ nhắc lại tên trường (không phải API trùng chức năng) |
| LINT-006 | no-silent-copy-drift | tệp app mà lõi đã chép bị sửa khác bản đã duyệt (§2a) |

Bí danh `OSQ-001…005` trỏ về cùng số.

### 2a. Bản chép của lõi (LINT-006)
<!-- [2026-12-15 03:40 PM Võ Hoàng] LINT-19 — luật thứ sáu: rào lệch bản chép (open-ketoan S047-44, open-silk PHASE-008 SUC-08a), nấc shadow (đóng góp) -->

Khi lõi đã chép một phần của app thành mảnh dùng chung, app khai tệp đó trong `copies` của `bizcity.lint.json`, mỗi tệp một mục:

```json
"copies": [
  { "path": "apps/web/src/components/DataGrid.tsx", "core": "@bizcity/web-shell/data-grid", "digest": "sha256:<64 ký tự>" }
]
```

- `digest` là sha256 của bản đã duyệt, xuống dòng CRLF / LF coi như nhau. Nội dung khác dấu ⇒ LINT-006 báo, chỉ tới mảnh lõi.
- Mặc định sửa ở lõi rồi app dùng lại. Lệch có lý do thì ghi digest mới vào `copies` trong PR có người duyệt, hoặc ngoại lệ R-LINT-7 cho đúng phát hiện đó.
- Mục khai tệp không có trong phạm vi quét ⇒ BỊ CHẶN (R-LINT-6): không coi tệp đã gỡ là "không lệch".
- `copies` không thuộc phạm vi đo của luật khác: thêm hay sửa mục không phải lập lại sổ nợ.
- Không có `copies` ⇒ luật không có gì để so, không báo, không chặn.

## 3. Luật của chuẩn

| Mã | Luật |
|---|---|
| R-LINT-1 | Một luật phải có mã, phiên bản, chủ, phạm vi, xuất xứ, bất biến, ngoại lệ, cách sửa, chi phí và vector: ≥ 2 ca xấu, ≥ 3 ca tốt, mỗi loại có ca giữ riêng. |
| R-LINT-2 | Phần tĩnh đi trước. Điều máy không phân biệt được thì **không báo**, và ghi vào `not_detected`. |
| R-LINT-3 | Vi phạm mới của luật đang chặn ⇒ KHÔNG ĐẠT. Vi phạm mới của luật shadow ⇒ cảnh báo. Nợ cũ không chặn ai. |
| R-LINT-4 | Đổi phạm vi đo, hoặc đổi phiên bản một luật **đang có nợ** ⇒ lập lại sổ nợ trong PR có người duyệt. Luật không có nợ thì lên bản không cần làm gì. <!-- [2026-12-14 11:08 PM Johnny Chu - Chu Hoàng Anh] LINT-12 --> |
| R-LINT-5 | Repo chỉ bật chặn được luật đã ở nấc verified hoặc enforced trong danh bạ. |
| R-LINT-6 | Thiếu sổ, thiếu TypeScript, tệp lỗi cú pháp, thiếu khai `tenancy` ⇒ BỊ CHẶN. SKIP, NOT_RUN không phải ĐẠT. |
| R-LINT-7 | Ngoại lệ ghi cho đúng một phát hiện, có lý do, người nhận, người duyệt khác người nhận, hạn dùng. |
| R-LINT-8 | Không gửi mã ra ngoài khi chính sách repo chưa khai `semantic.allow_send: true`. Nhận định của model luôn là `needs_review`, không chặn merge. |
| R-LINT-9 | Luật phổ quát ở repo này. Luật nghiệp vụ của một sản phẩm ở repo sản phẩm đó. |

## 4. Từ lỗi tới luật

1. Lỗi lặp lại, hoặc review bắt cùng một ý lần thứ hai ⇒ ghi Failure Ledger như hiện nay.
2. Viết bất biến một câu. Có test thường là đủ thì viết test, không thêm luật.
3. Viết vector trước, gồm ca **trông giống lỗi mà đúng**. Rồi mới viết bộ dò.
4. Quét repo thật, đọc từng phát hiện, ghi nhãn vào `ledger/lint/labels/`.
5. Báo nhầm ⇒ thêm ca tốt. Bỏ sót ⇒ thêm ca xấu. Lên phiên bản luật.
6. Sợi Silk hoặc trang Open Library chỉ **dẫn tới** mã luật, không chép lại nội dung.

## 5. Vòng đời

| Nấc | Điều kiện lên nấc |
|---|---|
| candidate → shadow | đủ vector, tự kiểm đạt |
| shadow → calibrated | quét ≥ 2 repo thật; phát hiện đã có nhãn |
| calibrated → verified | ≥ 20 phát hiện có kết luận đúng / nhầm, độ chính xác ≥ 90 % trên tập giữ riêng, có người rà độc lập, có PR thật đã sửa nhờ luật |
| verified → enforced | chủ duyệt trong PR; chạy cảnh báo ≥ 2 tuần không có báo nhầm mới |
| bất kỳ → deprecated | báo nhầm nhiều, hoặc có cơ chế tốt hơn (kiểu dữ liệu, RLS, test) |

Ngưỡng 20 và 90 % là **mức khởi điểm**, không phải số đo. Mã đã sạch thì có thể nhiều năm không đủ 20 phát hiện; khi đó luật ở lại shadow, không hạ ngưỡng và không dựng số.

## 6. Nhanh và rẻ

- Đệm theo **tệp × luật**: sửa một tệp chỉ chạy lại tệp đó; sửa một luật chỉ chạy lại luật đó.
- `--changed` chỉ đọc tệp đổi. Đổi migration thì LINT-004 chạy lại toàn phạm vi, vì ranh giới đơn vị của mọi bảng có thể đã đổi.
- Lớp tĩnh không gọi model.

## 7. Lớp semantic (tắt mặc định)

Adapter mỏng sang [ALint](https://github.com/moeru-ai/alint) (MIT). Repo tự cài `@alint-js/cli` và tự cấu hình provider bằng `alint setup`; repo này không thêm phụ thuộc, không đọc khoá.

```bash
node ../bizcity-platform/tools/lint.mjs semantic --repo . --changed origin/main                       # chỉ lập kế hoạch
node ../bizcity-platform/tools/lint.mjs semantic --repo . --changed origin/main --alint <alint> --model <tên> --send
```

Cần đủ ba điều mới gửi: `allow_send: true` trong chính sách, còn trong hạn mức, và có cờ `--send`. Tệp có chuỗi giống bí mật thì cả lượt bị chặn. ALint chạy ở thư mục riêng ngoài repo, chỉ có bản chép của đúng các tệp được gửi. Đường dẫn thư mục tạm (có thể chứa tên người dùng máy) nằm trong nội dung gửi. ALint tự gọi lại tối đa ba lần khi model trả sai khuôn, nên đặt `max_calls` có dự phòng.

## 8. Bảng điểm

[`ledger/lint/BANG-DIEM.md`](../../ledger/lint/BANG-DIEM.md) sinh từ lượt đo và nhãn, là một nhóm chỉ số của bảng điểm chất lượng, không phải thang điểm mới. Chưa có số thì ghi "chưa đo". Độ chính xác chỉ tính trên nhãn đã rà, tách tập hiệu chỉnh và tập giữ riêng, và chỉ của phiên bản luật hiện hành.

## 9. Kiểm

`npm test` chạy SC-LINT-1 (danh bạ, cổng, đột biến) và SC-LINT-4 (bảng điểm khớp sổ). SC-LINT-2 (vector) và SC-LINT-3 (đệm, lớp semantic) cần TypeScript: `node tools/lint.mjs --self-test --ts <repo có typescript> --require-ts`; CI chạy bước này riêng.
