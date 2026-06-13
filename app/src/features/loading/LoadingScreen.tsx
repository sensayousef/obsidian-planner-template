/*
  Architecture: every animated element has ONE CSS class with ONE animation.
  transform-box: view-box + explicit SVG-coord transform-origin on every element.
  No nested transform groups — avoids fill-box issues on <g> tags.

  6 s loop:
    0  – 35 %  bouncy run
    35 – 38 %  wind-up (parent squish)
    38 – 43 %  EXPLOSION — every piece flies in its own direction
    43 – 57 %  floating
    57 – 63 %  SPRING RETURN
    63 – 67 %  settle / bounce
    67 – 100 % bouncy run
*/

const DOTS_X = [-20, 20, 60, 100, 140, 180, 220, 260, 300, 340, 380, 420];

/* ─── SVG sub-components ─────────────────────────────────────────────────── */

function GroundLayer() {
  return (
    <>
      <line x1="0" y1="205" x2="360" y2="205" stroke="#E5E7EB" strokeWidth="2" />
      <g className="ls-ground">
        {DOTS_X.map((x) => (
          <circle key={x} cx={x} cy={210} r="2.5" fill="#E5E7EB" />
        ))}
      </g>
    </>
  );
}

function CharacterShadow() {
  return (
    <ellipse className="ls-shadow" cx="172" cy="208" rx="28" ry="5"
      fill="#000" opacity="0.10" />
  );
}

/* Head — no stride, flies straight up during explosion */
function CharacterFace() {
  return (
    <g className="ls-head">
      <circle cx="170" cy="98" r="22" fill="#FBBF8A" />
      <circle cx="155" cy="103" r="5"  fill="#FFB3B3" opacity="0.55" />
      <circle cx="185" cy="103" r="5"  fill="#FFB3B3" opacity="0.55" />
      <circle cx="162" cy="96"  r="2.8" fill="#1F2937" />
      <circle cx="178" cy="96"  r="2.8" fill="#1F2937" />
      <circle cx="163" cy="94.8" r="1" fill="white" />
      <circle cx="179" cy="94.8" r="1" fill="white" />
      <path d="M 164 106 Q 170 111 176 106"
        stroke="#1F2937" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M 165 78 Q 170 73 175 78"
        stroke="#4C1D95" strokeWidth="3" strokeLinecap="round" fill="none" />
    </g>
  );
}

/* Torso — squishes on explosion/landing, stays in place (handled by parent bounce) */
function CharacterTorso() {
  return (
    <>
      <rect x="150" y="120" width="40" height="50" rx="20" fill="#7C3AED" />
      <ellipse cx="170" cy="148" rx="10" ry="6" fill="#8B5CF6" opacity="0.5" />
    </>
  );
}

/* Back arm — flies upper-left, strides opposite to front arm */
function BackArm() {
  return (
    <line className="ls-back-arm"
      x1="158" y1="130" x2="148" y2="150"
      stroke="#FBBF8A" strokeWidth="11" strokeLinecap="round" />
  );
}

/* Front arm + books — flies upper-right, strides */
function FrontArm() {
  return (
    <g className="ls-front-arm">
      <line x1="182" y1="130" x2="210" y2="118"
        stroke="#FBBF8A" strokeWidth="11" strokeLinecap="round" />
      <rect x="198" y="113" width="26" height="9"  rx="2" fill="#F87171" />
      <rect x="199" y="115" width="24" height="1.5" rx="0.5" fill="#DC2626" opacity="0.5" />
      <rect x="200" y="104" width="24" height="9"  rx="2" fill="#FBBF24" />
      <rect x="201" y="106" width="22" height="1.5" rx="0.5" fill="#D97706" opacity="0.5" />
      <rect x="202" y="95"  width="22" height="9"  rx="2" fill="#34D399" />
      <rect x="203" y="97"  width="20" height="1.5" rx="0.5" fill="#059669" opacity="0.5" />
    </g>
  );
}

/* Back leg — flies lower-left, strides opposite to front leg */
function BackLeg() {
  return (
    <line className="ls-back-leg"
      x1="160" y1="165" x2="150" y2="200"
      stroke="#5B21B6" strokeWidth="13" strokeLinecap="round" />
  );
}

