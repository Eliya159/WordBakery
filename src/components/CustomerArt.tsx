import type { CustomerId, CustomerMood } from '../game/types';

interface CustomerArtProps {
  id: CustomerId;
  mood?: CustomerMood;
  className?: string;
}

export function CustomerArt({ id, mood = 'waiting', className = 'w-32 h-32' }: CustomerArtProps) {
  const isHappy = mood === 'happy';
  const isEncouraging = mood === 'encouraging';

  const eyes = (cxL: number, cxR: number, cy: number, color = '#3B2820') => {
    if (isHappy) {
      return (
        <g stroke={color} strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path d={`M ${cxL - 6} ${cy + 2} Q ${cxL} ${cy - 7} ${cxL + 6} ${cy + 2}`} />
          <path d={`M ${cxR - 6} ${cy + 2} Q ${cxR} ${cy - 7} ${cxR + 6} ${cy + 2}`} />
        </g>
      );
    }
    if (id === 'cat' && !isEncouraging) {
      return (
        <g stroke={color} strokeWidth="3" strokeLinecap="round" fill="none">
          <path d={`M ${cxL - 5} ${cy} Q ${cxL} ${cy + 5} ${cxL + 5} ${cy}`} />
          <path d={`M ${cxR - 5} ${cy} Q ${cxR} ${cy + 5} ${cxR + 5} ${cy}`} />
        </g>
      );
    }
    return (
      <g>
        <circle cx={cxL} cy={cy} r="5" fill={color} />
        <circle cx={cxR} cy={cy} r="5" fill={color} />
        <circle cx={cxL - 1.5} cy={cy - 1.8} r="1.8" fill="#FFF" />
        <circle cx={cxR - 1.5} cy={cy - 1.8} r="1.8" fill="#FFF" />
      </g>
    );
  };

  const cheeks = (cxL: number, cxR: number, cy: number, fill = '#FF9FB2') => (
    <g opacity={isHappy ? 0.88 : 0.55}>
      <ellipse cx={cxL} cy={cy} rx="7" ry="4.5" fill={fill} />
      <ellipse cx={cxR} cy={cy} rx="7" ry="4.5" fill={fill} />
    </g>
  );

  const smile = (cx: number, cy: number, color = '#3B2820') =>
    isHappy ? (
      <path d={`M ${cx - 10} ${cy - 1} Q ${cx} ${cy + 14} ${cx + 10} ${cy - 1} Z`} fill="#E85D88" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
    ) : isEncouraging ? (
      <path d={`M ${cx - 7} ${cy + 2} Q ${cx} ${cy + 8} ${cx + 8} ${cy + 1}`} stroke={color} strokeWidth="2.8" strokeLinecap="round" fill="none" />
    ) : (
      <path d={`M ${cx - 8} ${cy} Q ${cx} ${cy + 8} ${cx + 8} ${cy}`} stroke={color} strokeWidth="2.8" strokeLinecap="round" fill="none" />
    );

  const hearts = isHappy ? (
    <g>
      <text x="14" y="34" fontSize="18" className="anim-heart">💖</text>
      <text x="92" y="28" fontSize="15" className="anim-heart" style={{ animationDelay: '120ms' }}>✨</text>
    </g>
  ) : null;

  return (
    <svg
      viewBox="0 0 130 130"
      className={`${className} ${isHappy ? 'scale-105' : ''} transition-transform duration-200 select-none`}
      aria-hidden="true"
    >
      {id === 'bear_chef' && (
        <g>
          {/* Ears */}
          <circle cx="32" cy="48" r="16" fill="#B57B4C" stroke="#5A3921" strokeWidth="3.2" />
          <circle cx="98" cy="48" r="16" fill="#B57B4C" stroke="#5A3921" strokeWidth="3.2" />
          <circle cx="32" cy="48" r="8" fill="#E8B892" />
          <circle cx="98" cy="48" r="8" fill="#E8B892" />
          {/* Body */}
          <path d="M 28 128 Q 28 88 65 88 Q 102 88 102 128 Z" fill="#FFFFFF" stroke="#5A3921" strokeWidth="3.2" />
          <path d="M 55 96 L 75 96 L 65 112 Z" fill="#F48FB1" />
          {/* Head */}
          <ellipse cx="65" cy="68" rx="38" ry="33" fill="#C68B59" stroke="#5A3921" strokeWidth="3.2" />
          {/* Snout */}
          <ellipse cx="65" cy="78" rx="18" ry="13" fill="#F8E2C8" />
          <ellipse cx="65" cy="72" rx="6.5" ry="4.5" fill="#4A2C1D" />
          {eyes(49, 81, 63)}
          {cheeks(39, 91, 74)}
          {smile(65, 79, '#4A2C1D')}
          {/* Chef Hat */}
          <path d="M 41 38 Q 28 24 44 16 Q 53 4 65 12 Q 78 4 86 16 Q 102 24 89 38 Z" fill="#FFFFFF" stroke="#5A3921" strokeWidth="3" />
          <rect x="40" y="34" width="50" height="12" rx="5" fill="#FFFFFF" stroke="#5A3921" strokeWidth="3" />
        </g>
      )}

      {id === 'robot' && (
        <g>
          {/* Antenna */}
          <line x1="65" y1="12" x2="65" y2="30" stroke="#455A64" strokeWidth="4" strokeLinecap="round" />
          <circle cx="65" cy="12" r="7" fill="#FFE082" stroke="#455A64" strokeWidth="3" />
          {/* Side bolts */}
          <rect x="16" y="60" width="12" height="20" rx="5" fill="#81D4FA" stroke="#37474F" strokeWidth="3" />
          <rect x="102" y="60" width="12" height="20" rx="5" fill="#81D4FA" stroke="#37474F" strokeWidth="3" />
          {/* Body */}
          <rect x="30" y="96" width="70" height="34" rx="12" fill="#B0BEC5" stroke="#37474F" strokeWidth="3.2" />
          <circle cx="52" cy="112" r="5" fill="#F48FB1" />
          <circle cx="65" cy="112" r="5" fill="#FFE082" />
          <circle cx="78" cy="112" r="5" fill="#80CBC4" />
          {/* Head */}
          <rect x="25" y="30" width="80" height="66" rx="22" fill="#CFD8DC" stroke="#37474F" strokeWidth="3.2" />
          {/* Screen face */}
          <rect x="35" y="42" width="60" height="42" rx="14" fill="#263238" />
          {eyes(52, 78, 60, '#80DEEA')}
          {cheeks(43, 87, 70, '#F48FB1')}
          {isHappy ? (
            <path d="M 54 71 Q 65 82 76 71" stroke="#FFE082" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          ) : (
            <path d="M 55 72 Q 65 78 75 72" stroke="#80DEEA" strokeWidth="3" strokeLinecap="round" fill="none" />
          )}
        </g>
      )}

      {id === 'astronaut' && (
        <g>
          {/* Helmet outer */}
          <circle cx="65" cy="64" r="42" fill="#FFFFFF" stroke="#3E4C6E" strokeWidth="3.2" />
          {/* Space suit shoulders */}
          <path d="M 24 128 Q 28 96 65 96 Q 102 96 106 128 Z" fill="#F48FB1" stroke="#3E4C6E" strokeWidth="3.2" />
          <rect x="52" y="106" width="26" height="14" rx="5" fill="#81D4FA" stroke="#3E4C6E" strokeWidth="2.5" />
          {/* Visor */}
          <ellipse cx="65" cy="64" rx="30" ry="26" fill="#2D3B63" stroke="#81D4FA" strokeWidth="3" />
          {/* Face inside */}
          <ellipse cx="65" cy="68" rx="24" ry="20" fill="#FFE0C8" />
          {/* Bangs */}
          <path d="M 42 58 Q 52 44 65 48 Q 78 44 88 58 Q 76 52 65 54 Q 54 52 42 58 Z" fill="#6D4C41" />
          {eyes(55, 75, 66)}
          {cheeks(48, 82, 74)}
          {smile(65, 74)}
          {/* Visor shine */}
          <path d="M 44 49 Q 52 41 64 41" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" fill="none" />
        </g>
      )}

      {id === 'dino' && (
        <g>
          {/* Spikes */}
          <path d="M 48 22 L 56 36 L 40 36 Z" fill="#FFB74D" stroke="#2E6B3E" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M 66 16 L 75 33 L 57 33 Z" fill="#FFB74D" stroke="#2E6B3E" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M 85 24 L 91 40 L 75 37 Z" fill="#FFB74D" stroke="#2E6B3E" strokeWidth="2.6" strokeLinejoin="round" />
          {/* Body */}
          <path d="M 32 128 Q 34 86 65 86 Q 96 86 98 128 Z" fill="#81C784" stroke="#2E6B3E" strokeWidth="3.2" />
          <ellipse cx="65" cy="112" rx="18" ry="18" fill="#FFF3C4" />
          {/* Head */}
          <ellipse cx="65" cy="64" rx="38" ry="32" fill="#81C784" stroke="#2E6B3E" strokeWidth="3.2" />
          {/* Spots */}
          <circle cx="42" cy="48" r="5" fill="#66BB6A" />
          <circle cx="88" cy="48" r="4.5" fill="#66BB6A" />
          {eyes(50, 80, 60, '#1F4D2A')}
          {cheeks(39, 91, 72, '#FFAB91')}
          {smile(65, 74, '#1F4D2A')}
          {/* Cute tiny tooth */}
          <path d="M 59 77 L 62 82 L 65 77" fill="#FFFFFF" />
        </g>
      )}

      {id === 'cat' && (
        <g>
          {/* Ears */}
          <path d="M 30 58 L 28 24 L 54 40 Z" fill="#F5B87D" stroke="#5E3A24" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M 100 58 L 102 24 L 76 40 Z" fill="#F5B87D" stroke="#5E3A24" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M 34 49 L 33 32 L 48 42 Z" fill="#FFCBD6" />
          <path d="M 96 49 L 97 32 L 82 42 Z" fill="#FFCBD6" />
          {/* Body */}
          <path d="M 30 128 Q 30 92 65 92 Q 100 92 100 128 Z" fill="#F5B87D" stroke="#5E3A24" strokeWidth="3.2" />
          <path d="M 48 96 Q 65 110 82 96" fill="#E85D88" stroke="#5E3A24" strokeWidth="2.5" />
          {/* Head */}
          <ellipse cx="65" cy="68" rx="39" ry="32" fill="#F8C794" stroke="#5E3A24" strokeWidth="3.2" />
          {/* Whiskers */}
          <g stroke="#5E3A24" strokeWidth="2.2" strokeLinecap="round">
            <line x1="20" y1="68" x2="36" y2="70" />
            <line x1="21" y1="77" x2="37" y2="75" />
            <line x1="110" y1="68" x2="94" y2="70" />
            <line x1="109" y1="77" x2="93" y2="75" />
          </g>
          {/* Nose */}
          <path d="M 60 72 Q 65 69 70 72 Q 65 78 60 72 Z" fill="#E85D88" />
          {eyes(49, 81, 62, '#5E3A24')}
          {cheeks(40, 90, 74)}
          {smile(65, 78, '#5E3A24')}
        </g>
      )}

      {id === 'owl' && (
        <g>
          {/* Ear tufts */}
          <path d="M 34 42 L 26 20 L 50 32 Z" fill="#8D6E63" stroke="#4A3229" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 96 42 L 104 20 L 80 32 Z" fill="#8D6E63" stroke="#4A3229" strokeWidth="3" strokeLinejoin="round" />
          {/* Body */}
          <ellipse cx="65" cy="96" rx="38" ry="34" fill="#8D6E63" stroke="#4A3229" strokeWidth="3.2" />
          <ellipse cx="65" cy="108" rx="24" ry="20" fill="#F5E6D3" />
          {/* Head face mask */}
          <ellipse cx="65" cy="62" rx="37" ry="31" fill="#A1887F" stroke="#4A3229" strokeWidth="3.2" />
          <circle cx="49" cy="60" r="15" fill="#FFF8EC" stroke="#4A3229" strokeWidth="2.4" />
          <circle cx="81" cy="60" r="15" fill="#FFF8EC" stroke="#4A3229" strokeWidth="2.4" />
          {/* Glasses bridge */}
          <line x1="63" y1="60" x2="67" y2="60" stroke="#4A3229" strokeWidth="3" />
          {eyes(49, 81, 60, '#3E2723')}
          {/* Beak */}
          <path d="M 59 69 L 71 69 L 65 81 Z" fill="#FFB300" stroke="#4A3229" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Graduation cap accent */}
          <polygon points="65,12 96,23 65,33 34,23" fill="#3E2723" stroke="#241512" strokeWidth="2" />
          <line x1="92" y1="24" x2="92" y2="39" stroke="#FFD54F" strokeWidth="3" strokeLinecap="round" />
          <circle cx="92" cy="40" r="3.5" fill="#FFD54F" />
        </g>
      )}

      {hearts}
    </svg>
  );
}
