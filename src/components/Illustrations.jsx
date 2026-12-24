import {
  Gift,
  Heart,
  LockKeyhole,
  Snowflake,
  Sparkles,
  Star,
  TreePine,
} from 'lucide-react';

export function Snow({ count = 60, className = '' }) {
  return (
    <div className={`snow-field ${className}`} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span
          className={`snowflake ${index % 7 === 0 ? 'snowflake-star' : ''} ${index % 11 === 0 ? 'snowflake-large' : ''}`}
          key={index}
          style={{
            '--snow-left': `${(index * 41 + 13) % 100}%`,
            '--snow-delay': `${-(index % 17) * 1.35}s`,
            '--snow-duration': `${9 + (index % 8) * 1.3}s`,
            '--snow-size': `${index % 5 === 0 ? 5 : 3 + (index % 3)}px`,
            '--snow-drift': `${(index % 2 ? 1 : -1) * (18 + (index % 5) * 11)}px`,
            '--snow-opacity': `${0.35 + (index % 5) * 0.1}`,
            '--snow-blur': `${index % 9 === 0 ? 1 : 0}px`,
            '--snow-rotate': `${index * 37}deg`,
          }}
        />
      ))}
    </div>
  );
}

export function Confetti({ className = '' }) {
  const colors = ['#d9b86c', '#f7e7b0', '#a84458', '#f8f1df', '#8eaf91'];
  return (
    <div className={`confetti-field ${className}`} aria-hidden="true">
      {Array.from({ length: 28 }, (_, index) => (
        <span
          key={index}
          style={{
            '--confetti-left': `${(index * 37 + 7) % 100}%`,
            '--confetti-delay': `${(index % 9) * 0.08}s`,
            '--confetti-duration': `${1.8 + (index % 6) * 0.22}s`,
            '--confetti-color': colors[index % colors.length],
            '--confetti-rotate': `${index * 29}deg`,
          }}
        />
      ))}
    </div>
  );
}

export function HeroScene() {
  return (
    <svg className="hero-scene" viewBox="0 0 540 300" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="treeFill" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#37634F" />
          <stop offset="1" stopColor="#1C493B" />
        </linearGradient>
        <linearGradient id="giftFill" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#A94A5D" />
          <stop offset="1" stopColor="#74273D" />
        </linearGradient>
      </defs>
      <path d="M30 48C135 82 367 15 510 54" stroke="#D9B86C" strokeOpacity=".45" strokeWidth="1.5" />
      {[64, 133, 207, 286, 365, 443].map((x, index) => (
        <g key={x}>
          <path d={`M${x} ${54 + (index % 2) * 7}v13`} stroke="#D9B86C" strokeOpacity=".6" />
          <circle className="light-bulb" cx={x} cy={72 + (index % 2) * 7} r="5" fill={index % 3 === 0 ? '#F4D992' : '#A94A5D'} />
          <circle className="light-bulb-glow" cx={x} cy={72 + (index % 2) * 7} r="10" fill="#F4D992" fillOpacity=".08" />
        </g>
      ))}
      <circle cx="270" cy="158" r="112" fill="#F4D992" fillOpacity=".035" />
      <circle cx="270" cy="158" r="87" stroke="#F4D992" strokeOpacity=".1" strokeDasharray="2 9" />
      <g className="hero-tree-group" transform="translate(112 74)">
        <path d="M78 0L28 87H128L78 0Z" fill="url(#treeFill)" />
        <path d="M78 42L15 137H141L78 42Z" fill="url(#treeFill)" />
        <path d="M78 87L4 190H152L78 87Z" fill="url(#treeFill)" />
        <path d="M70 188H86V218H70V188Z" fill="#9A6B45" />
        <path d="M78 0L70 17H86L78 0Z" fill="#F4D992" />
        <circle cx="52" cy="91" r="6" fill="#D9B86C" />
        <circle cx="103" cy="119" r="6" fill="#A94A5D" />
        <circle cx="60" cy="151" r="6" fill="#F4D992" />
        <circle cx="105" cy="166" r="5" fill="#D9B86C" />
        <path d="M45 134l7 7 7-7-7-7-7 7Z" fill="#F4D992" fillOpacity=".8" />
        <path d="M111 75l5 5 5-5-5-5-5 5Z" fill="#F4D992" fillOpacity=".8" />
      </g>
      <g className="hero-gift-group" transform="translate(314 142)">
        <rect x="0" y="35" width="125" height="91" rx="5" fill="url(#giftFill)" />
        <rect x="-8" y="20" width="141" height="25" rx="4" fill="#C65D6E" />
        <rect x="51" y="20" width="22" height="106" fill="#E4C47C" />
        <path d="M62 20C36 20 25 4 36 0C47-4 60 8 62 20Z" fill="#E4C47C" />
        <path d="M62 20C88 20 99 4 88 0C77-4 64 8 62 20Z" fill="#E4C47C" />
        <circle cx="62" cy="20" r="7" fill="#F4D992" />
        <path d="M17 66l6 6 6-6-6-6-6 6Z" fill="#F4D992" fillOpacity=".8" />
      </g>
      <g fill="#F4D992">
        <path d="M60 50l4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10Z" />
        <path d="M474 122l3 8 8 3-8 3-3 8-3-8-8-3 8-3 3-8Z" fillOpacity=".7" />
        <path d="M40 220l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z" fillOpacity=".6" />
      </g>
      <circle cx="40" cy="110" r="4" fill="#A94A5D" />
      <circle cx="500" cy="220" r="5" fill="#D9B86C" fillOpacity=".7" />
      <path d="M40 260C160 235 380 280 500 246" stroke="#F4D992" strokeOpacity=".16" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function CardMotif({ decoration = 'tree' }) {
  const Icon = decoration === 'star' ? Star : decoration === 'snowflake' ? Snowflake : decoration === 'gift' ? Gift : TreePine;
  return (
    <div className={`card-motif motif-${decoration}`} aria-hidden="true">
      <span className="motif-orbit" />
      <Icon className="card-motif-icon" size={30} strokeWidth={1.25} />
      <Sparkles className="motif-sparkle" size={16} strokeWidth={1.4} />
    </div>
  );
}

export function EnvelopeGraphic({ opening = false, locked = false }) {
  return (
    <div className={`envelope-graphic ${opening ? 'is-opening' : ''} ${locked ? 'is-locked' : ''}`} aria-hidden="true">
      <div className="envelope-back" />
      <div className="envelope-letter">
        <Sparkles size={22} strokeWidth={1.3} />
        <span>for you</span>
      </div>
      <div className="envelope-front">
        <span className="envelope-seal">{locked ? <LockKeyhole size={19} /> : <Heart size={19} fill="currentColor" />}</span>
      </div>
      <div className="envelope-flap" />
    </div>
  );
}