/* Front leg — flies lower-right, strides */
function FrontLeg() {
  return (
    <line className="ls-front-leg"
      x1="180" y1="165" x2="195" y2="200"
      stroke="#5B21B6" strokeWidth="13" strokeLinecap="round" />
  );
}

/* Parent group — vertical bob + squish. During explosion, goes to identity so it
   doesn't interfere with child explosion transforms. */
function Character() {
  return (
    <g className="ls-char-bounce">
      <BackLeg />
      <BackArm />
      <CharacterTorso />
      <CharacterFace />
      <FrontArm />
      <FrontLeg />
    </g>
  );
}

function LoadingText() {
  return (
    <p className="text-on-surface-variant font-medium tracking-wide" style={{ fontSize: 13 }}>
      Loading
      <span className="ls-dot1">.</span>
      <span className="ls-dot2">.</span>
      <span className="ls-dot3">.</span>
    </p>
  );
}

/* ─── CSS blocks ─────────────────────────────────────────────────────────── */

const cardEntranceCSS = `
  .ls-card {
    animation: ls-card-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  }
  @keyframes ls-card-in {
    from { opacity: 0; transform: scale(0.88) translateY(12px); }
    to   { opacity: 1; transform: scale(1)    translateY(0); }
  }
`;

const dotsCSS = `
  .ls-dot1 { animation: ls-dot 1.4s ease-in-out infinite 0s;    opacity: 0.3; }
  .ls-dot2 { animation: ls-dot 1.4s ease-in-out infinite 0.2s;  opacity: 0.3; }
  .ls-dot3 { animation: ls-dot 1.4s ease-in-out infinite 0.4s;  opacity: 0.3; }
  @keyframes ls-dot {
    0%, 60%, 100% { opacity: 0.3; }
    30%           { opacity: 1; }
  }
`;

const groundScrollCSS = `
  .ls-ground { animation: ls-ground-scroll 0.5s linear infinite; }
  @keyframes ls-ground-scroll {
    from { transform: translateX(0px); }
    to   { transform: translateX(-40px); }
  }
`;

const shadowCSS = `
  .ls-shadow {
    transform-box: view-box;
    transform-origin: 172px 208px;
    animation: ls-shadow 6s linear infinite;
  }
  @keyframes ls-shadow {
    0%, 35%   { transform: scaleX(1);    opacity: 0.10; }
    38%       { transform: scaleX(0.7);  opacity: 0.07; animation-timing-function: ease-in; }
    43%, 57%  { transform: scaleX(0.3);  opacity: 0.03; }
    62%       { transform: scaleX(2.4);  opacity: 0.18; animation-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
    67%, 100% { transform: scaleX(1);    opacity: 0.10; }
  }
`;

/* Parent bounce group — just vertical bob + explosion squish/stretch.
   Identity during explosion float (43-57%) so children can fly freely. */
const characterBounceCSS = `
  .ls-char-bounce {
    transform-box: view-box;
    transform-origin: 170px 165px;
    animation: ls-char-bounce 6s linear infinite;
  }
  @keyframes ls-char-bounce {
    0%     { transform: translateY(0)    scaleY(1)    scaleX(1); }
    1.67%  { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    3.33%  { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    5%     { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    6.67%  { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    8.33%  { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    10%    { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    11.67% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    13.33% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    15%    { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    16.67% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    18.33% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    20%    { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    21.67% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    23.33% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    25%    { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    26.67% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    28.33% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    30%    { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    31.67% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    33.33% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    35%    { transform: translateY(0)    scaleY(1)    scaleX(1); }
    /* wind-up squish */
    38%    { transform: translateY(7px)  scaleY(0.68) scaleX(1.38); animation-timing-function: ease-in; }
    /* EXPLOSION launch — body rockets up, very stretched */
    41%    { transform: translateY(-18px) scaleY(1.5)  scaleX(0.68); }
    43%    { transform: translateY(-12px) scaleY(1.1)  scaleX(0.93); }
    /* floating — identity so children can fly independently */
    57%    { transform: translateY(-12px) scaleY(1.1)  scaleX(0.93); animation-timing-function: ease-in; }
    /* IMPACT */
    61%    { transform: translateY(10px)  scaleY(0.55) scaleX(1.52); animation-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
    /* spring bounce */
    64%    { transform: translateY(-9px)  scaleY(1.35) scaleX(0.76); }
    67%    { transform: translateY(0)     scaleY(1)    scaleX(1); }
    /* run bob resumes */
    68.67% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    70.33% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    72%    { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    73.67% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    75.33% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    77%    { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    78.67% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    80.33% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    82%    { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    83.67% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    85.33% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    87%    { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    88.67% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    90.33% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    92%    { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    93.67% { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    95.33% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    97%    { transform: translateY(0)    scaleY(0.94) scaleX(1.06); }
    98.67% { transform: translateY(-8px) scaleY(1.08) scaleX(0.94); }
    100%   { transform: translateY(0)    scaleY(1)    scaleX(1); }
  }
`;

