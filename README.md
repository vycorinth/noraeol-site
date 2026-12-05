# 노래얼 공연 안내 사이트

고려대학교 중앙노래패 노래얼의 공연 소개·예매·기록 사이트. Vercel에 올려 쓰는 구성임.

## 구성

- `index.html` — 사이트 전체(화면, 디자인, 관리자 모드)
- `api/login.js` — 관리자 로그인 검사
- `api/content.js` — 공연·사진·예매 링크 읽기/저장 (Vercel Blob)
- `api/upload.js` — 포스터·사진 업로드 (Vercel Blob)
- `api/youtube.js` — 유튜브 플레이리스트·영상 설명 불러오기
- `lib/auth.js` — 인증 공용 코드

## 배포 순서

1. 이 폴더를 GitHub 저장소에 올리고 Vercel에서 Import 함 (또는 폴더에서 `npx vercel` 실행). Framework Preset은 Other로 둠
2. Vercel 프로젝트의 Storage 탭에서 Blob 스토어를 Public으로 새로 만들어 이 프로젝트에 연결함. `BLOB_READ_WRITE_TOKEN`이 자동으로 들어감
3. Settings → Environment Variables에 아래 값을 넣음
   - `ADMIN_USER` — 관리자 아이디
   - `ADMIN_PASS` — 관리자 비밀번호
   - `YOUTUBE_API_KEY` — 유튜브 불러오기를 쓸 때만 필요. Google Cloud Console에서 YouTube Data API v3를 켜고 API 키를 만들면 됨(무료 할당량으로 충분함)
   - `YOUTUBE_CHANNEL_ID` — 넣지 않으면 @noraeol 채널(UC5Spaj4QmgEfXwEeZndQt1A)을 씀
4. 환경 변수를 넣은 뒤 Redeploy 함

## 관리자 모드 사용

- 사이트 맨 아래 '관리자' 링크, 또는 주소 뒤에 `#admin`
- 예매 링크: 구글 폼 주소를 붙여 넣고 저장하면 예매 버튼이 바로 바뀜
- 이전 공연: '유튜브 채널의 플레이리스트 불러오기' → 플레이리스트 하나를 골라 '공연으로 만들기' → 내용 확인, 포스터 올리기 → 저장. 영상 제목은 셋리스트로, 영상 설명란(세션 명단 등)은 영상별 설명으로 들어감
- 포스터: 인스타그램에서 자동으로 가져올 수 없어 파일을 직접 올려야 함
- 다가오는 공연: 공연을 추가하면서 '다가오는 공연으로 지정'을 체크하면 첫 화면에 걸림

## 알아둘 점

- 아이디·비밀번호는 코드에 없고 환경 변수에만 있음. 저장소를 공개해도 노출되지 않음
- 내용은 저장할 때마다 Blob의 `content/` 아래 새 파일로 쌓이고 최근 10개가 백업으로 남음
- 삭제한 사진·포스터 파일은 Blob에 그대로 남음. 필요하면 Vercel Storage 화면에서 지움
