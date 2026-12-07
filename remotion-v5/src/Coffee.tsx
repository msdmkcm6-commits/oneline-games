import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Sequence, Easing, random} from 'remotion';
import cfg from './cfg.json';

const INK = '#1E2333';
const RED = '#FF4B3E';
const YEL = '#FFD23F';
const CREAM = '#FFF6E6';
const MINT = '#3CCF9B';
const BLUE = '#2F6BFF';
const font = "'GM', sans-serif";

const fontFace = `
@font-face{font-family:'GM';src:local('GmarketSansTTFBold'),local('Gmarket Sans TTF Bold'),url(${staticFile('GmarketSansBold.ttf')});font-weight:700}
@font-face{font-family:'GM';src:local('GmarketSansTTFMedium'),local('Gmarket Sans TTF Medium'),url(${staticFile('GmarketSansMedium.ttf')});font-weight:500}`;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const won = (n: number) => Math.round(n).toLocaleString('ko-KR');

// ---------- shared pieces ----------
const Shake: React.FC<{at: number; amp?: number; len?: number; children: React.ReactNode}> = ({at, amp = 26, len = 14, children}) => {
  const f = useCurrentFrame();
  const t = f - at;
  const k = t >= 0 && t < len ? (1 - t / len) * amp : 0;
  const x = k * (random('sx' + f) - 0.5) * 2;
  const y = k * (random('sy' + f) - 0.5) * 2;
  return <AbsoluteFill style={{transform: `translate(${x}px,${y}px)`}}>{children}</AbsoluteFill>;
};

const Art: React.FC<{src: string; fallback: string; from?: number; to?: number; panX?: number; dur: number}> = ({src, fallback, from = 1.18, to = 1.0, panX = 0, dur}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, dur], [from, to], {...clamp, easing: Easing.out(Easing.cubic)});
  const x = interpolate(f, [0, dur], [panX, 0], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const has = (cfg as any).imgs.includes(src);
  return (
    <AbsoluteFill style={{background: fallback, overflow: 'hidden'}}>
      {has ? <Img src={staticFile('img/' + src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `translateX(${x}px) scale(${s})`}} /> : null}
    </AbsoluteFill>
  );
};

const CoinSvg: React.FC<{size: number; face?: boolean}> = ({size, face = true}) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="45" fill={YEL} stroke={INK} strokeWidth="7" />
    <circle cx="50" cy="50" r="32" fill="none" stroke="#E0A400" strokeWidth="5" />
    {face ? (
      <g>
        <ellipse cx="39" cy="46" rx="5" ry="7" fill={INK} />
        <ellipse cx="61" cy="46" rx="5" ry="7" fill={INK} />
        <path d="M41 60 Q50 69 59 60" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      </g>
    ) : (
      <text x="50" y="62" textAnchor="middle" fontFamily={font} fontWeight={700} fontSize="34" fill={INK}>₩</text>
    )}
  </svg>
);

// physics coin burst from a point
const CoinBurst: React.FC<{at: number; n: number; ox: number; oy: number; seed: string; power?: number}> = ({at, n, ox, oy, seed, power = 1}) => {
  const f = useCurrentFrame();
  const t = (f - at) / 30;
  if (t < 0) return null;
  return (
    <>
      {new Array(n).fill(0).map((_, i) => {
        const a = random(seed + 'a' + i) * Math.PI * 2;
        const v = (900 + random(seed + 'v' + i) * 1500) * power;
        const vx = Math.cos(a) * v * 0.8;
        const vy = Math.sin(a) * v - 900 * power;
        const x = ox + vx * t;
        const y = oy + vy * t + 0.5 * 3600 * t * t;
        const r = (random(seed + 'r' + i) - 0.5) * 1440 * t;
        const size = 70 + random(seed + 's' + i) * 90;
        if (y > 2200) return null;
        return (
          <div key={i} style={{position: 'absolute', left: x - size / 2, top: y - size / 2, transform: `rotate(${r}deg)`}}>
            <CoinSvg size={size} face={i % 3 === 0} />
          </div>
        );
      })}
    </>
  );
};

const Flash: React.FC<{at: number}> = ({at}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at, at + 2, at + 7], [0, 0.85, 0], clamp);
  return <AbsoluteFill style={{background: '#fff', opacity: o}} />;
};

