// bộ mẫu SC-USER-8: app tự làm đăng nhập (sai)
export function authRoutes(app: any) {
  app.post('/api/v1/auth/login', async () => ({ ok: true }));
  app.get('/api/v1/auth/wp-sso', async () => ({ ok: true }));
}