/* Head — flies straight up ~95 px, slight lean.
   Origin = head centre (170, 98). */
const headCSS = `
  .ls-head {
    transform-box: view-box;
    transform-origin: 170px 98px;
    animation: ls-head 6s linear infinite;
  }
  @keyframes ls-head {
    0%,  35%  { transform: translate(0, 0)     rotate(0deg); }
    38%       { transform: translate(0, 0)     rotate(0deg); animation-timing-function: ease-in; }
    43%       { transform: translate(-5px, -95px)  rotate(28deg); }
    57%       { transform: translate(-5px, -95px)  rotate(28deg); animation-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
    62%       { transform: translate(0, 14px)  rotate(-9deg); }
    65%       { transform: translate(0, -5px)  rotate(3deg); }
    67%, 100% { transform: translate(0, 0)     rotate(0deg); }
  }
`;

/* Front leg — strides (pivot at hip 180,165), then flies lower-right.
   During run: translate stays (0,0); only rotate changes.
   During explosion: large translate carries it to lower-right corner. */
const frontLegCSS = `
  .ls-front-leg {
    transform-box: view-box;
    transform-origin: 180px 165px;
    animation: ls-front-leg 6s linear infinite;
  }
  @keyframes ls-front-leg {
    /* ── stride ── */
    0%     { transform: translate(0,0) rotate(22deg); }
    3.33%  { transform: translate(0,0) rotate(-18deg); }
    6.67%  { transform: translate(0,0) rotate(22deg); }
    10%    { transform: translate(0,0) rotate(-18deg); }
    13.33% { transform: translate(0,0) rotate(22deg); }
    16.67% { transform: translate(0,0) rotate(-18deg); }
    20%    { transform: translate(0,0) rotate(22deg); }
    23.33% { transform: translate(0,0) rotate(-18deg); }
    26.67% { transform: translate(0,0) rotate(22deg); }
    30%    { transform: translate(0,0) rotate(-18deg); }
    33.33% { transform: translate(0,0) rotate(22deg); }
    36.67% { transform: translate(0,0) rotate(-18deg); }
    38%    { transform: translate(0,0) rotate(0deg); animation-timing-function: ease-in; }
    /* ── EXPLOSION — lower-right ── */
    43%    { transform: translate(88px, 85px) rotate(-15deg); }
    57%    { transform: translate(88px, 85px) rotate(-15deg); animation-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
    /* ── spring return + overshoot ── */
    62%    { transform: translate(-9px, -10px) rotate(4deg); }
    65%    { transform: translate(4px, 4px) rotate(-1deg); }
    67%    { transform: translate(0,0) rotate(0deg); }
    /* ── stride resumes ── */
    68%    { transform: translate(0,0) rotate(22deg); }
    71.33% { transform: translate(0,0) rotate(-18deg); }
    74.67% { transform: translate(0,0) rotate(22deg); }
    78%    { transform: translate(0,0) rotate(-18deg); }
    81.33% { transform: translate(0,0) rotate(22deg); }
    84.67% { transform: translate(0,0) rotate(-18deg); }
    88%    { transform: translate(0,0) rotate(22deg); }
    91.33% { transform: translate(0,0) rotate(-18deg); }
    94.67% { transform: translate(0,0) rotate(22deg); }
    98%    { transform: translate(0,0) rotate(-18deg); }
    100%   { transform: translate(0,0) rotate(22deg); }
  }
`;

