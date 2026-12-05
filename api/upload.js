// 포스터와 활동 사진 업로드. 브라우저가 미리 JPEG로 줄여 보내므로 함수 요청 한도(4.5MB) 안에 들어온다.
import { put } from '@vercel/blob';
import { isAdmin, json } from '../lib/auth.js';

export async function POST(request) {
  if (!isAdmin(request)) return json({ error: '로그인이 필요하다' }, 401);
  if (!(request.headers.get('content-type') || '').startsWith('image/jpeg')) return json({ error: 'JPEG 이미지만 받는다' }, 415);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > 4_400_000) return json({ error: '이미지가 너무 크다' }, 413);
  try {
    const blob = await put(`images/${Date.now()}.jpg`, buf, {
      access: 'public',
      addRandomSuffix: true,
      contentType: 'image/jpeg',
    });
    return json({ url: blob.url });
  } catch (e) {
    return json({ error: '업로드하지 못했다: ' + e.message }, 500);
  }
}
