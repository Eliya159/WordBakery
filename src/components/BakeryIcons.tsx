import type { UpgradeId } from '../game/types';

export function WordBakeryLogo({ className = 'w-full max-w-[420px]' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 460 155"
      className={className}
      role="img"
      aria-label="מאפיית המילים"
    >
      {/* Decorative soft glow backing */}
      <ellipse cx="230" cy="84" rx="205" ry="62" fill="rgba(255,224,130,0.42)" />

      {/* Ribbon tails */}
      <path d="M 28 84 L 74 84 L 64 128 L 24 118 L 42 102 Z" fill="var(--accent-dark)" />
      <path d="M 432 84 L 386 84 L 396 128 L 436 118 L 418 102 Z" fill="var(--accent-dark)" />

      {/* Smiling Cupcake Emblem on top */}
      <g transform="translate(194, 4)">
        <path d="M 14 34 L 58 34 L 52 54 L 20 54 Z" fill="#F6CF92" stroke="#5A3921" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M 8 34 Q 8 14 24 14 Q 36 2 48 14 Q 64 14 64 34 Z" fill="#F48FB1" stroke="#5A3921" strokeWidth="3.2" strokeLinejoin="round" />
        <circle cx="36" cy="10" r="6" fill="#E85D88" stroke="#5A3921" strokeWidth="2.5" />
        {/* Sprinkles */}
        <circle cx="22" cy="24" r="2.4" fill="#FFE082" />
        <circle cx="50" cy="24" r="2.4" fill="#81D4FA" />
        <circle cx="36" cy="21" r="2.2" fill="#FFFFFF" />
      </g>

      {/* Main Plaque */}
      <rect
        x="24"
        y="46"
        width="412"
        height="84"
        rx="28"
        fill="var(--surface)"
        stroke="#5A3921"
        strokeWidth="5"
      />
      <rect
        x="34"
        y="55"
        width="392"
        height="66"
        rx="20"
        fill="none"
        stroke="var(--butter)"
        strokeWidth="3.5"
        strokeDasharray="10 7"
      />

      {/* Title Typography */}
      <text
        x="230"
        y="101"
        textAnchor="middle"
        fill="var(--ink)"
        fontFamily="Rubik, Heebo, sans-serif"
        fontWeight="900"
        fontSize="43"
        letterSpacing="-0.5"
      >
        מאפיית המילים
      </text>

      {/* Small decorative cookie dots */}
      <circle cx="58" cy="88" r="5" fill="var(--accent)" />
      <circle cx="402" cy="88" r="5" fill="var(--accent)" />
    </svg>
  );
}

export function CoinIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <circle cx="14" cy="14" r="12" fill="#FFD54F" stroke="#9E6B00" strokeWidth="2.5" />
      <circle cx="14" cy="14" r="8.2" fill="#FFE082" stroke="#D49A00" strokeWidth="1.8" />
      <path d="M 14 8.5 L 15.6 12.1 L 19.5 12.6 L 16.6 15.2 L 17.4 19 L 14 17.1 L 10.6 19 L 11.4 15.2 L 8.5 12.6 L 12.4 12.1 Z" fill="#C68A00" />
    </svg>
  );
}

export function UpgradeIcon({ id, className = 'w-11 h-11' }: { id: UpgradeId; className?: string }) {
  if (id === 'turbo_oven') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <rect x="6" y="10" width="36" height="32" rx="7" fill="#FFAB91" stroke="#5D3A29" strokeWidth="3" />
        <rect x="12" y="21" width="24" height="15" rx="4" fill="#FFF3E0" stroke="#5D3A29" strokeWidth="2.5" />
        <path d="M 24 33 Q 18 29 22 24 Q 24 26 26 23 Q 30 28 24 33 Z" fill="#FF7043" />
        <circle cx="15" cy="15.5" r="2.2" fill="#5D3A29" />
        <circle cx="24" cy="15.5" r="2.2" fill="#5D3A29" />
        <circle cx="33" cy="15.5" r="2.2" fill="#5D3A29" />
      </svg>
    );
  }
  if (id === 'tip_jar') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <rect x="15" y="7" width="18" height="7" rx="3" fill="#FFD54F" stroke="#5D3A29" strokeWidth="2.8" />
        <rect x="10" y="14" width="28" height="28" rx="9" fill="#E1F5FE" stroke="#5D3A29" strokeWidth="3" />
        <circle cx="20" cy="31" r="5" fill="#FFD54F" stroke="#A37000" strokeWidth="1.8" />
        <circle cx="29" cy="33" r="4.5" fill="#FFE082" stroke="#A37000" strokeWidth="1.8" />
        <circle cx="25" cy="24" r="4.5" fill="#FFD54F" stroke="#A37000" strokeWidth="1.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <line x1="24" y1="6" x2="24" y2="14" stroke="#455A64" strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="6" r="3.5" fill="#FFE082" stroke="#455A64" strokeWidth="2" />
      <rect x="10" y="14" width="28" height="26" rx="8" fill="#B3E5FC" stroke="#37474F" strokeWidth="3" />
      <circle cx="19" cy="26" r="3.2" fill="#263238" />
      <circle cx="29" cy="26" r="3.2" fill="#263238" />
      <path d="M 18 33 Q 24 37 30 33" stroke="#263238" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function GoldenCookieMedal({
  unlocked,
  accent,
  className = 'w-14 h-14',
}: {
  unlocked: boolean;
  accent: string;
  className?: string;
}) {
  if (!unlocked) {
    return (
      <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
        <circle cx="28" cy="28" r="22" fill="#E5DEC9" stroke="#B5AA92" strokeWidth="3" strokeDasharray="5 4" />
        <text x="28" y="34" textAnchor="middle" fontSize="22" fill="#9E937B" fontWeight="700">?</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
      {/* Ribbon */}
      <path d="M 18 36 L 14 53 L 24 47 L 28 53 L 28 36 Z" fill={accent} opacity="0.85" />
      <path d="M 38 36 L 42 53 L 32 47 L 28 53 L 28 36 Z" fill={accent} />
      {/* Scalloped golden cookie */}
      <circle cx="28" cy="25" r="20" fill="#FFD54F" stroke="#8F5C00" strokeWidth="3" />
      <circle cx="28" cy="25" r="14.5" fill="#FFE699" stroke="#D49A00" strokeWidth="2" />
      {/* Star center */}
      <path
        d="M 28 14 L 31.3 20.8 L 38.8 21.8 L 33.4 27 L 34.7 34.5 L 28 30.9 L 21.3 34.5 L 22.6 27 L 17.2 21.8 L 24.7 20.8 Z"
        fill={accent}
        stroke="#6B4200"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
