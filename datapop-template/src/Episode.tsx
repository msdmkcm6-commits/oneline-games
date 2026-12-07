// 데이터팝 '0초 사건' 템플릿 — 그림은 ChatGPT(Codex 이미지) 키프레임, 모션은 Remotion.
// episode.json 하나로 장면·문구·숫자·자막·오디오를 정한다. 장면 종류: hook / count / compare / question.
import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Sequence, Easing, random} from 'remotion';

type Pal = {ink: string; accent: string; accent2: string; light: string; whip: string[]};
type Scene = {type: 'hook' | 'count' | 'compare' | 'question' | 'units' | 'vs' | 'bar'; start: number; img: string; [k: string]: any};
export type EpisodeProps = {duration: number; palette: Pal; audio: {narr?: string; bgm?: string; bgmVolume?: number; duckTo?: number; sfxVolume?: number; narrOffset?: number}; scenes: Scene[]; subs: [number, number, string][]; transition?: 'whip' | 'cut'; sfx?: [number, string, number?][]};

// 효과음 자동 배치: 훅=쾅+동전, 전환=휙, 숫자=틱·끝 띵, 비교=아이콘마다 뿅, 질문=클릭+띵. sfx 배열로 추가 가능([초, 이름, 볼륨]).
type Hit = {f: number; name: string; vol: number};
const buildSfx = (scenes: Scene[], total: number, extra: [number, string, number?][] = []): Hit[] => {
  const out: Hit[] = [];
  scenes.forEach((s, i) => {
    const st = Math.round(s.start * 30);
    if (i > 0 && !s.loop) out.push({f: st - 3, name: 'whoosh', vol: 0.45});
    if (['units', 'vs', 'bar'].includes(s.type)) out.push({f: st + 1, name: 'boom', vol: 0.35});
    if (s.type === 'units') for (let k = 0; k < 6; k++) out.push({f: st + 6 + k * 4, name: 'tick', vol: 0.3});
    if (s.type === 'vs') { out.push({f: st + 6, name: 'pop', vol: 0.5}); out.push({f: st + 14, name: 'click', vol: 0.6}); out.push({f: st + 18, name: 'pop', vol: 0.5}); }
    if (s.type === 'bar') out.push({f: st + 30, name: 'ding', vol: 0.5});
    if (s.type === 'hook' && !s.loop) { out.push({f: st, name: 'boom', vol: 0.9}); out.push({f: st + 2, name: 'coin', vol: 0.6}); }
    if (s.type === 'count') {
      const c0 = st + 12, c1 = c0 + Math.round((s.countDur || 2.6) * 30);
      for (let k = c0; k < c1 - 4; k += 9) out.push({f: k, name: 'tick', vol: 0.35});
      out.push({f: c1, name: 'ding', vol: 0.7});
    }
    if (s.type === 'compare') {
      out.push({f: st + 8, name: 'boom', vol: 0.5});
      const N = Math.min(10, s.n);
      for (let k = 0; k < N; k++) out.push({f: st + 22 + k * 4, name: 'pop', vol: 0.4});
    }
    if (s.type === 'question') { out.push({f: st + 40, name: 'click', vol: 0.8}); out.push({f: st + 60, name: 'click', vol: 0.8}); out.push({f: st + 62, name: 'ding', vol: 0.5}); }
  });
  extra.forEach(([t, name, vol]) => out.push({f: Math.round(t * 30), name, vol: vol ?? 0.6}));
  return out.filter((h) => h.f >= 0 && h.f < total - 2);
};

const FPS = 30;
const font = "'GM', sans-serif";
const fontFace = `
@font-face{font-family:'GM';src:url(${staticFile('GmarketSansBold.woff')});font-weight:700}
@font-face{font-family:'GM';src:url(${staticFile('GmarketSansMedium.woff')});font-weight:500}`;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const fmt = (n: number) => Math.round(n).toLocaleString('ko-KR');
const P = React.createContext<Pal>({ink: '#1E2333', accent: '#FF4B3E', accent2: '#FFD23F', light: '#FFF6E6', whip: ['#2F6BFF']});

// ---------- 공통 부품 ----------
const Shake: React.FC<{at: number; amp?: number; len?: number; children: React.ReactNode}> = ({at, amp = 26, len = 14, children}) => {
  const f = useCurrentFrame();
  const t = f - at;
  const k = t >= 0 && t < len ? (1 - t / len) * amp : 0;
  return <AbsoluteFill style={{transform: `translate(${k * (random('sx' + f) - 0.5) * 2}px,${k * (random('sy' + f) - 0.5) * 2}px)`}}>{children}</AbsoluteFill>;
};