/* Back leg — opposite stride phase, flies lower-left.
   Origin = hip (160, 165). */
const backLegCSS = `
  .ls-back-leg {
    transform-box: view-box;
    transform-origin: 160px 165px;
    animation: ls-back-leg 6s linear infinite;
  }
  @keyframes ls-back-leg {
    /* ── stride ── */
    0%     { transform: translate(0,0) rotate(-18deg); }
    3.33%  { transform: translate(0,0) rotate(22deg); }
    6.67%  { transform: translate(0,0) rotate(-18deg); }
    10%    { transform: translate(0,0) rotate(22deg); }
    13.33% { transform: translate(0,0) rotate(-18deg); }
    16.67% { transform: translate(0,0) rotate(22deg); }
    20%    { transform: translate(0,0) rotate(-18deg); }
    23.33% { transform: translate(0,0) rotate(22deg); }
    26.67% { transform: translate(0,0) rotate(-18deg); }
    30%    { transform: translate(0,0) rotate(22deg); }
    33.33% { transform: translate(0,0) rotate(-18deg); }
    36.67% { transform: translate(0,0) rotate(22deg); }
    38%    { transform: translate(0,0) rotate(0deg); animation-timing-function: ease-in; }
    /* ── EXPLOSION — lower-left ── */
    43%    { transform: translate(-82px, 88px) rotate(15deg); }
    57%    { transform: translate(-82px, 88px) rotate(15deg); animation-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
    /* ── spring return ── */
    62%    { transform: translate(9px, -10px) rotate(-4deg); }
    65%    { transform: translate(-4px, 4px) rotate(1deg); }
    67%    { transform: translate(0,0) rotate(0deg); }
    /* ── stride resumes ── */
    68%    { transform: translate(0,0) rotate(-18deg); }
    71.33% { transform: translate(0,0) rotate(22deg); }
    74.67% { transform: translate(0,0) rotate(-18deg); }
    78%    { transform: translate(0,0) rotate(22deg); }
    81.33% { transform: translate(0,0) rotate(-18deg); }
    84.67% { transform: translate(0,0) rotate(22deg); }
    88%    { transform: translate(0,0) rotate(-18deg); }
    91.33% { transform: translate(0,0) rotate(22deg); }
    94.67% { transform: translate(0,0) rotate(-18deg); }
    98%    { transform: translate(0,0) rotate(22deg); }
    100%   { transform: translate(0,0) rotate(-18deg); }
  }
`;

/* Front arm (+ books) — strides (pivot at shoulder 182,130), flies upper-right.
   Origin = shoulder (182, 130). */
const frontArmCSS = `
  .ls-front-arm {
    transform-box: view-box;
    transform-origin: 182px 130px;
    animation: ls-front-arm 6s linear infinite;
  }
  @keyframes ls-front-arm {
    /* ── stride ── */
    0%     { transform: translate(0,0) rotate(-10deg); }
    3.33%  { transform: translate(0,0) rotate(8deg); }
    6.67%  { transform: translate(0,0) rotate(-10deg); }
    10%    { transform: translate(0,0) rotate(8deg); }
    13.33% { transform: translate(0,0) rotate(-10deg); }
    16.67% { transform: translate(0,0) rotate(8deg); }
    20%    { transform: translate(0,0) rotate(-10deg); }
    23.33% { transform: translate(0,0) rotate(8deg); }
    26.67% { transform: translate(0,0) rotate(-10deg); }
    30%    { transform: translate(0,0) rotate(8deg); }
    33.33% { transform: translate(0,0) rotate(-10deg); }
    36.67% { transform: translate(0,0) rotate(8deg); }
    38%    { transform: translate(0,0) rotate(0deg); animation-timing-function: ease-in; }
    /* ── EXPLOSION — upper-right (books fly way out) ── */
    43%    { transform: translate(95px, -62px) rotate(20deg); }
    57%    { transform: translate(95px, -62px) rotate(20deg); animation-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
    /* ── spring return ── */
    62%    { transform: translate(-10px, 7px) rotate(-5deg); }
    65%    { transform: translate(5px, -3px) rotate(2deg); }
    67%    { transform: translate(0,0) rotate(0deg); }
    /* ── stride resumes ── */
    68%    { transform: translate(0,0) rotate(-10deg); }
    71.33% { transform: translate(0,0) rotate(8deg); }
    74.67% { transform: translate(0,0) rotate(-10deg); }
    78%    { transform: translate(0,0) rotate(8deg); }
    81.33% { transform: translate(0,0) rotate(-10deg); }
    84.67% { transform: translate(0,0) rotate(8deg); }
    88%    { transform: translate(0,0) rotate(-10deg); }
    91.33% { transform: translate(0,0) rotate(8deg); }
    94.67% { transform: translate(0,0) rotate(-10deg); }
    98%    { transform: translate(0,0) rotate(8deg); }
    100%   { transform: translate(0,0) rotate(-10deg); }
  }
`;

