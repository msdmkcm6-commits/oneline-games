// 나레이션 mp3 + script.json → episode.json (장면 시작·자막 시간 자동)
// 사용: node tools/build-timing.mjs script.json public/audio/narr.mp3 episode.json
// script.json: {base: {palette, audio, scenes:[장면 내용, start 없음]}, sentences: [{sub, tts, scene?}], tail: 0.8}
//  - sentence.scene = base.scenes 번호. 그 문장이 시작될 때 해당 장면 시작(첫 장면은 0초).
//  - base.scenes 마지막이 loop:true 면 끝 tail초 동안 첫 화면으로 돌아가 루프.
//  - 문장 경계 = 나레이션에서 가장 긴 무음 (문장 수-1)개.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
const [, , scriptPath, narrPath, outPath] = process.argv;
const sc = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const ff = process.env.FFMPEG || 'ffmpeg';
const r = spawnSync(ff, ['-hide_banner', '-i', narrPath, '-af', 'silencedetect=noise=-38dB:d=0.12', '-f', 'null', '-'], {encoding: 'utf8'});
const txt = r.stderr || '';
const dur = Number((txt.match(/Duration: (\d+):(\d+):([\d.]+)/) || []).slice(1).reduce((a, v, i) => a + Number(v) * [3600, 60, 1][i], 0));
const sil = [];
let s0 = null;
for (const line of txt.split('\n')) {
  const a = line.match(/silence_start: ([\d.]+)/); if (a) s0 = Number(a[1]);
  const b = line.match(/silence_end: ([\d.]+)/); if (b && s0 !== null) { sil.push([s0, Number(b[1])]); s0 = null; }
}
const lead = sil.length && sil[0][0] < 0.05 ? sil.shift()[1] : 0;          // 앞 무음
const trail = sil.length && sil[sil.length - 1][1] > dur - 0.05 ? sil.pop()[0] : dur; // 뒤 무음
const N = sc.sentences.length;
if (sil.length < N - 1) { console.error(`무음 ${sil.length}개 < 문장 경계 ${N - 1}개. 문장 사이 쉼을 늘리거나 noise 값을 조정하세요.`); process.exit(1); }
const cuts = [...sil].sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).slice(0, N - 1).sort((x, y) => x[0] - y[0]);
const seg = sc.sentences.map((_, i) => [i === 0 ? lead : cuts[i - 1][1], i === N - 1 ? trail : cuts[i][0]]);
const shift = lead; // 나레이션 앞 무음 제거 대신 영상 0초에 맞춤 → 오디오는 -lead 만큼 당김
const r2 = (x) => Math.round(x * 100) / 100;
const subs = seg.map(([a, b], i) => [r2(Math.max(0, a - shift - 0.05)), r2(i < N - 1 ? seg[i + 1][0] - shift - 0.05 : b - shift + 0.3), sc.sentences[i].sub]);
const base = JSON.parse(JSON.stringify(sc.base));
const starts = {0: 0};
sc.sentences.forEach((s, i) => { if (s.scene !== undefined && s.scene > 0) starts[s.scene] = r2(Math.max(0.3, seg[i][0] - shift - 0.12)); });
const tail = sc.tail ?? 0.8;
const speechEnd = r2(trail - shift + 0.45);
base.scenes.forEach((s, i) => {
  if (s.loop) s.start = speechEnd; else if (starts[i] === undefined) { console.error(`장면 ${i} 시작 문장이 없습니다`); process.exit(1); } else s.start = starts[i];
});
const last = base.scenes[base.scenes.length - 1];
const duration = r2(last.loop ? speechEnd + tail : speechEnd + 0.3);
const ep = {...base, transition: sc.transition || base.transition, duration, subs, audio: {...base.audio, narrOffset: r2(shift)}};
fs.writeFileSync(outPath, JSON.stringify(ep, null, 2));
console.log(`길이 ${duration}s, 나레이션 ${r2(dur)}s(앞 무음 ${r2(shift)}s)`);
seg.forEach(([a, b], i) => console.log(`${String(i + 1).padStart(2)} ${r2(a - shift)}–${r2(b - shift)}s ${sc.sentences[i].sub}`));
