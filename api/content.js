// 사이트 내용(공연, 사진, 예매 링크)을 Vercel Blob에 JSON으로 저장한다.
// 저장할 때마다 새 파일(content/<시각>.json)을 만들고 가장 최근 것을 읽는다.
// 같은 파일을 덮어쓰면 CDN 캐시 때문에 한동안 예전 내용이 보일 수 있어서다. 최근 40개는 되돌리기용으로 남는다.
// 판 번호(시각)를 함께 주고받아, 다른 탭이나 기기에서 먼저 저장한 내용을 모르고 덮어쓰는 일을 막는다(409).
import { put, list, del } from '@vercel/blob';
import { isAdmin, json } from '../lib/auth.js';

const PREFIX = 'content/';
const KEEP = 40;
const verOf = (b) => (b ? b.pathname.slice(PREFIX.length).replace(/\.json$/, '') : '');

async function versions() {
  const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
  return blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1)); // 최신이 앞
}
const withVer = (data, ver) =>
  Response.json(data, { headers: { 'cache-control': 'no-store', 'x-content-version': ver } });

export async function GET(request) {
  const q = new URL(request.url).searchParams;
  try {
    if (q.has('versions') || q.has('v')) {
      if (!isAdmin(request)) return json({ error: '로그인이 필요하다' }, 401);
      const all = await versions();
      if (q.has('versions')) return json({ versions: all.map((b) => ({ v: verOf(b), size: b.size })) });
      const hit = all.find((b) => verOf(b) === q.get('v'));
      if (!hit) return json({ error: '그 저장본이 없다' }, 404);
      return json(await (await fetch(hit.url)).json());
    }
    const all = await versions();
    if (!all.length) return withVer({}, '');
    const r = await fetch(all[0].url);
    if (!r.ok) throw new Error('저장본을 받지 못했다 ' + r.status);
    return withVer(await r.json(), verOf(all[0]));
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
    const base = request.headers.get('x-base-version');
    const now = verOf((await versions())[0]);
    // 판 번호 없이 오는 것은 이 기능이 생기기 전에 열어 둔 관리자 화면이다. 덮어쓰지 못하게 막는다.
    if (base === null && now) return json({ error: '사이트가 새로 바뀌었다. 새로고침한 뒤 다시 저장해 달라' }, 409);
    if (base !== null && base !== now) return json({ error: '다른 곳에서 먼저 저장했다', conflict: true }, 409);
    const ver = String(Math.max(Date.now(), Number(now || 0) + 1)).padStart(15, '0');
    await put(`${PREFIX}${ver}.json`, JSON.stringify(data), { access: 'public', contentType: 'application/json' });
    const old = (await versions()).slice(KEEP);
    if (old.length) await del(old.map((b) => b.url));
    return json({ ok: true, version: ver });
  } catch (e) {
    return json({ error: '저장하지 못했다: ' + e.message }, 500);
  }
}
