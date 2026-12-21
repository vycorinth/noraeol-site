// 계단 아카이브가 포스터와 유튜브 썸네일을 같은 출처의 그림으로 읽을 수 있게 중계한다.
// 이 사이트의 Blob 저장소와 유튜브 썸네일 주소만 받고, 그림이 아니면 돌려주지 않는다.
export async function GET(request) {
  let t;
  try { t = new URL(new URL(request.url).searchParams.get('u') || ''); } catch (e) { return new Response('bad request', { status: 400 }); }
  const ok = t.protocol === 'https:' && (/\.public\.blob\.vercel-storage\.com$/.test(t.hostname) || t.hostname === 'i.ytimg.com');
  if (!ok) return new Response('forbidden', { status: 403 });
  const r = await fetch(t.href);
  if (!r.ok) return new Response('not found', { status: 404 });
  const type = r.headers.get('content-type') || '';
  if (!/^image\//.test(type)) return new Response('unsupported', { status: 415 });
  return new Response(r.body, { headers: { 'content-type': type, 'cache-control': 'public, max-age=86400, s-maxage=604800' } });
}
