import { checkLogin, configured, issueToken, json } from '../lib/auth.js';

export async function POST(request) {
  if (!configured()) return json({ error: 'ADMIN_USER, ADMIN_PASS 환경 변수가 설정되지 않았다' }, 500);
  let body = {};
  try { body = await request.json(); } catch {}
  if (!checkLogin(body.user, body.pass)) {
    await new Promise((r) => setTimeout(r, 800)); // 무차별 대입을 늦춘다
    return json({ error: '아이디 또는 비밀번호가 맞지 않다' }, 401);
  }
  return json({ token: issueToken() });
}
