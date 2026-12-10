// bộ mẫu SC-USER-8: wp-sso được giữ ở app tới khi lõi làm SSO (đúng)
export function sso(app: any) {
  app.get('/api/v1/auth/wp-sso', async () => ({ ok: true }));
  app.post("/api/v1/auth/wp-sso/callback", async () => ({ ok: true }));
}
export function dev(app: any) {
  app.post('/api/v1/auth/dev-login', async () => ({ ok: true }));
}
