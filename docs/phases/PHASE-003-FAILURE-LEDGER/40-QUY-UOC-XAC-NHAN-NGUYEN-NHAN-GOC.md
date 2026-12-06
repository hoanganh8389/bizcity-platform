# FL-07 — Quy ước xác nhận nguyên nhân gốc (đề xuất)

<!-- [2026-12-07 03:00 PM Johnny Chu - Chu Hoàng Anh] FL-07 — đề xuất quy ước "người sửa ghi, người review duyệt" cho nguyên nhân gốc `confirmed`; chỉ tài liệu, chưa sửa công cụ. -->

> **Trạng thái:** ĐÃ CHỐT 2026-12-07 (§6b: chủ dự án "đồng ý theo đề xuất" cả năm câu). Công cụ làm ở open-silk, cần claim riêng. Chủ dự án đã chọn hướng "người sửa ghi, người review duyệt" (2026-12-07); tài liệu này cụ thể hoá hướng đó và nêu các câu còn mở.
> **Người đọc:** chủ dự án (quyết) và người viết công cụ ở open-silk (lane I) sau khi chốt.
> **Nguồn:** Canon `BIZCITY-CANON-FL-001` §FL-02, §FL-05, §12 (thẻ điểm); `tools/kiem-loi-da-gap.mjs` của open-silk (`--d0`).

## 1. Vấn đề

Thẻ điểm D0 có năm chỉ số (FW01, FW02, FW03, FW04, LDT-K22) đều `not_measured`. Nguyên nhân chung: chỉ số cần tập lỗi **"nguyên nhân gốc đã xác nhận"** làm mẫu số, mà hôm nay **không có đường nào** để một bản ghi đạt trạng thái đó. Công cụ cố ý chỉ cho `unknown` hoặc `hypothesis`, vì Canon cấm gọi giả thuyết của AI là nguyên nhân đã xác minh.

Lưu ý hai nghĩa của "confirmed" trong Canon, không được trộn:

| Nghĩa | Ví dụ | Dùng ở |
|---|---|---|
| Triệu chứng đã xác nhận (lỗi có thật, tái hiện được) | `classification: confirmed` | phân loại ca |
| **Nguyên nhân gốc đã xác nhận** | sự kiện `cause_confirmed` | mẫu số FW01, LDT-K22; mốc thời gian FW02 |

Tài liệu này chỉ bàn nghĩa thứ hai. Một ca có thể có triệu chứng confirmed mà nguyên nhân gốc vẫn là `hypothesis`.

## 2. Quy ước đề xuất

1. **Người sửa lỗi đề nghị**: ghi nguyên nhân gốc, bằng chứng, và đề nghị `confirmed` trong PR sửa lỗi.
2. **Người review duyệt**: một người **khác người sửa**, là **người thật**, duyệt đề nghị trong chính PR đó. Lượt duyệt của PR là hành vi xác nhận.
3. **Agent (Claude, Copilot, Codex, Cursor…) không bao giờ là người xác nhận**, kể cả khi agent là người sửa. Agent chỉ đề nghị.
4. **Bằng chứng tối thiểu** (theo Canon: giả thuyết không được nâng thành sự thật nếu thiếu đối chứng): hoặc đối chứng đỏ/xanh của chính lỗi đó (`controlProof: red-green`), hoặc **bằng chứng thay thế** đã review, ghi rõ là gì (vd tái hiện trên commit cũ rồi biến mất sau sửa).
5. **Tự nâng là cấm**: không suy `confirmed` từ chữ trong cột "đã sửa" hay văn xuôi; không nâng hàng loạt các ca cũ.

## 3. Nơi ghi

Không sửa dòng của sổ `docs/LOI-DA-GAP.md` (nhiều PR cùng sửa tệp đó; sổ là canonical, không nhập tay lần hai). Thêm **một tệp dữ liệu chỉ-thêm** ở open-silk: `docs/trust/xac-nhan-nguyen-nhan.json`, mỗi mục:

```json
{
  "failureId": "open-silk:L-82",
  "confirmedBy": "<tên tài khoản người duyệt>",
  "proposedBy": "<tên tài khoản người sửa>",
  "confirmedAt": "<ISO-8601>",
  "prRef": "open-silk#<số>",
  "evidence": { "kind": "red-green | alternative", "ref": "<tệp / commit / PR>" },
  "rootCause": "<một câu, đã che dữ liệu nhạy cảm>"
}
```

Không xoá, không sửa mục cũ; rút lại = mục mới `revoked: true` kèm lý do (Canon có sự kiện `asset_revoked`, `case_reopened` cùng tinh thần).

## 4. Công cụ làm gì khi đã chốt (việc sau, lane I, cần claim riêng)