const Art: React.FC<{src: string; dur: number; from?: number; to?: number; panX?: number; y?: number; fill?: string}> = ({src, dur, from = 1.2, to = 1.06, panX = 0, y = 0, fill = '#EEF4FC'}) => {
  const shrink = Math.min(from, to) < 1.02;
  const f = useCurrentFrame();
  const s = interpolate(f, [0, dur], [from, to], {...clamp, easing: Easing.out(Easing.cubic)});
  const x = interpolate(f, [0, dur], [panX, 0], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      {shrink ? <AbsoluteFill style={{background: fill}} /> : null}
      <Img src={staticFile(src)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${x}px,${y}px) scale(${s})`, ...(shrink ? {WebkitMaskImage: 'linear-gradient(to right, transparent, #000 5%, #000 95%, transparent), linear-gradient(to bottom, transparent, #000 4%, #000 96%, transparent)', WebkitMaskComposite: 'source-in', maskComposite: 'intersect'} : {})}} />
    </AbsoluteFill>
  );
};

const Particle: React.FC<{kind: string; size: number; i: number}> = ({kind, size, i}) => {
  const pal = React.useContext(P);
  if (kind === 'star')
    return <svg width={size} height={size} viewBox="0 0 100 100"><path d="M50 4 L62 38 L98 40 L70 62 L80 96 L50 76 L20 96 L30 62 L2 40 L38 38Z" fill={i % 2 ? pal.accent2 : '#fff'} stroke={pal.ink} strokeWidth="7" strokeLinejoin="round" /></svg>;
  if (kind === 'dot')
    return <svg width={size} height={size} viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill={i % 2 ? pal.accent : pal.accent2} stroke={pal.ink} strokeWidth="8" /></svg>;
  if (kind === 'leaf')
    return <svg width={size} height={size} viewBox="0 0 100 100"><path d="M10 90 Q10 20 90 10 Q85 85 10 90Z" fill={i % 2 ? '#5DBB63' : '#8FD46B'} stroke={pal.ink} strokeWidth="7" strokeLinejoin="round" /><path d="M14 86 Q45 50 80 18" fill="none" stroke={pal.ink} strokeWidth="5" strokeLinecap="round" /></svg>;
  if (kind === 'drop')
    return <svg width={size} height={size} viewBox="0 0 100 100"><path d="M50 6 Q86 52 80 68 A31 31 0 0 1 20 68 Q14 52 50 6Z" fill={i % 2 ? '#7CC4FF' : '#BFE3FF'} stroke={pal.ink} strokeWidth="7" strokeLinejoin="round" /><ellipse cx="38" cy="62" rx="7" ry="11" fill="#fff" /></svg>;
  // coin
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="45" fill="#FFD23F" stroke={pal.ink} strokeWidth="7" />
      <circle cx="50" cy="50" r="32" fill="none" stroke="#E0A400" strokeWidth="5" />
      {i % 3 === 0 ? (
        <g><ellipse cx="39" cy="46" rx="5" ry="7" fill={pal.ink} /><ellipse cx="61" cy="46" rx="5" ry="7" fill={pal.ink} /><path d="M41 60 Q50 69 59 60" fill="none" stroke={pal.ink} strokeWidth="5" strokeLinecap="round" /></g>
      ) : <text x="50" y="62" textAnchor="middle" fontFamily={font} fontWeight={700} fontSize="34" fill={pal.ink}>₩</text>}
    </svg>
  );
};

const Burst: React.FC<{at: number; n: number; ox: number; oy: number; seed: string; kind: string}> = ({at, n, ox, oy, seed, kind}) => {
  const f = useCurrentFrame();
  const t = (f - at) / FPS;
  if (t < 0 || kind === 'none') return null;
  return (
    <>
      {new Array(n).fill(0).map((_, i) => {
        const a = random(seed + 'a' + i) * Math.PI * 2;
        const v = 900 + random(seed + 'v' + i) * 1500;
        const x = ox + Math.cos(a) * v * 0.8 * t;
        const y = oy + (Math.sin(a) * v - 900) * t + 1800 * t * t;
        const size = 70 + random(seed + 's' + i) * 90;
        if (y > 2200) return null;
        return <div key={i} style={{position: 'absolute', left: x - size / 2, top: y - size / 2, transform: `rotate(${(random(seed + 'r' + i) - 0.5) * 1440 * t}deg)`}}><Particle kind={kind} size={size} i={i} /></div>;
      })}
    </>
  );
};

const Flash: React.FC<{at: number}> = ({at}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: '#fff', opacity: interpolate(f, [at, at + 2, at + 7], [0, 0.8, 0], clamp)}} />;
};

const Slam: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties; from?: number}> = ({at, children, style, from = 2.6}) => {
  const f = useCurrentFrame();
  const p = spring({frame: f - at, fps: FPS, config: {damping: 11, stiffness: 220, mass: 0.7}});
  return <div style={{position: 'absolute', transform: `scale(${interpolate(p, [0, 1], [from, 1])}) rotate(${interpolate(p, [0, 1], [-8, 0])}deg)`, opacity: interpolate(f - at, [0, 2], [0, 1], clamp), ...style}}>{children}</div>;
};

const Pop: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties; dy?: number}> = ({at, children, style, dy = 80}) => {
  const f = useCurrentFrame();
  const p = spring({frame: f - at, fps: FPS, config: {damping: 9, stiffness: 180}});
  return <div style={{position: 'absolute', transform: `translateY(${(1 - p) * dy}px) scale(${0.6 + 0.4 * p})`, opacity: Math.min(1, p * 2), ...style}}>{children}</div>;
};

const Sticker: React.FC<{text: string; size: number; color: string; stroke?: number}> = ({text, size, color, stroke = 14}) => {
  const pal = React.useContext(P);
  return (
    <div style={{position: 'relative', fontFamily: font, fontWeight: 700, fontSize: size, letterSpacing: -size * 0.04, lineHeight: 1, whiteSpace: 'nowrap'}}>
      <span style={{position: 'absolute', left: 10, top: 12, color: pal.ink, WebkitTextStroke: `${stroke}px ${pal.ink}`}}>{text}</span>
      <span style={{position: 'absolute', left: 0, top: 0, color: pal.ink, WebkitTextStroke: `${stroke}px ${pal.ink}`}}>{text}</span>
      <span style={{position: 'relative', color}}>{text}</span>
    </div>
  );
};

// 글자 폭에 맞춰 크기 자동 축소(안전영역 x60~1020)
const fit = (text: string, size: number, max = 940) => Math.min(size, Math.floor(max / Math.max(1, text.length * 0.92)));

const Whip: React.FC<{at: number; color: string}> = ({at, color}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < -6 || t > 8) return null;
  const x = interpolate(t, [-6, 0, 8], [1300, 0, -1400], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill style={{transform: `translateX(${x}px) skewX(-18deg)`}}>
      <div style={{position: 'absolute', left: -300, top: 0, width: 1700, height: 1920, background: color}} />
      {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} style={{position: 'absolute', left: -400 + i * 60, top: 200 + i * 280, width: 900, height: 26, background: '#fff', opacity: 0.5, borderRadius: 13}} />)}
    </AbsoluteFill>
  );
};

const Subs: React.FC<{subs: [number, number, string][]}> = ({subs}) => {
  const pal = React.useContext(P);
  const f = useCurrentFrame();
  const cur = subs.find(([a, b]) => f >= a * FPS && f < b * FPS);
  if (!cur) return null;
  const p = spring({frame: f - cur[0] * FPS, fps: FPS, config: {damping: 14, stiffness: 260}});
  return (
    <div style={{position: 'absolute', left: 60, top: 1600, width: 960, height: 112, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{background: pal.ink, color: pal.light, fontFamily: font, fontWeight: 500, fontSize: fit(cur[2], 48, 880), padding: '18px 38px', borderRadius: 26, transform: `scale(${0.85 + 0.15 * p})`, whiteSpace: 'nowrap'}}>{cur[2]}</div>
    </div>
  );
};

// ---------- 장면 ----------
const Hook: React.FC<{s: Scene; dur: number}> = ({s, dur}) => {
  const pal = React.useContext(P);
  const f = useCurrentFrame();
  const tag = spring({frame: f + 6, fps: FPS, config: {damping: 12}});
  return (
    <AbsoluteFill>
      <Shake at={2} amp={30}>
        <Art src={s.img} dur={dur} from={s.zoomFrom || 1.25} to={s.zoomTo || 1.08} panX={s.panX || 0} y={s.artY || 0} fill={s.artBg} />
        <Burst at={-6} n={s.burstN || 26} ox={540} oy={1150} seed={'h' + s.start} kind={s.burst || 'coin'} />
      </Shake>
      <Slam at={-14} style={{left: 0, width: 1080, top: 380, display: 'flex', justifyContent: 'center'}}>
        <Sticker text={s.big} size={fit(s.big, 190)} color={pal.accent} />
      </Slam>
      {s.tag ? (
        <div style={{position: 'absolute', left: 0, width: 1080, top: 250, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - tag) * -60}px)`, opacity: tag}}>
          <div style={{background: pal.ink, color: pal.accent2, fontFamily: font, fontWeight: 700, fontSize: 50, padding: '12px 30px', borderRadius: 999, transform: 'rotate(-3deg)', whiteSpace: 'nowrap'}}>{s.tag}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const Count: React.FC<{s: Scene; dur: number}> = ({s, dur}) => {
  const pal = React.useContext(P);
  const f = useCurrentFrame();
  const c0 = 12, c1 = c0 + Math.round((s.countDur || 2.6) * FPS);
  const v = Math.round(interpolate(f, [c0, c1], [s.from, s.to], {...clamp, easing: Easing.in(Easing.quad)}));
  const done = f >= c1;
  const land = spring({frame: f - c1, fps: FPS, config: {damping: 8, stiffness: 200}});
  const bump = interpolate(land, [0, 0.5, 1], [1, 1.25, 1]);
  const res = s.per ? `${fmt(v * s.per)}${s.resultUnit || ''}` : '';
  const counter = `${fmt(v)}${s.unit || ''}`;
  return (
    <AbsoluteFill>
      <Art src={s.img} dur={dur} from={1.16} to={1.08} panX={-40} />
      {new Array(12).fill(0).map((_, i) => {
        const t = (f - (10 + i * 6)) / FPS;
        if (!s.cards || t < 0 || t > 1.4 || f > c1) return null;
        return (
          <div key={i} style={{position: 'absolute', left: 900 - t * 1500 + random('cx' + i) * 200, top: 760 + random('cy' + i) * 500 - t * 200, width: 150, height: 170, background: '#fff', border: `7px solid ${pal.ink}`, borderRadius: 22, transform: `rotate(${(random('cr' + i) - 0.5) * 60 + t * 200}deg)`, boxShadow: `8px 8px 0 ${pal.ink}`, overflow: 'hidden', fontFamily: font, fontWeight: 700, textAlign: 'center'}}>
            <div style={{background: pal.accent, height: 44}} />
            <div style={{fontSize: 70, color: pal.ink, marginTop: 14}}>{1 + ((i * 7) % 31)}</div>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 60, width: 960, top: 290, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22}}>
        <Pop at={2} style={{position: 'relative'}}><Sticker text={s.prefix} size={fit(s.prefix + counter, 96, 900)} color={pal.light} stroke={12} /></Pop>
        <Pop at={6} style={{position: 'relative'}}><div style={{transform: `scale(${bump})`}}><Sticker text={counter} size={fit(s.prefix + counter, 108, 900)} color={pal.accent2} stroke={12} /></div></Pop>
      </div>
      {res ? (
        <div style={{position: 'absolute', left: 0, width: 1080, top: 450, display: 'flex', justifyContent: 'center', transform: `scale(${bump})`}}>
          <Sticker text={res} size={fit(res, done ? 150 : 124)} color={done ? pal.accent : '#fff'} />
        </div>
      ) : null}
      <div style={{position: 'absolute', left: 90, top: 640, width: 900, height: 34, borderRadius: 17, background: 'rgba(255,255,255,.55)', border: `6px solid ${pal.ink}`, overflow: 'hidden'}}>
        <div style={{width: `${((v - s.from) / Math.max(1, s.to - s.from)) * 100}%`, height: '100%', background: pal.accent2}} />
      </div>
      <Flash at={c1} />
    </AbsoluteFill>
  );
};

const Icon: React.FC<{kind: string; size: number}> = ({kind, size}) => {
  const pal = React.useContext(P);
  if (kind === 'plane')
    return (
      <svg width={size} height={size * 0.53} viewBox="0 0 380 200"><g stroke={pal.ink} strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" fill="#fff">
        <path d="M150 112 L95 178 L135 178 L215 112Z" /><path d="M175 88 L130 30 L165 30 L235 88Z" />
        <path d="M40 110 Q30 80 60 78 L300 78 Q360 80 365 100 Q360 120 300 122 L60 122 Q42 122 40 110Z" fill={pal.accent} /><path d="M40 104 L20 52 L55 52 L85 80" fill={pal.accent} />
        <circle cx="230" cy="100" r="9" fill="#fff" /><circle cx="262" cy="100" r="9" fill="#fff" /><circle cx="294" cy="100" r="9" fill="#fff" /></g></svg>
    );
  if (kind === 'sack')
    return (
      <svg width={size * 0.8} height={size * 0.9} viewBox="0 0 160 180"><g stroke={pal.ink} strokeWidth="9" strokeLinejoin="round">
        <path d="M45 20 L115 20 L105 45 Q150 70 145 130 Q140 170 80 172 Q20 170 15 130 Q10 70 55 45Z" fill="#F7F1E3" />
        <path d="M50 44 L110 44" fill="none" /><text x="80" y="128" textAnchor="middle" fontFamily={font} fontWeight={700} fontSize="40" fill={pal.ink} stroke="none">20kg</text></g></svg>
    );
  if (kind === 'star' || kind === 'leaf' || kind === 'drop' || kind === 'coin') return <Particle kind={kind} size={size * 0.6} i={1} />;
  return <Particle kind="dot" size={size * 0.55} i={0} />;
};

const Compare: React.FC<{s: Scene; dur: number}> = ({s}) => {
  const pal = React.useContext(P);
  const f = useCurrentFrame();
  const N = Math.min(10, Math.ceil(s.n));
  const k = Math.min(s.n, Math.max(0, Math.floor((f - 22) / 4) + 1) * Math.max(1, Math.round(s.n / N)));
  const done = f >= 22 + (N - 1) * 4;
  const big = `${s.bigPrefix || ''}${f < 22 ? '?' : done ? (s.bigText || fmt(s.n)) : fmt(Math.min(Math.max(1, k), Math.floor(s.n)))}${s.bigUnit || ''}`;
  return (
    <AbsoluteFill>
      <Art src={s.img} dur={120} from={1.3} to={1.06} />
      <Pop at={2} style={{left: 70, top: 300}}><Sticker text={s.title} size={fit(s.title, 96, 920)} color="#fff" stroke={12} /></Pop>
      <div style={{position: 'absolute', left: 60, top: 420}}>
        <Slam at={8} from={2.2} style={{position: 'relative'}}><Sticker text={big} size={fit(big, 200, 920)} color={pal.accent2} /></Slam>
      </div>
      <Pop at={16} style={{left: 60, top: 1230}} dy={200}>
        <div style={{width: 960, height: 340, background: '#fff', border: `8px solid ${pal.ink}`, borderRadius: 40, boxShadow: `14px 14px 0 ${pal.ink}`}} />
      </Pop>
      {new Array(N).fill(0).map((_, i) => {
        const st = 22 + i * 4;
        if (f < st) return null;
        const p = spring({frame: f - st, fps: FPS, config: {damping: 13, stiffness: 120}});
        const tx = 100 + (i % 5) * 182, ty = 1265 + Math.floor(i / 5) * 140;
        const x = interpolate(p, [0, 1], [-300, tx]);
        const y = interpolate(p, [0, 1], [1700 - i * 40, ty]) - Math.sin(p * Math.PI) * 300;
        const frac = i === N - 1 && s.n % 1 ? s.n % 1 : 1;
        return <div key={i} style={{position: 'absolute', left: x, top: y, transform: `rotate(${interpolate(p, [0, 0.5, 1], [-35, -20, 0])}deg)`, clipPath: frac < 1 ? `inset(0 ${(1 - frac) * 100}% 0 0)` : undefined}}><Icon kind={s.icon || 'dot'} size={170} /></div>;
      })}
      {s.note ? (
        <Pop at={60} style={{left: 100, top: 1505}} dy={30}>
          <div style={{fontFamily: font, fontWeight: 500, fontSize: 32, color: pal.ink}}>{s.note}</div>
        </Pop>
      ) : null}
    </AbsoluteFill>
  );
};

const Question: React.FC<{s: Scene; dur: number}> = ({s, dur}) => {
  const pal = React.useContext(P);
  const f = useCurrentFrame();
  const tA = 40, tB = 60;
  const sel = f > tB ? 1 : f > tA ? 0 : -1;
  const btn = (i: number, label: string, col: string, at: number) => {
    const p = spring({frame: f - at, fps: FPS, config: {damping: 10, stiffness: 200}});
    const on = sel === i;
    const press = on ? interpolate(f - (i ? tB : tA), [0, 3, 8], [1, 0.9, 1.06], clamp) : 1;
    return (
      <div style={{position: 'absolute', left: 120 + i * 440, top: s.btnY ?? 1150, width: 400, height: 220, borderRadius: 40, background: on ? col : '#fff', border: `8px solid ${pal.ink}`, boxShadow: `14px 14px 0 ${pal.ink}`, transform: `translateY(${(1 - p) * 400}px) scale(${press})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font, fontWeight: 700, fontSize: fit(label, 64, 340), color: pal.ink}}>{label}</div>
    );
  };
  const cx = interpolate(f, [20, tA, tA + 10, tB], [900, 320, 320, 760], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const cy = interpolate(f, [20, tA], [1700, (s.btnY ?? 1150) + 110], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill>
      <Art src={s.img} dur={dur} from={s.zoomFrom || 1.12} to={s.zoomTo || 1.04} y={s.artY || 0} fill={s.artBg} />
      <AbsoluteFill style={{background: 'rgba(255,246,230,.3)'}} />
      <Pop at={2} style={{left: 0, width: 1080, top: 320, display: 'flex', justifyContent: 'center'}}><Sticker text={s.line1} size={fit(s.line1, 100)} color="#fff" stroke={12} /></Pop>
      <Pop at={8} style={{left: 0, width: 1080, top: 460, display: 'flex', justifyContent: 'center'}}><Sticker text={s.line2} size={fit(s.line2, 130)} color={pal.accent} /></Pop>
      {btn(0, s.a, pal.accent2, 14)}
      {btn(1, s.b, '#3CCF9B', 20)}
      {f > 18 ? <svg style={{position: 'absolute', left: cx, top: cy}} width="90" height="110" viewBox="0 0 90 110"><path d="M8 6 L8 86 L28 68 L42 100 L58 92 L44 62 L72 62Z" fill={pal.ink} stroke="#fff" strokeWidth="6" strokeLinejoin="round" /></svg> : null}
    </AbsoluteFill>
  );
};


// ---------- 인포그래픽 장면 (12/7 v6: 캐릭터보다 숫자 관계를 그림으로) ----------
const Glyph: React.FC<{kind: string; size: number; fill?: string}> = ({kind, size, fill}) => {
  const pal = React.useContext(P);
  const c = fill || pal.accent;
  const st = {stroke: pal.ink, strokeWidth: 8, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
  const box = (ch: React.ReactNode) => <svg width={size} height={size} viewBox="0 0 100 100">{ch}</svg>;
  switch (kind) {
    case 'cup': return box(<g {...st}><path d="M24 30 L76 30 L68 92 L32 92Z" fill="#fff" /><path d="M20 20 L80 20 L80 31 L20 31Z" fill={c} /><path d="M28 52 L72 52 L69 74 L31 74Z" fill={c} stroke="none" /></g>);
    case 'person': return box(<g {...st}><circle cx="50" cy="24" r="15" fill="#fff" /><path d="M24 92 L24 62 Q24 44 50 44 Q76 44 76 62 L76 92Z" fill={c} /></g>);
    case 'ant': return box(<g {...st} fill={c}><ellipse cx="22" cy="58" rx="13" ry="11" /><ellipse cx="46" cy="58" rx="10" ry="9" /><ellipse cx="74" cy="56" rx="18" ry="14" /><path d="M40 66 L30 84 M48 67 L50 86 M56 64 L66 84 M16 50 L8 34" fill="none" /></g>);
    case 'plane': return box(<g {...st}><path d="M14 52 Q12 42 24 42 L78 42 Q94 44 94 52 Q94 60 78 62 L24 62 Q12 62 14 52Z" fill="#fff" /><path d="M44 46 L30 18 L42 18 L62 46Z" fill={c} /><path d="M44 58 L30 86 L42 86 L62 58Z" fill={c} /><path d="M16 50 L8 30 L20 30 L28 44" fill={c} /></g>);
    case 'car': return box(<g {...st}><path d="M8 70 L8 54 L24 50 L34 32 L66 32 L78 50 L92 54 L92 70Z" fill={c} /><circle cx="28" cy="72" r="10" fill="#fff" /><circle cx="72" cy="72" r="10" fill="#fff" /><path d="M38 38 L50 38 L50 50 L32 50Z" fill="#fff" /></g>);
    case 'coin': return box(<g {...st}><circle cx="50" cy="50" r="40" fill={pal.accent2} /><circle cx="50" cy="50" r="26" fill="none" /></g>);
    case 'cal': return box(<g {...st}><rect x="14" y="20" width="72" height="70" rx="8" fill="#fff" /><rect x="14" y="20" width="72" height="20" rx="8" fill={c} /></g>);
    case 'drop': return box(<g {...st}><path d="M50 8 Q84 52 78 66 A29 29 0 0 1 22 66 Q16 52 50 8Z" fill={c} /></g>);
    case 'bee': return box(<g {...st}><ellipse cx="34" cy="34" rx="16" ry="12" fill="#fff" /><ellipse cx="62" cy="32" rx="16" ry="12" fill="#fff" /><ellipse cx="50" cy="62" rx="30" ry="22" fill={pal.accent2} /><path d="M42 42 L42 82 M58 42 L58 82" fill="none" /></g>);
    case 'flower': return box(<g {...st}><circle cx="50" cy="28" r="16" fill={c} /><circle cx="28" cy="50" r="16" fill={c} /><circle cx="72" cy="50" r="16" fill={c} /><circle cx="50" cy="72" r="16" fill={c} /><circle cx="50" cy="50" r="12" fill={pal.accent2} /></g>);
    case 'spoon': return box(<g {...st}><ellipse cx="50" cy="28" rx="18" ry="22" fill={pal.accent2} /><path d="M50 50 L50 92" fill="none" strokeWidth={12} /></g>);
    default: return box(<circle cx="50" cy="50" r="38" fill={c} {...st} />);
  }
};

const Head: React.FC<{text: string; sub?: string}> = ({text, sub}) => {
  const pal = React.useContext(P);
  return (
    <>
      <Slam at={0} from={1.6} style={{left: 0, width: 1080, top: 250, display: 'flex', justifyContent: 'center'}}><Sticker text={text} size={fit(text, 170)} color={pal.accent2} /></Slam>
      {sub ? <Pop at={4} style={{left: 0, width: 1080, top: 440, display: 'flex', justifyContent: 'center'}} dy={30}><div style={{fontFamily: font, fontWeight: 700, fontSize: fit(sub, 56, 900), color: pal.ink, background: '#fff', border: `6px solid ${pal.ink}`, borderRadius: 999, padding: '10px 34px', whiteSpace: 'nowrap'}}>{sub}</div></Pop> : null}
    </>
  );
};

const Bg: React.FC<{s: Scene; dur: number}> = ({s, dur}) => {
  const pal = React.useContext(P);
  return (
    <AbsoluteFill style={{background: s.bg || pal.light}}>
      {s.img ? <div style={{position: 'absolute', inset: 0, opacity: s.imgOpacity ?? 0.22}}><Art src={s.img} dur={dur} from={1.1} to={1.04} /></div> : null}
    </AbsoluteFill>
  );
};

// 개수: 아이콘 n개를 격자로 (1칸 = legend)
const Units: React.FC<{s: Scene; dur: number}> = ({s, dur}) => {
  const pal = React.useContext(P);
  const f = useCurrentFrame();
  const n = Math.ceil(s.n), cols = s.cols || Math.ceil(Math.sqrt(n * 0.6)), rows = Math.ceil(n / cols);
  const top = 560, H = 900, W = 940;
  const cell = Math.min(W / cols, H / rows);
  const x0 = 540 - (cell * cols) / 2, y0 = top + (H - cell * rows) / 2;
  const spread = s.spread ?? 24;
  return (
    <AbsoluteFill>
      <Bg s={s} dur={dur} />
      <Head text={s.head} sub={s.sub} />
      {new Array(n).fill(0).map((_, i) => {
        const r = Math.floor(i / cols), c = i % cols;
        const at = 6 + (i / Math.max(1, n - 1)) * spread;
        const p = spring({frame: f - at, fps: FPS, config: {damping: 12, stiffness: 240}});
        if (f < at) return null;
        const hi = s.hiFrom !== undefined && i >= s.hiFrom;
        const frac = i === n - 1 && s.n % 1 ? s.n % 1 : 1;
        return <div key={i} style={{position: 'absolute', left: x0 + c * cell, top: y0 + r * cell, transform: `scale(${p})`, clipPath: frac < 1 ? `inset(0 ${(1 - frac) * 100}% 0 0)` : undefined}}><Glyph kind={s.icon} size={cell * 0.92} fill={hi ? pal.accent2 : undefined} /></div>;
      })}
      {s.legend ? <Pop at={spread + 10} style={{left: 0, width: 1080, top: 1478, display: 'flex', justifyContent: 'center'}} dy={30}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14, background: '#fff', border: `6px solid ${pal.ink}`, borderRadius: 24, padding: '8px 26px', fontFamily: font, fontWeight: 700, fontSize: 44, color: pal.ink}}><Glyph kind={s.icon} size={60} />{s.legend}</div>
      </Pop> : null}
    </AbsoluteFill>
  );
};

// 비교: 왼쪽 vs 오른쪽 (크기 scale 또는 개수 n), 가운데 기호
const Vs: React.FC<{s: Scene; dur: number}> = ({s, dur}) => {
  const pal = React.useContext(P);
  const side = (d: any, x: number, at: number) => {
    const n = Math.min(d.n || 1, 30), cols = n > 4 ? Math.ceil(Math.sqrt(n * 0.5)) : n, rows = Math.ceil(n / cols);
    const size = Math.min(420 / cols, 440 / rows) * (d.scale || 1) * (n > 1 ? 1 : 0.9);
    return (
      <Pop at={at} style={{left: x - 240, top: 600, width: 480, height: 820}} dy={120}>
        <div style={{position: 'absolute', left: 0, top: 0, width: 480, height: 500, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div style={{display: 'flex', flexWrap: 'wrap', width: cols * size, justifyContent: 'center'}}>
            {new Array(n).fill(0).map((_, i) => <Glyph key={i} kind={d.icon} size={size} fill={d.color} />)}
          </div>
        </div>
        <div style={{position: 'absolute', left: 0, top: 530, width: 480, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <Sticker text={d.num} size={fit(d.num, 96, 460)} color={d.color || pal.accent2} stroke={10} />
          <div style={{marginTop: 26, fontFamily: font, fontWeight: 700, fontSize: fit(d.label, 46, 440), color: pal.ink}}>{d.label}</div>
        </div>
      </Pop>
    );
  };
  return (
    <AbsoluteFill>
      <Bg s={s} dur={dur} />
      <Head text={s.head} sub={s.sub} />
      {side(s.left, 290, 6)}
      <Slam at={14} style={{left: 0, width: 1080, top: 790, display: 'flex', justifyContent: 'center'}}><Sticker text={s.sign || '='} size={110} color="#fff" stroke={12} /></Slam>
      {side(s.right, 790, 18)}
    </AbsoluteFill>
  );
};

// 비율: 큰 막대가 pct까지 채워짐, 나머지 칸에 라벨
const Bar: React.FC<{s: Scene; dur: number}> = ({s, dur}) => {
  const pal = React.useContext(P);
  const f = useCurrentFrame();
  const p = interpolate(f, [8, 30], [0, s.pct / 100], {...clamp, easing: Easing.out(Easing.cubic)});
  const X = 200, Y = 600, W = 680, H = 820;
  return (
    <AbsoluteFill>
      <Bg s={s} dur={dur} />
      <Head text={s.head} sub={s.sub} />
      <div style={{position: 'absolute', left: X, top: Y, width: W, height: H, borderRadius: 40, border: `10px solid ${pal.ink}`, background: '#fff', overflow: 'hidden', boxShadow: `16px 16px 0 ${pal.ink}`}}>
        <div style={{position: 'absolute', left: 0, bottom: 0, width: '100%', height: `${p * 100}%`, background: pal.accent, borderTop: `8px solid ${pal.ink}`}} />
        <div style={{position: 'absolute', left: 0, top: 0, width: '100%', height: `${(1 - p) * 100}%`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font, fontWeight: 700, fontSize: 56, color: pal.ink, opacity: interpolate(f, [30, 36], [0, 1], clamp)}}>{s.labelB}</div>
        <div style={{position: 'absolute', left: 0, bottom: 0, width: '100%', height: `${p * 100}%`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font, fontWeight: 700, fontSize: 56, color: '#fff', opacity: interpolate(f, [30, 36], [0, 1], clamp)}}>{s.labelA}</div>
      </div>
    </AbsoluteFill>
  );
};

// 짧은 펀치 전환(빈 화면 없이): 새 장면이 살짝 커졌다가 자리 잡음
const Punch: React.FC<{children: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 6], [1.07, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return <AbsoluteFill style={{transform: `scale(${k})`}}>{children}</AbsoluteFill>;
};

const MAP: Record<string, React.FC<{s: Scene; dur: number}>> = {hook: Hook, count: Count, compare: Compare, question: Question, units: Units, vs: Vs, bar: Bar};


export const Episode: React.FC<EpisodeProps> = (props) => {
  const {scenes, subs, palette, audio, duration} = props;
  const total = Math.round(duration * FPS);
  const narrOn = (fr: number) => subs.some(([a, b]) => fr >= a * FPS && fr < b * FPS);
  return (
    <P.Provider value={palette}>
      <AbsoluteFill style={{background: palette.light, fontFamily: font}}>
        <style>{fontFace}</style>
        {scenes.map((s, i) => {
          const from = Math.round(s.start * FPS);
          const to = i + 1 < scenes.length ? Math.round(scenes[i + 1].start * FPS) : total;
          const C = MAP[s.type] || Hook;
          return <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)}>{props.transition === 'cut' && i > 0 && !s.loop ? <Punch><C s={s} dur={to - from} /></Punch> : <C s={s} dur={to - from} />}</Sequence>;
        })}
        {props.transition === 'cut' ? null : scenes.slice(1).map((s, i) => (s.loop ? null : <Whip key={i} at={Math.round(s.start * FPS)} color={palette.whip[i % palette.whip.length]} />))}
        <Subs subs={subs} />
        {audio.narr ? <Audio src={staticFile(audio.narr)} startFrom={Math.round((audio.narrOffset || 0) * FPS)} /> : null}
        {buildSfx(scenes, total, props.sfx).map((h, i) => (
          <Sequence key={'sfx' + i} from={h.f} durationInFrames={Math.max(1, Math.min(60, total - h.f))}><Audio src={staticFile(`sfx/${h.name}.wav`)} volume={h.vol * (audio.sfxVolume ?? 1)} /></Sequence>
        ))}
        {audio.bgm ? <Audio src={staticFile(audio.bgm)} volume={(fr) => (narrOn(fr) ? audio.duckTo ?? 0.06 : audio.bgmVolume ?? 0.18)} /> : null}
      </AbsoluteFill>
    </P.Provider>
  );
};
