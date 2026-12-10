// bộ mẫu SC-USER-8: giao diện GỌI route của lõi — không phải đăng ký (đúng)
export const login = (api: any, body: unknown) => api.post('/api/v1/auth/login', body);
