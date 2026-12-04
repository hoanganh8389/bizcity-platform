// bộ mẫu SC-USER-8: app tự làm quản trị người dùng / vai (sai)
export async function staff(app: any) {
  await app.register(async (r: any) => { r.get('/', async () => []); }, { prefix: "/api/v1/users" });
  app.patch(`/api/v1/roles/:key`, async () => ({ ok: true }));
}
