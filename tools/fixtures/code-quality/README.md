# Bộ mẫu `code-quality-check --self-test` (SC-LCQ-2)

<!-- [2026-12-10 08:47 PM Johnny Chu - Chu Hoàng Anh] LCQ-02 — kết quả analyzer ghi tay (ESLint, jscpd, dependency-cruiser) + mã nguồn nhỏ để thử chuẩn hoá, số đo, dấu vân; không cần cài analyzer. -->

- `eslint.json`: 4 phát hiện có `ruleId`, 1 thông báo cấu hình (bỏ qua), 1 lỗi cú pháp (`fatal`, đếm để báo `partial`).
- `jscpd.json`: 1 cụm trùng 9 dòng; đổi thứ tự hai tệp phải giữ dấu vân.
- `depcruise.json`: 2 cạnh của một vòng.
- `repo/`: mã nguồn để lấy mốc (dòng 1 và dòng 5 giống hệt nhau ⇒ khác dấu vân nhờ thứ tự lần xuất hiện); `pkg/` để thử `expandPaths` với `p*`.
