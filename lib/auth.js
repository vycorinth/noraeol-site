// 관리자 인증 공용 코드. 아이디와 비밀번호는 코드가 아니라 Vercel 환경 변수(ADMIN_USER, ADMIN_PASS)에 둔다.
import { createHmac, timingSafeEqual } from 'node:crypto';

const eq = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
const key = () => `${process.env.ADMIN_USER}\n${process.env.ADMIN_PASS}`;
const sign = (exp) => createHmac('sha256', key()).update(String(exp)).digest('hex');

export const configured = () => Boolean(process.env.ADMIN_USER && process.env.ADMIN_PASS);

export function checkLogin(user, pass) {
  if (!configured()) return false;
  const u = eq(user ?? '', process.env.ADMIN_USER);
  const p = eq(pass ?? '', process.env.ADMIN_PASS);
  return u && p;
}

// 12시간짜리 토큰: "만료시각.서명"
export function issueToken() {
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  return `${exp}.${sign(exp)}`;
}

export function isAdmin(request) {
  if (!configured()) return false;
  const m = /^Bearer (\d+)\.([0-9a-f]+)$/.exec(request.headers.get('authorization') || '');
  return Boolean(m) && Number(m[1]) > Date.now() && eq(m[2], sign(m[1]));
}

export const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