`kiem-loi-da-gap` đọc tệp trên và đặt `rootCauseStatus: confirmed` **chỉ khi** mục hợp lệ: `failureId` có trong sổ; `confirmedBy` ≠ `proposedBy`; `confirmedBy` không thuộc danh sách tên agent; có `evidence` và nếu `kind: red-green` thì khớp `controlProof` thật; có `confirmedAt`. Mục không hợp lệ ⇒ **giữ `hypothesis`** và báo `confirmation_invalid` kèm lý do, không im lặng bỏ qua. Khi đó `--d0` có mẫu số đầu tiên và `confirmedAt` cho FW02 (phía "verified" của FW02 vẫn cần mốc riêng, chưa giải quyết ở đây).

## 5. Giới hạn nói thẳng

- **Công cụ chỉ kiểm hình thức, không kiểm danh tính.** Một tệp JSON không chứng minh `confirmedBy` là người thật hay đã thực sự duyệt. Đảm bảo thật nằm ở **lượt duyệt của PR** (quy trình rà soát) và ở chủ dự án khi merge. Công cụ chỉ chặn các sai sót hình thức rõ ràng (cùng một người, tên agent, thiếu bằng chứng).
- **Chi phí cho chủ dự án**: dự án hiện chủ yếu là chủ + agent. Nếu agent sửa còn chủ duyệt thì "người review" thực tế là chủ, mỗi lần một quyết định. Đề xuất giới hạn bớt: chỉ đề nghị xác nhận cho ca **P0/P1** hoặc ca đã có đối chứng đỏ/xanh; ca còn lại để `hypothesis`, không phải lỗi.
- **Mẫu ban đầu rất nhỏ.** Hôm nay chỉ một ca có đối chứng đỏ/xanh (L-82). Có xác nhận cho ca đó thì FW01 mới có mẫu số 1 — **một mẫu chưa đủ để kết luận gì**; báo cáo phải ghi mẫu số, không in phần trăm trông chắc chắn.
- Chưa chạy gì, chưa đo tải công việc review.

## 6. Câu hỏi mở cho chủ dự án

| Mã | Câu hỏi | Đề xuất |
|---|---|---|
| Q-FL7-1 | Ai được tính là "người review" hợp lệ: bất kỳ người đóng góp thật khác người sửa, hay chỉ Nhóm Lõi / chủ dự án? | Chỉ Nhóm Lõi hoặc chủ dự án, cho tới khi có ≥ 2 người review đều đặn; sau đó mở rộng bằng PR tài liệu. |
| Q-FL7-2 | Ca nào bắt buộc có đề nghị xác nhận (P0/P1, ca có đối chứng, mọi ca "đã sửa")? | P0/P1 và ca có đối chứng đỏ/xanh; còn lại tuỳ chọn. |
| Q-FL7-3 | Ca cũ (159 dòng, đo 2026-12-07) có nạp hồi tố không? | Không nạp hồi tố hàng loạt; chỉ nạp khi có người duyệt từng ca, bắt đầu từ L-82. |
| Q-FL7-4 | Có cần kiểm danh tính bằng API GitHub (lượt duyệt thật của PR) khi chạy công cụ, hay chấp nhận kiểm hình thức? | Chấp nhận kiểm hình thức trước (công cụ chạy offline, đúng tinh thần "không gọi mạng"); cân nhắc kiểm danh tính ở bước sau, ngoài phạm vi này. |
| Q-FL7-5 | Quy ước này áp cho mọi repo có sổ lỗi hay chỉ open-silk trước? | Chỉ open-silk trước; open-ketoan có sổ riêng, chốt riêng. |

## 6b. Quyết định (2026-12-07, chủ dự án: "đồng ý theo đề xuất")

| Mã | Quyết định |
|---|---|
| Q-FL7-1 | Người review hợp lệ: **chỉ Nhóm Lõi hoặc chủ dự án**, cho tới khi có ≥ 2 người review đều đặn; mở rộng bằng PR tài liệu. |
| Q-FL7-2 | Bắt buộc có đề nghị xác nhận: **ca P0/P1 và ca có đối chứng đỏ/xanh**; các ca còn lại tuỳ chọn (để `hypothesis` không phải lỗi). |
| Q-FL7-3 | **Không nạp hồi tố hàng loạt**; chỉ nạp từng ca có người duyệt, bắt đầu từ L-82. |
| Q-FL7-4 | **Kiểm hình thức** (công cụ chạy offline); kiểm danh tính bằng API GitHub để bước sau, ngoài phạm vi này. |
| Q-FL7-5 | **Chỉ open-silk trước**; open-ketoan có sổ riêng, chốt riêng. |

## 7. Việc theo sau khi chốt (mỗi việc một PR; chưa làm)

1. open-silk lane I: claim → công cụ đọc tệp xác nhận + test + đối chứng đỏ (mục §4).
2. open-silk: nạp ca đầu tiên (L-82) khi có người duyệt thật.
3. Cập nhật `README.md` PHASE-003 và Canon nếu chủ chốt các câu trên.

## 8. Không làm

Không tự xác nhận nguyên nhân; không nâng hàng loạt; không suy từ văn xuôi; không tạo bảng, dịch vụ, gói mới; không gọi mạng khi chạy công cụ.
