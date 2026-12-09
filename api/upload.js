// 포스터·활동 사진·밴드 로고(JPEG), 포스터 영상(mp4/webm), 사이트 폰트(woff2/woff/ttf/otf) 업로드.
// 이미지는 브라우저가 미리 JPEG로 줄여 보낸다. 영상은 함수 요청 한도(4.5MB) 때문에 4.4MB까지만 받는다.
import { put } from '@vercel/blob';
import { isAdmin, json } from '../lib/auth.js';

const TYPES = { 'image/jpeg': ['images', 'jpg'], 'video/mp4': ['videos', 'mp4'], 'video/webm': ['videos', 'webm'],
  'font/woff2': ['fonts', 'woff2'], 'font/woff': ['fonts', 'woff'], 'font/ttf': ['fonts', 'ttf'], 'font/otf': ['fonts', 'otf'] };

export async function POST(request) {
  if (!isAdmin(request)) return json({ error: '로그인이 필요하다' }, 401);
  const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const kind = TYPES[type];
  if (!kind) return json({ error: 'JPEG 이미지, mp4·webm 영상, woff2·woff·ttf·otf 폰트만 받는다' }, 415);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > 4_400_000) return json({ error: '파일이 너무 크다 (4.4MB까지)' }, 413);
  try {
    const blob = await put(`${kind[0]}/${Date.now()}.${kind[1]}`, buf, {
      access: 'public',
      addRandomSuffix: true,
      contentType: type,
    });
    return json({ url: blob.url });
  } catch (e) {
    return json({ error: '업로드하지 못했다: ' + e.message }, 500);
  }
}
