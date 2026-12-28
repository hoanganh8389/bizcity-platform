// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer platform
// [2026-12-04 09:07 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2 — hàm tham chiếu của bizcity_users@1 1.2.0 phần đăng nhập / phiên / mã một lần
//   (BIZCITY-USERS-ROLES-v1.md §10–§15): chính sách mật khẩu, lịch tạm khoá, băm mã, khoá bộ hãm, xoay vé làm mới, mã một lần,
//   trạng thái suy ra, kết quả đăng nhập không lộ tài khoản. Thuần, không phụ thuộc gói ngoài (R-PLAT-5). Vector ở
//   schema/users/vectors/auth-algorithms.vectors.json lấy đáp án từ đây; open-core (TypeScript) và app PHP phải ra cùng kết quả.
import { createHash } from 'node:crypto';

/** Hằng số của chuẩn 1.2.0 (§13). Cài đặt đơn vị chỉ được siết chặt hơn, không nới (R-USER-27). */
export const POLICY = Object.freeze({
  passwordMinLength: 10,
  passwordMaxLength: 128,
  accessTokenSeconds: 30 * 60,
  refreshIdleSeconds: 14 * 86400,
  refreshAbsoluteSeconds: 30 * 86400,
  refreshGraceSeconds: 30, // [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 — R-USER-39
  lockoutThreshold: 5,
  lockoutBaseSeconds: 15 * 60,
  lockoutMaxSeconds: 24 * 3600,
  stepUpSeconds: 10 * 60,
  tokenTtlSeconds: { invite: 72 * 3600, password_reset: 30 * 60, signup_verify: 24 * 3600 },
});

/* ── 1. Chính sách mật khẩu (§13.1) ── */

/** Độ dài = số điểm mã Unicode sau NFC (ký tự tổ hợp "ậ" viết rời hay liền đều là 1). */
export const passwordLength = (pw) => [...pw.normalize('NFC')].length;
/** Dạng so sánh: NFKC + chữ thường (chữ toàn độ rộng "１２３" ≡ "123"). Chỉ để so, không bao giờ để băm hay lưu. */
export const foldForCompare = (s) => s.normalize('NFKC').toLowerCase();

/**
 * Kiểm mật khẩu mới. Trả null nếu đạt, hoặc `details.rule` của AUTH_PASSWORD_WEAK. Thứ tự kiểm cố định (vector dựa vào thứ tự):
 * length_max → length_min → same_as_email → same_as_tenant → common. Không có luật thành phần (chữ hoa / số / ký tự đặc biệt).
 * `common` = danh sách mật khẩu phổ biến (đã ở dạng foldForCompare). Không cắt khoảng trắng: khoảng trắng là ký tự hợp lệ.
 */
export function checkPassword(pw, { email = '', tenantName = '', common = [], minLength = POLICY.passwordMinLength } = {}) {
  if (typeof pw !== 'string') return 'length_min';
  const min = Math.max(POLICY.passwordMinLength, minLength);
  const n = passwordLength(pw);
  if (n > POLICY.passwordMaxLength) return 'length_max';
  if (n < min) return 'length_min';
  const f = foldForCompare(pw);
  const e = foldForCompare(email.trim());
  if (e && (f === e || f === e.split('@')[0])) return 'same_as_email';
  if (tenantName && f === foldForCompare(tenantName.trim())) return 'same_as_tenant';
  if (common.map(foldForCompare).includes(f)) return 'common';
  return null;
}

/* ── 2. Tạm khoá (§14.2) ── */

/**
 * Số giây tạm khoá đặt ra khi bộ đếm sai liên tiếp vừa lên `failures` (đếm từ lần đúng gần nhất / lần quản trị gỡ).
 * Khoá ở mỗi bội số của ngưỡng: lần khoá thứ k = min(base × 2^(k−1), max). Không phải bội số ⇒ 0 (không khoá mới).
 */
