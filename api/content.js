// 사이트 내용(공연, 사진, 예매 링크)을 Vercel Blob에 JSON으로 저장한다.
// 저장할 때마다 새 파일(content/<시각>.json)을 만들고 가장 최근 것을 읽는다.
// 같은 파일을 덮어쓰면 CDN 캐시 때문에 한동안 예전 내용이 보일 수 있어서다. 최근 10개는 백업으로 남는다.
import { put, list, del } from '@vercel/blob';
import { isAdmin, json } from '../lib/auth.js';

const PREFIX = 'content/';
const KEEP = 10;

async function versions() {
  const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
  return blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1)); // 최신이 앞
}

export async function GET() {
  try {
    const all = await versions();
    if (!all.length) return json({});
    const r = await fetch(all[0].url);
    return json(await r.json());
  } catch (e) {
    return json({ error: 'Blob 저장소를 읽지 못했다. 프로젝트에 Blob 스토어가 연결됐는지 확인: ' + e.message }, 500);
  }
}

export async function POST(request) {
  if (!isAdmin(request)) return json({ error: '로그인이 필요하다' }, 401);
  const text = await request.text();
  if (text.length > 2_000_000) return json({ error: '내용이 너무 크다' }, 413);
  let data;
  try { data = JSON.parse(text); } catch { return json({ error: '형식이 잘못됐다' }, 400); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: '형식이 잘못됐다' }, 400);
  try {
    await put(`${PREFIX}${String(Date.now()).padStart(15, '0')}.json`, JSON.stringify(data), {
      access: 'public',
      contentType: 'application/json',
    });
    const old = (await versions()).slice(KEEP);
    if (old.length) await del(old.map((b) => b.url));
    return json({ ok: true });
  } catch (e) {
    return json({ error: '저장하지 못했다: ' + e.message }, 500);
  }
}