const Slam: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties; from?: number}> = ({at, children, style, from = 2.6}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: f - at, fps, config: {damping: 11, stiffness: 220, mass: 0.7}});
  const s = interpolate(p, [0, 1], [from, 1]);
  const o = interpolate(f - at, [0, 2], [0, 1], clamp);
  const rot = interpolate(p, [0, 1], [-8, 0]);
  return <div style={{position: 'absolute', transform: `scale(${s}) rotate(${rot}deg)`, opacity: o, transformOrigin: '50% 50%', ...style}}>{children}</div>;
};

const Pop: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties; dy?: number}> = ({at, children, style, dy = 80}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: f - at, fps, config: {damping: 9, stiffness: 180}});
  return <div style={{position: 'absolute', transform: `translateY(${(1 - p) * dy}px) scale(${0.6 + 0.4 * p})`, opacity: Math.min(1, p * 2), ...style}}>{children}</div>;
};

// sticker-style headline: ink outline + offset shadow
const Sticker: React.FC<{text: string; size: number; color: string; stroke?: number; shadow?: string}> = ({text, size, color, stroke = 14, shadow = INK}) => (
  <div style={{position: 'relative', fontFamily: font, fontWeight: 700, fontSize: size, letterSpacing: -size * 0.04, lineHeight: 1, whiteSpace: 'nowrap'}}>
    <span style={{position: 'absolute', left: 10, top: 12, color: shadow, WebkitTextStroke: `${stroke}px ${shadow}`}}>{text}</span>
    <span style={{position: 'absolute', left: 0, top: 0, color: INK, WebkitTextStroke: `${stroke}px ${INK}`}}>{text}</span>
    <span style={{position: 'relative', color}}>{text}</span>
  </div>
);

const Sub: React.FC<{lines: [number, number, string][]}> = ({lines}) => {
  const f = useCurrentFrame();
  const cur = lines.find(([a, b]) => f >= a && f < b);
  if (!cur) return null;
  const p = spring({frame: f - cur[0], fps: 30, config: {damping: 14, stiffness: 260}});
  return (
    <div style={{position: 'absolute', left: 60, top: 1600, width: 960, height: 112, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{background: INK, color: CREAM, fontFamily: font, fontWeight: 500, fontSize: 48, padding: '18px 38px', borderRadius: 26, transform: `scale(${0.85 + 0.15 * p})`, whiteSpace: 'nowrap'}}>{cur[2]}</div>
    </div>
  );
};

// whip-pan transition overlay (speed lines + skew)
const Whip: React.FC<{at: number; color: string}> = ({at, color}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < -6 || t > 8) return null;
  const x = interpolate(t, [-6, 0, 8], [1300, 0, -1400], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill style={{transform: `translateX(${x}px) skewX(-18deg)`}}>
      <div style={{position: 'absolute', left: -300, top: 0, width: 1700, height: 1920, background: color}} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{position: 'absolute', left: -400 + i * 60, top: 200 + i * 280, width: 900, height: 26, background: '#fff', opacity: 0.5, borderRadius: 13}} />
      ))}
    </AbsoluteFill>
  );
};