/* Back arm — opposite stride, flies upper-left.
   Origin = shoulder (158, 130). */
const backArmCSS = `
  .ls-back-arm {
    transform-box: view-box;
    transform-origin: 158px 130px;
    animation: ls-back-arm 6s linear infinite;
  }
  @keyframes ls-back-arm {
    /* ── stride ── */
    0%     { transform: translate(0,0) rotate(8deg); }
    3.33%  { transform: translate(0,0) rotate(-10deg); }
    6.67%  { transform: translate(0,0) rotate(8deg); }
    10%    { transform: translate(0,0) rotate(-10deg); }
    13.33% { transform: translate(0,0) rotate(8deg); }
    16.67% { transform: translate(0,0) rotate(-10deg); }
    20%    { transform: translate(0,0) rotate(8deg); }
    23.33% { transform: translate(0,0) rotate(-10deg); }
    26.67% { transform: translate(0,0) rotate(8deg); }
    30%    { transform: translate(0,0) rotate(-10deg); }
    33.33% { transform: translate(0,0) rotate(8deg); }
    36.67% { transform: translate(0,0) rotate(-10deg); }
    38%    { transform: translate(0,0) rotate(0deg); animation-timing-function: ease-in; }
    /* ── EXPLOSION — upper-left ── */
    43%    { transform: translate(-90px, -58px) rotate(-22deg); }
    57%    { transform: translate(-90px, -58px) rotate(-22deg); animation-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
    /* ── spring return ── */
    62%    { transform: translate(10px, 6px) rotate(5deg); }
    65%    { transform: translate(-5px, -2px) rotate(-2deg); }
    67%    { transform: translate(0,0) rotate(0deg); }
    /* ── stride resumes ── */
    68%    { transform: translate(0,0) rotate(8deg); }
    71.33% { transform: translate(0,0) rotate(-10deg); }
    74.67% { transform: translate(0,0) rotate(8deg); }
    78%    { transform: translate(0,0) rotate(-10deg); }
    81.33% { transform: translate(0,0) rotate(8deg); }
    84.67% { transform: translate(0,0) rotate(-10deg); }
    88%    { transform: translate(0,0) rotate(8deg); }
    91.33% { transform: translate(0,0) rotate(-10deg); }
    94.67% { transform: translate(0,0) rotate(8deg); }
    98%    { transform: translate(0,0) rotate(-10deg); }
    100%   { transform: translate(0,0) rotate(8deg); }
  }
`;

const CSS = [
  cardEntranceCSS,
  dotsCSS,
  groundScrollCSS,
  shadowCSS,
  characterBounceCSS,
  headCSS,
  frontLegCSS,
  backLegCSS,
  frontArmCSS,
  backArmCSS,
].join("\n");

/* ─── Root component ────────────────────────────────────────────────────── */

export function LoadingScreen() {
  return (
    <>
      <style>{CSS}</style>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-sm">
        <div className="ls-card bg-surface rounded-2xl shadow-2xl flex flex-col items-center gap-4 p-8">
          <svg
            viewBox="0 0 360 220"
            xmlns="http://www.w3.org/2000/svg"
            style={{ width: 260, height: "auto", display: "block", overflow: "visible" }}
          >
            <GroundLayer />
            <CharacterShadow />
            <Character />
          </svg>
          <LoadingText />
        </div>
      </div>
    </>
  );
}