export function lockoutSeconds(failures, { threshold = POLICY.lockoutThreshold, base = POLICY.lockoutBaseSeconds, max = POLICY.lockoutMaxSeconds } = {}) {
  if (!Number.isInteger(failures) || failures < threshold || failures % threshold !== 0) return 0;
  const k = failures / threshold;
  return Math.min(base * 2 ** (k - 1), max);
}

/* ── 3. Mã bí mật và băm (§14.3) ── */

/** Mã thô hợp lệ: 32 byte ngẫu nhiên, base64url không đệm = đúng 43 ký tự. */
export const RAW_TOKEN = /^[A-Za-z0-9_-]{43}$/;
/** Băm lưu CSDL: sha256 hex chữ thường trên byte UTF-8 của CHUỖI mã đúng như gửi (không giải base64). */
export const tokenHash = (raw) => createHash('sha256').update(raw, 'utf8').digest('hex');

/* ── 4. Khoá bộ hãm (§14.2) ── */

/** Email để đếm / băm: bỏ khoảng trắng hai đầu, NFKC, chữ thường. */
export const normEmail = (email) => email.trim().normalize('NFKC').toLowerCase();

/** IP để đếm: IPv4 giữ nguyên; IPv6 gộp theo /64 (bốn nhóm đầu, viết đủ 4 chữ hex thường) + "::/64"; IPv4 ánh xạ trong IPv6 ⇒ IPv4. */
export function normIp(ip) {
  const s = ip.trim().toLowerCase();
  const v4 = /^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/.exec(s);
  if (v4) return v4[1].split('.').map((x) => String(Number(x))).join('.');
  const [head, tail = ''] = s.split('::');
  const h = head ? head.split(':') : [];
  const t = s.includes('::') ? (tail ? tail.split(':') : []) : [];
  const groups = s.includes('::') ? [...h, ...Array(8 - h.length - t.length).fill('0'), ...t] : h;
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) throw new Error('IP không hợp lệ: ' + ip);
  return groups.slice(0, 4).map((g) => g.padStart(4, '0')).join(':') + '::/64';
}

/** Khoá bộ hãm = sha256 hex của các phần nối bằng "\n": `<loại>\n<tenant>\n<email>` hoặc `<loại>\n<ip>`. Không lưu email / IP rõ. */
export function bucketHash(kind, parts) {
  return createHash('sha256').update([kind, ...parts].join('\n'), 'utf8').digest('hex');
}
/** Cửa sổ cố định: đầu cửa sổ (giây Unix) chứa thời điểm `nowSec`. */
export const windowStart = (nowSec, windowSec) => Math.floor(nowSec / windowSec) * windowSec;

/** Bộ hãm chuẩn (§14.2). `retry` = giây còn lại tới hết cửa sổ khi vượt. */
export const THROTTLES = Object.freeze({
  'login.ip': { limit: 50, windowSec: 900 },
  'forgot.email': { limit: 3, windowSec: 3600 },
  'register.ip': { limit: 10, windowSec: 3600 },
  'token.ip': { limit: 30, windowSec: 900 },
});
/** Lần thứ `count` trong cửa sổ (đã gồm lần này) có vượt không. */
export function throttleDecision(kind, count, nowSec) {
  const t = THROTTLES[kind];
  if (!t) throw new Error('bộ hãm lạ: ' + kind);
  if (count <= t.limit) return { allowed: true };
  return { allowed: false, retryAfterSec: windowStart(nowSec, t.windowSec) + t.windowSec - nowSec };
}

// [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 — bộ hãm dò mật khẩu change-password.user / stepup.user (R-USER-36)
/* ── 4b. Dò mật khẩu ở người đã đăng nhập (§14.2, R-USER-36) ── */

/**
 * Hai bộ hãm theo (tenant, người dùng) cho việc dò mật khẩu hiện tại: change-password.user (sai currentPassword khi đổi mật khẩu) và
 * stepup.user (sai confirmPassword khi xác thực lại). Dùng CHUNG số của tạm khoá đăng nhập (lockoutSeconds: 5 lần ⇒ 15 phút, gấp đôi, trần 24 giờ),
 * mỗi bộ đếm riêng, không dùng cửa sổ cố định. Khoá đếm = bucketHash(kind, [tenant, userId]).
 */
