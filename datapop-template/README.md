# 데이터팝 '0초 사건' Remotion 템플릿

그림은 ChatGPT(Codex 이미지) 키프레임, 모션·효과음·자막은 이 템플릿이 만든다.

## 폴더
- `src/Episode.tsx` 장면 4종(hook/count/compare/question) + 휙 전환 + 자막 한 줄 + 나레이션/BGM 덕킹 + 효과음 자동 배치
- `script.coffee.json` 대본 예시(공식 v2: 훅→오픈루프→근거→반전→두 선택지+예고→루프)
- `tools/build-timing.mjs` 나레이션 mp3의 무음 구간으로 문장·장면 시간을 잡아 episode.json 생성
- `public/sfx` 효과음(ffmpeg 합성, 저작권 없음): boom coin whoosh tick ding pop click
- `public/img` (저장소에 없음) GPT 키프레임 1024x1536, `public/Gmarket*.woff` (저장소에 없음)
- `public/audio/narr.mp3` Typecast 진우, `public/audio/bgm.mp3` Envato Elements 곡(12/7 사용자 지시, 라이선스 프로젝트명 DataPop Shorts로 등록 후 다운로드, 채널 권리 주장 해제 등록 확인)

## 한 편 만들기
1. 대본 JSON 작성(문장마다 tts=한글 숫자, sub=아라비아 숫자, 장면 시작 문장에 scene 번호)
2. Typecast 진우로 tts 문장들을 줄 바꿈해 생성 → `public/audio/narr.mp3`
3. `node tools/build-timing.mjs script.json public/audio/narr.mp3 episode.json`
4. `node render.mjs episode.json out.mp4` (확인용 정지 화면: `node render.mjs episode.json stills 0,60,150`)
5. `ffmpeg -i out.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 final.mp4`

## 효과음 규칙
훅=쾅+동전, 장면 전환=휙, 카운트=틱·끝 띵, 비교=아이콘마다 뿅, 질문=클릭 2번+띵. 더 넣을 땐 episode.json의 `sfx: [[초, "이름", 볼륨]]`.

## 장면 옵션 (12/7 추가)
- 입자(burst): coin, star, dot, leaf, drop / 비교 아이콘(icon): plane, sack(20kg 포대), star, dot, leaf, drop, coin
- compare: `n` 소수 가능(마지막 아이콘이 잘려 보임), `bigText`로 최종 숫자 표기 지정(예 "7.5")
- count: `cards: true`면 날짜 카드가 날아감(일수 세기용), 감소(from 100 → to 40)도 가능
- 예시: script.coffee.json(커피값), script.elephant-1208.json(코끼리, 데이터팝 색)
