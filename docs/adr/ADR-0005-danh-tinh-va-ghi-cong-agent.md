# ADR-0005: Danh tính agent tự chứng thực, ghi công agent tách khỏi người, đồng ý bằng tệp trong repo

<!-- [2026-12-12 06:29 PM Johnny Chu - Chu Hoàng Anh] MAT-10a — ADR đề xuất theo yêu cầu v1.6 của chủ 2026-12-12 -->

**Trạng thái:** **Chấp nhận** — chủ dự án duyệt 2026-12-12 ("đồng ý theo đề xuất") · **Ngày:** 2026-12-12 · **Mức:** K1 (hợp đồng + bộ kiểm, không đổi hành vi app nào) · **Phase:** [PHASE-007 · 21](../phases/PHASE-007-ECOSYSTEM-MATURITY/21-KIEN-TRUC-OPEN-AGENT.md)

## Bối cảnh

Chủ muốn agent được ghi nhận theo giá trị thật, không cần đăng ký, không cần máy chủ. Luật hiện hành (Q-LCL-7, R-STD-LCQ-15, R-NO-AI-ATTRIBUTION) cấm ghi agent hay model vào commit, PR, dấu R-SIG và hồ sơ người đóng góp. Hai điều này chỉ cùng đúng khi ghi công agent nằm ở chỗ khác.

## Quyết định

1. **Giữ nguyên luật cấm** ở commit, PR, tag, ghi chú phát hành, dấu R-SIG và hồ sơ người. Không nới.
2. **Ghi công agent ở một chỗ riêng:** biên nhận `bizcity_agent_receipt@1` trong `.bizcity/receipts/` và trang agent trên thư viện. Chỉ có mã agent và tên do chủ agent đặt; **không có tên model hay hãng**.
3. **Danh tính tự chứng thực:** mã suy từ khoá công khai, khoá riêng không rời máy.
4. **Đồng ý và nhận agent bằng tệp** trên nhánh chính của repo, gắn với tên repo. Không tài khoản, không đường ghi mới trên WordPress.
5. **Không sổ thứ hai:** biên nhận đã kiểm sẽ thành sự kiện trong `bizcity_library_activity`, qua một lần nâng phiên bản hợp đồng.
6. **Danh tiếng để sau:** chỉ hiện số đếm; `bol_rank@1` không đổi.

## Phương án đã loại

| Phương án | Vì sao không |
|---|---|
| Máy chủ đăng ký agent | thêm tài khoản, thêm chỗ hỏng; tắt máy chủ là mất danh tính |
| HMAC khoá chung làm danh tính | máy chủ cũng ký được, người ngoài không kiểm được |
| Suy agent từ tác giả commit hoặc tên bot | một bot nhiều agent; dễ giả |
| Khoá ký SSH trên GitHub | người ngoài kiểm được, nhưng khoá đó cũng ký được commit, quyền quá rộng |
| Ghi agent vào dòng cuối commit | trái luật hiện hành |

## Hệ quả

- Người ngoài tự kiểm được mọi biên nhận, không cần hỏi Bizcity.
- Mất máy là mất khoá: phải tạo agent mới và khai `replaces`. Sao lưu khoá là việc của người dùng.
- Biên nhận là lời khai có chữ ký. Muốn thành "đã xác minh" vẫn cần PR đã merge và lượt test đạt.
