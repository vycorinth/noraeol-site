// 큰 파일(폰트, 포스터 영상)용. 함수 요청 한도(4.5MB)를 넘는 파일은 브라우저가 저장소로 직접 올린다.
// 여기서는 관리자인지 확인한 뒤, 정해진 경로·형식·크기로만 쓸 수 있는 10분짜리 업로드 토큰을 내준다.
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';
import { isAdmin, json } from '../lib/auth.js';

const TYPES = { 'video/mp4': ['videos', 'mp4', 200], 'video/webm': ['videos', 'webm', 200],
  'font/woff2': ['fonts', 'woff2', 40], 'font/woff': ['fonts', 'woff', 40], 'font/ttf': ['fonts', 'ttf', 40], 'font/otf': ['fonts', 'otf', 40] };

export async function POST(request) {
  if (!isAdmin(request)) return json({ error: '로그인이 필요하다' }, 401);
  let body = {};
  try { body = await request.json(); } catch (e) {}
  const type = String(body.type || '').toLowerCase();
  const kind = TYPES[type];
  if (!kind) return json({ error: 'mp4·webm 영상, woff2·woff·ttf·otf 폰트만 받는다' }, 415);
  const size = Number(body.size) || 0;
  if (size > kind[2] * 1024 * 1024) return json({ error: `파일이 너무 크다 (${kind[2]}MB까지)` }, 413);
  try {
    const pathname = `${kind[0]}/${Date.now()}.${kind[1]}`;
    const token = await generateClientTokenFromReadWriteToken({
      pathname,
      allowedContentTypes: [type],
      maximumSizeInBytes: kind[2] * 1024 * 1024,
      validUntil: Date.now() + 10 * 60 * 1000,
      addRandomSuffix: true,
    });
    return json({ token, pathname });
  } catch (e) {
    return json({ error: '업로드를 준비하지 못했다: ' + e.message }, 500);
  }
}