// ---------- scenes ----------
const S1Hook: React.FC = () => {
  const f = useCurrentFrame();
  const tag = spring({frame: f + 6, fps: 30, config: {damping: 12}});
  return (
    <AbsoluteFill>
      <Shake at={4} amp={30}>
        <Art src="01-hook.png" fallback={YEL} dur={60} from={1.25} />
        <CoinBurst at={-4} n={26} ox={540} oy={1150} seed="h" />
      </Shake>
      <Slam at={-3} style={{left: 0, width: 1080, top: 380, display: 'flex', justifyContent: 'center'}}>
        <Sticker text="1,642,500원" size={168} color={RED} />
      </Slam>
      <div style={{position: 'absolute', left: 0, width: 1080, top: 300, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - tag) * -60}px)`, opacity: tag}}>
        <div style={{background: INK, color: YEL, fontFamily: font, fontWeight: 700, fontSize: 50, padding: '12px 30px', borderRadius: 999, transform: 'rotate(-3deg)'}}>매일 커피, 1년이면?!</div>
      </div>
      <Flash at={-3} />
    </AbsoluteFill>
  );
};

const S2Repeat: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const day = Math.round(interpolate(f, [18, 96], [1, 365], {...clamp, easing: Easing.in(Easing.quad)}));
  const money = day * 4500;
  const land = spring({frame: f - 98, fps, config: {damping: 8, stiffness: 200}});
  const bump = interpolate(land, [0, 0.5, 1], [1, 1.25, 1]);
  return (
    <AbsoluteFill>
      <Art src="02-repeat.png" fallback={BLUE} dur={120} from={1.12} panX={-80} />
      {/* flipping calendar cards flying past */}
      {new Array(14).fill(0).map((_, i) => {
        const st = 14 + i * 6;
        const t = (f - st) / 30;
        if (t < 0 || t > 1.4) return null;
        const x = 900 - t * 1500 + random('cx' + i) * 200;
        const y = 760 + random('cy' + i) * 500 - t * 200;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, width: 150, height: 170, background: '#fff', border: `7px solid ${INK}`, borderRadius: 22, transform: `rotate(${(random('cr' + i) - 0.5) * 60 + t * 200}deg)`, boxShadow: `8px 8px 0 ${INK}`, overflow: 'hidden', fontFamily: font, fontWeight: 700, textAlign: 'center'}}>
            <div style={{background: RED, height: 44}} />
            <div style={{fontSize: 70, color: INK, marginTop: 14}}>{1 + ((i * 27) % 365) % 31}</div>
          </div>
        );
      })}
      <Pop at={4} style={{left: 70, top: 300}}>
        <Sticker text="4,500원 × " size={88} color={CREAM} stroke={12} />
      </Pop>
      <Pop at={10} style={{left: 640, top: 286}}>
        <div style={{transform: `scale(${bump})`, transformOrigin: '0 50%'}}>
          <Sticker text={`${day}일`} size={108} color={YEL} stroke={12} />
        </div>
      </Pop>
      <div style={{position: 'absolute', left: 0, width: 1080, top: 450, display: 'flex', justifyContent: 'center', transform: `scale(${bump})`}}>
        <Sticker text={`${won(money)}원`} size={day >= 365 ? 150 : 120} color={day >= 365 ? RED : '#fff'} />
      </div>
      {/* progress bar like a SaaS loader */}
      <div style={{position: 'absolute', left: 90, top: 640, width: 900, height: 34, borderRadius: 17, background: 'rgba(255,255,255,.5)', border: `6px solid ${INK}`, overflow: 'hidden'}}>
        <div style={{width: `${(day / 365) * 100}%`, height: '100%', background: YEL}} />
      </div>
      <Flash at={98} />
    </AbsoluteFill>
  );
};

const Plane: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size * 0.53} viewBox="0 0 380 200">
    <g stroke={INK} strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" fill="#fff">
      <path d="M150 112 L95 178 L135 178 L215 112Z" /><path d="M175 88 L130 30 L165 30 L235 88Z" />
      <path d="M40 110 Q30 80 60 78 L300 78 Q360 80 365 100 Q360 120 300 122 L60 122 Q42 122 40 110Z" fill={RED} />
      <path d="M40 104 L20 52 L55 52 L85 80" fill={RED} />
      <circle cx="230" cy="100" r="9" fill="#fff" /><circle cx="262" cy="100" r="9" fill="#fff" /><circle cx="294" cy="100" r="9" fill="#fff" />
    </g>
  </svg>
);

const S3Trip: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const n = Math.min(10, Math.max(0, Math.floor((f - 22) / 4) + 1));
  return (
    <AbsoluteFill>
      <Art src="03-compare.png" fallback={'#7FD3FF'} dur={120} from={1.3} />
      <Pop at={2} style={{left: 70, top: 300}}>
        <Sticker text="제주 왕복" size={96} color="#fff" stroke={12} />
      </Pop>
      <div style={{position: 'absolute', left: 60, top: 420}}>
        <Slam at={8} from={2.2} style={{position: 'relative'}}>
          <Sticker text={`약 ${n}번`} size={200} color={YEL} />
        </Slam>
      </div>
      {/* 10 planes fly in on arcs and dock into a 5x2 grid */}
      {new Array(10).fill(0).map((_, i) => {
        const st = 22 + i * 4;
        const p = spring({frame: f - st, fps, config: {damping: 13, stiffness: 120}});
        if (f < st) return null;
        const tx = 90 + (i % 5) * 186, ty = 1290 + Math.floor(i / 5) * 120;
        const sx = -300, sy = 1700 - i * 40;
        const x = interpolate(p, [0, 1], [sx, tx]);
        const y = interpolate(p, [0, 1], [sy, ty]) - Math.sin(p * Math.PI) * 300;
        const r = interpolate(p, [0, 0.5, 1], [-35, -20, 0]);
        return <div key={i} style={{position: 'absolute', left: x, top: y, transform: `rotate(${r}deg)`}}><Plane size={170} /></div>;
      })}
      <Pop at={70} style={{left: 90, top: 1530}} dy={30}>
        <div style={{fontFamily: font, fontWeight: 500, fontSize: 32, color: INK, background: 'rgba(255,255,255,.85)', padding: '6px 18px', borderRadius: 12}}>*항공권 편도 8만 원(왕복 16만 원) 가정</div>
      </Pop>
    </AbsoluteFill>
  );
};

const S4Choice: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sel = f > 60 ? 1 : f > 40 ? 0 : -1;
  const btn = (i: number, label: string, col: string, at: number) => {
    const p = spring({frame: f - at, fps, config: {damping: 10, stiffness: 200}});
    const on = sel === i;
    const press = on ? interpolate(f - (i ? 60 : 40), [0, 3, 8], [1, 0.9, 1.06], clamp) : 1;
    return (
      <div style={{position: 'absolute', left: 120 + i * 440, top: 1150, width: 400, height: 220, borderRadius: 40, background: on ? col : '#fff', border: `8px solid ${INK}`, boxShadow: `14px 14px 0 ${INK}`, transform: `translateY(${(1 - p) * 400}px) scale(${press})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font, fontWeight: 700, fontSize: 64, color: INK}}>
        {label}
      </div>
    );
  };
  // cursor
  const cx = interpolate(f, [20, 40, 50, 60], [900, 320, 320, 760], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const cy = interpolate(f, [20, 40, 50, 60], [1700, 1260, 1260, 1260], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill>
      <Art src="04-loop.png" fallback={YEL} dur={90} from={1.08} />
      <AbsoluteFill style={{background: 'rgba(255,246,230,.35)'}} />
      <Pop at={2} style={{left: 0, width: 1080, top: 320, display: 'flex', justifyContent: 'center'}}>
        <Sticker text="하루 4,500원," size={100} color="#fff" stroke={12} />
      </Pop>
      <Pop at={8} style={{left: 0, width: 1080, top: 460, display: 'flex', justifyContent: 'center'}}>
        <Sticker text="어디에 쓸래?" size={130} color={RED} />
      </Pop>
      {btn(0, '커피', YEL, 14)}
      {btn(1, '여행', MINT, 20)}
      {f > 18 && (
        <svg style={{position: 'absolute', left: cx, top: cy}} width="90" height="110" viewBox="0 0 90 110"><path d="M8 6 L8 86 L28 68 L42 100 L58 92 L44 62 L72 62Z" fill={INK} stroke="#fff" strokeWidth="6" strokeLinejoin="round" /></svg>
      )}
    </AbsoluteFill>
  );
};

export const Coffee: React.FC = () => {
  return (
    <AbsoluteFill style={{background: CREAM, fontFamily: font}}>
      <style>{fontFace}</style>
      <Sequence from={0} durationInFrames={66}><S1Hook /></Sequence>
      <Sequence from={66} durationInFrames={130}><S2Repeat /></Sequence>
      <Sequence from={196} durationInFrames={150}><S3Trip /></Sequence>
      <Sequence from={346} durationInFrames={110}><S4Choice /></Sequence>
      <Sequence from={456} durationInFrames={24}><S1Hook /></Sequence>
      <Whip at={66} color={BLUE} />
      <Whip at={196} color={MINT} />
      <Whip at={346} color={RED} />
      <Sub lines={[[0, 66, '커피 한 잔, 매일 마시면?'], [66, 196, '하루 4,500원 × 365일'], [196, 346, '1년이면 제주 왕복 약 10번 값'], [346, 456, '당신이라면 어디에 쓸래요?'], [456, 480, '커피 한 잔, 매일 마시면?']]} />
    </AbsoluteFill>
  );
};
