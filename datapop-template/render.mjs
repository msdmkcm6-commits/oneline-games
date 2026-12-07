// 사용: node render.mjs episode.json out.mp4   |  node render.mjs episode.json stills 0,60,150
// 윈도 PC에선 REMOTION_CHROME 없이 실행(기본 브라우저 자동 다운로드), 클라우드에선 아래 exe 사용
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition, renderStill} from '@remotion/renderer';
import fs from 'node:fs';
const exe = process.env.REMOTION_CHROME || (fs.existsSync('/opt/pw-browsers') ? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell' : undefined);
const [, , propsPath, out, frames] = process.argv;
const inputProps = JSON.parse(fs.readFileSync(propsPath, 'utf8'));
const serveUrl = await bundle({entryPoint: new URL('./src/index.ts', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), publicDir: new URL('./public', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')});
const composition = await selectComposition({serveUrl, id: 'Episode', inputProps, browserExecutable: exe});
if (out === 'stills') {
  fs.mkdirSync('stills', {recursive: true});
  for (const fr of (frames || '0,60,150,240,330,420,520,600').split(',')) await renderStill({serveUrl, composition, frame: +fr, output: `stills/${fr}.png`, inputProps, browserExecutable: exe, scale: 0.33});
} else {
  await renderMedia({serveUrl, composition, codec: 'h264', outputLocation: out, inputProps, browserExecutable: exe, crf: 18, audioCodec: 'aac', audioBitrate: '192k'});
}
console.log('done');