export const GUESS_BUCKETS = Object.freeze({ 'change-password.user': { keyedBy: ['tenant', 'user'] }, 'stepup.user': { keyedBy: ['tenant', 'user'] } });

/**
 * a = { kind, lockedUntil (giây | null), nowSec, passwordOk, failuresBefore }.
 * Thứ tự: đang tạm khoá (không kiểm mật khẩu, không đếm) → sai (đếm; lần chạm ngưỡng khoá luôn) → đúng (bộ đếm của bộ này về 0).
 * Sai mà chưa chạm ngưỡng: 401 AUTH_INVALID_CREDENTIALS (cả hai bộ; không lý do mới).
 */
export function guessOutcome(a) {
  if (!GUESS_BUCKETS[a.kind]) throw new Error('bộ hãm lạ: ' + a.kind);
  if (a.lockedUntil != null && a.lockedUntil > a.nowSec) {
    return { http: 429, code: 'RATE_LIMITED', reason: 'AUTH_TEMPORARILY_LOCKED', retryAfterSec: a.lockedUntil - a.nowSec, failuresAfter: a.failuresBefore };
  }
  if (a.passwordOk) return { http: 200, failuresAfter: 0 };
  const failuresAfter = a.failuresBefore + 1;
  const lock = lockoutSeconds(failuresAfter);
  if (lock) return { http: 429, code: 'RATE_LIMITED', reason: 'AUTH_TEMPORARILY_LOCKED', retryAfterSec: lock, failuresAfter, lockSeconds: lock };
  return { http: 401, code: 'UNAUTHORIZED', reason: 'AUTH_INVALID_CREDENTIALS', failuresAfter };
}

/* ── 5. Kết quả đăng nhập (§10.1, §14.1) ── */

/**
 * a = { ipCount, accountLockedUntil (giây | null), nowSec, userExists, passwordOk, isActive, signupPending, mustChangePassword, failuresBefore }
 * Trả { http, code, reason?, retryAfterSec?, failuresAfter, lockSeconds? , mustChangePassword? }.
 * Thứ tự: bộ hãm IP → đang tạm khoá (không kiểm mật khẩu, không đếm) → sai (đếm, có thể khoá ngay) → khoá / chờ duyệt (chỉ khi đúng mật khẩu; không đặt lại bộ đếm) → đạt (bộ đếm về 0).
 * Email không tồn tại đi đúng nhánh "sai": cùng mã, cùng đếm, cùng khoá (không lộ tài khoản).
 */
export function loginOutcome(a) {
  const ip = throttleDecision('login.ip', a.ipCount, a.nowSec);
  if (!ip.allowed) return { http: 429, code: 'RATE_LIMITED', reason: 'AUTH_THROTTLED', retryAfterSec: ip.retryAfterSec, failuresAfter: a.failuresBefore };
  if (a.accountLockedUntil != null && a.accountLockedUntil > a.nowSec) {
    return { http: 429, code: 'RATE_LIMITED', reason: 'AUTH_TEMPORARILY_LOCKED', retryAfterSec: a.accountLockedUntil - a.nowSec, failuresAfter: a.failuresBefore };
  }
  if (!a.userExists || !a.passwordOk) {
    const failuresAfter = a.failuresBefore + 1;
    const lock = lockoutSeconds(failuresAfter);
    if (lock) return { http: 429, code: 'RATE_LIMITED', reason: 'AUTH_TEMPORARILY_LOCKED', retryAfterSec: lock, failuresAfter, lockSeconds: lock };
    return { http: 401, code: 'UNAUTHORIZED', reason: 'AUTH_INVALID_CREDENTIALS', failuresAfter };
  }
  if (!a.isActive) return { http: 401, code: 'UNAUTHORIZED', reason: 'AUTH_ACCOUNT_DISABLED', failuresAfter: a.failuresBefore };
  return { http: 200, failuresAfter: 0, mustChangePassword: !!a.mustChangePassword };
}

