# Bộ mẫu SC-USER-8 — app không tự mở route của lõi

<!-- [2026-12-04 09:07 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2 — bộ mẫu thử ngược của SC-USER-8 (BIZCITY-USERS-ROLES-v1.md R-USER-33) -->

`bad/` tự đăng ký `/api/v1/auth/login`, tiền tố `/api/v1/users` và `/api/v1/roles/:key` ⇒ phải bị bắt đúng ba chỗ ở `expect.json`.
`good/` chỉ có `wp-sso` / `dev-login` (được giữ tới khi lõi làm SSO), mã giao diện gọi `/api/v1/auth/login` và một tệp test ⇒ không được báo.
`node tools/users-check.mjs --self-test` chạy cả hai.
