// 유튜브 채널의 플레이리스트와 영상(제목, 설명란)을 가져온다. 관리자만 호출할 수 있다.
// YouTube Data API v3 키(YOUTUBE_API_KEY)가 필요하다.
import { isAdmin, json } from '../lib/auth.js';

const API = 'https://www.googleapis.com/youtube/v3/';
const CHANNEL = process.env.YOUTUBE_CHANNEL_ID || 'UC5Spaj4QmgEfXwEeZndQt1A'; // @noraeol

async function yt(path, params) {
  const q = new URLSearchParams({ ...params, key: process.env.YOUTUBE_API_KEY });
  const r = await fetch(`${API}${path}?${q}`);
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message || `YouTube API ${r.status}`);
  return j;
}

export async function GET(request) {
  if (!isAdmin(request)) return json({ error: '로그인이 필요하다' }, 401);
  if (!process.env.YOUTUBE_API_KEY) return json({ error: 'YOUTUBE_API_KEY 환경 변수가 설정되지 않았다' }, 501);
  const params = new URL(request.url).searchParams;
  const id = params.get('playlist');
  const videoIds = (params.get('videos') || '').split(',').filter((v) => /^[\w-]{11}$/.test(v)).slice(0, 50);
  try {
    if (videoIds.length) {
      // 영상 제목과 업로드 날짜를 가져온다(얼로그 목록용)
      const j = await yt('videos', { part: 'snippet', id: videoIds.join(','), maxResults: '50' });
      return json({ videos: (j.items || []).map((v) => ({ id: v.id, title: v.snippet?.title || '', published: v.snippet?.publishedAt || '' })) });
    }
    if (!id) {
      const playlists = [];
      let pageToken;
      for (let i = 0; i < 4; i++) {
        const j = await yt('playlists', { part: 'snippet,contentDetails', channelId: CHANNEL, maxResults: '50', ...(pageToken && { pageToken }) });
        for (const p of j.items || []) playlists.push({ id: p.id, title: p.snippet?.title || '', count: p.contentDetails?.itemCount ?? 0 });
        pageToken = j.nextPageToken;
        if (!pageToken) break;
      }
      return json({ playlists });
    }
    if (!/^[\w-]+$/.test(id)) return json({ error: '플레이리스트 주소가 잘못됐다' }, 400);
    const info = (await yt('playlists', { part: 'snippet', id })).items?.[0];
    if (!info) return json({ error: '플레이리스트를 찾지 못했다(비공개일 수 있다)' }, 404);
    const videos = [];
    let pageToken;
    for (let i = 0; i < 4; i++) {
      const j = await yt('playlistItems', { part: 'snippet,contentDetails', playlistId: id, maxResults: '50', ...(pageToken && { pageToken }) });
      for (const v of j.items || []) {
        const vid = v.contentDetails?.videoId || v.snippet?.resourceId?.videoId;
        if (!vid || v.snippet?.title === 'Private video' || v.snippet?.title === 'Deleted video') continue;
        videos.push({ id: vid, title: v.snippet?.title || '', description: v.snippet?.description || '', published: v.contentDetails?.videoPublishedAt || '' });
      }
      pageToken = j.nextPageToken;
      if (!pageToken) break;
    }
    const date = videos.map((v) => v.published).filter(Boolean).sort()[0] || '';
    return json({ title: info.snippet?.title || '', description: info.snippet?.description || '', date, videos });
  } catch (e) {
    return json({ error: e.message }, 502);
  }
}