/* ── 6. Vé làm mới (§11) ── */

/** Hạn của một vé làm mới mới cấp: sớm hơn của (đầu họ + 30 ngày) và (lúc cấp + 14 ngày). */
export const refreshExpiresAt = (familyStartSec, nowSec) => Math.min(familyStartSec + POLICY.refreshAbsoluteSeconds, nowSec + POLICY.refreshIdleSeconds);

/**
 * Dòng user_sessions tìm theo băm vé gửi lên (null = không có). row = { revokedReason: null | 'rotated' | 'logout' | 'refresh_reused' | …,
 * expiresAt, familyStart, userActive, sessionVersionOk, rotatedAgoSec?, familyLive? }.
 * [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 — rotatedAgoSec = giây từ lúc xoay (rỗng ⇒ không có khoảng cho phép); familyLive = họ còn dòng chưa thu hồi, chưa hết hạn.
 * Trả { outcome: 'rotate', newExpiresAt } | { outcome: 'access_only' } (chỉ một vé truy cập, R-USER-39) | { outcome: 'revoke_family', reason: 'AUTH_REFRESH_REUSED' } | { outcome: 'reject', reason: 'AUTH_SESSION_REVOKED', revoke? }.
 */
export function refreshDecision(row, nowSec) {
  if (!row) return { outcome: 'reject', reason: 'AUTH_SESSION_REVOKED' };
  const grace = row.revokedReason === 'rotated' && row.rotatedAgoSec != null && row.rotatedAgoSec <= POLICY.refreshGraceSeconds;
  if (row.revokedReason === 'rotated' && !grace) return { outcome: 'revoke_family', reason: 'AUTH_REFRESH_REUSED' };
  if (grace ? !row.familyLive : row.revokedReason) return { outcome: 'reject', reason: 'AUTH_SESSION_REVOKED' };
  if (row.expiresAt <= nowSec) return { outcome: 'reject', reason: 'AUTH_SESSION_REVOKED', revoke: 'expired' };
  if (!row.userActive || !row.sessionVersionOk) return { outcome: 'reject', reason: 'AUTH_SESSION_REVOKED', revoke: 'user_state' };
  return grace ? { outcome: 'access_only' } : { outcome: 'rotate', newExpiresAt: refreshExpiresAt(row.familyStart, nowSec) };
}

/* ── 7. Mã một lần (§12) ── */

/** row = { kind, expiresAt, usedAt, revokedAt } tìm theo băm (null = không có). Mọi trường hợp hỏng cùng một lý do. */
export function oneTimeTokenDecision(row, expectKind, nowSec) {
  if (!row || row.kind !== expectKind || row.usedAt != null || row.revokedAt != null || row.expiresAt <= nowSec) return { ok: false, reason: 'AUTH_TOKEN_INVALID' };
  return { ok: true };
}
export const oneTimeTokenExpiresAt = (kind, nowSec) => nowSec + POLICY.tokenTtlSeconds[kind];

/* ── 8. Trạng thái suy ra (§15.1) ── */

/** u = { is_active, password_set_at, invited_at, must_change_password, locked_until (giây | null), signup_pending }. Ưu tiên từ trên xuống. */
export function userStatus(u, nowSec) {
  if (!u.is_active && u.signup_pending) return 'pending_approval';
  if (!u.is_active) return 'locked';
  if (u.password_set_at == null) return 'invited';
  if (u.locked_until != null && u.locked_until > nowSec) return 'temporarily_locked';
  if (u.must_change_password) return 'must_change_password';
  return 'active';
}

/* ── 9. Xác thực lại (§14.4) ── */

/** Lần nhập lại mật khẩu còn hiệu lực khi 0 ≤ now − confirmedAt ≤ 600 giây. */
export const stepUpValid = (confirmedAtSec, nowSec) => confirmedAtSec != null && nowSec - confirmedAtSec >= 0 && nowSec - confirmedAtSec <= POLICY.stepUpSeconds;
