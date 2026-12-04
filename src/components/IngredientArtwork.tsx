import React from 'react';
import { getNoteMeta } from '../utils/layeringEngine';

interface IngredientArtworkProps {
  noteName: string;
  noteIndex: number;
  className?: string;
}

type BotanicalMotif =
  | 'citrus'
  | 'floral'
  | 'wood'
  | 'spice'
  | 'coffee'
  | 'vanilla'
  | 'amber'
  | 'cherry'
  | 'apple'
  | 'herb'
  | 'oud'
  | 'marine';

function classifyMotif(noteLower: string): BotanicalMotif {
  if (
    noteLower.includes('bergamot') ||
    noteLower.includes('citroen') ||
    noteLower.includes('citrus') ||
    noteLower.includes('grapefruit') ||
    noteLower.includes('mandarijn') ||
    noteLower.includes('ananas')
  ) {
    return 'citrus';
  }
  if (
    noteLower.includes('kers') ||
    noteLower.includes('framboos') ||
    noteLower.includes('zwarte bes') ||
    noteLower.includes('pruim')
  ) {
    return 'cherry';
  }
  if (
    noteLower.includes('appel') ||
    noteLower.includes('peer') ||
    noteLower.includes('mango') ||
    noteLower.includes('kiwi')
  ) {
    return 'apple';
  }
  if (
    noteLower.includes('koffie') ||
    noteLower.includes('cacao') ||
    noteLower.includes('kastanje') ||
    noteLower.includes('amandel')
  ) {
    return 'coffee';
  }
  if (
    noteLower.includes('vanille') ||
    noteLower.includes('tonkaboon') ||
    noteLower.includes('honing') ||
    noteLower.includes('karamel') ||
    noteLower.includes('praline') ||
    noteLower.includes('toffee')
  ) {
    return 'vanilla';
  }
  if (
    noteLower.includes('roos') ||
    noteLower.includes('iris') ||
    noteLower.includes('lavendel') ||
    noteLower.includes('oranjebloesem')
  ) {
    return 'floral';
  }
  if (
    noteLower.includes('munt') ||
    noteLower.includes('salie') ||
    noteLower.includes('rozemarijn') ||
    noteLower.includes('tijm') ||
    noteLower.includes('hennep') ||
    noteLower.includes('viooltjesblad') ||
    noteLower.includes('eikenmos') ||
    noteLower.includes('thee')
  ) {
    return 'herb';
  }
  if (
    noteLower.includes('kaneel') ||
    noteLower.includes('kardemom') ||
    noteLower.includes('nootmuskaat') ||
    noteLower.includes('peper') ||
    noteLower.includes('gember') ||
    noteLower.includes('saffraan') ||
    noteLower.includes('steranijs')
  ) {
    return 'spice';
  }
  if (
    noteLower.includes('oud') ||
    noteLower.includes('wierook') ||
    noteLower.includes('tabak') ||
    noteLower.includes('leer') ||
    noteLower.includes('cognac') ||
    noteLower.includes('hars') ||
    noteLower.includes('benzo')
  ) {
    return 'oud';
  }
  if (
    noteLower.includes('ceder') ||
    noteLower.includes('sandel') ||
    noteLower.includes('hout') ||
    noteLower.includes('berk') ||
    noteLower.includes('vetiver') ||
    noteLower.includes('patchouli')
  ) {
    return 'wood';
  }
  if (
    noteLower.includes('zee') ||
    noteLower.includes('ambroxan') ||
    noteLower.includes('ambergris')
  ) {
    return 'marine';
  }
  return 'amber';
}

export const IngredientArtwork: React.FC<IngredientArtworkProps> = ({
  noteName,
  noteIndex,
  className = '',
}) => {
  const meta = getNoteMeta(noteName, noteIndex);
  const motif = classifyMotif(noteName.toLowerCase());
  const c = meta.color;

  switch (motif) {
    case 'citrus':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`cit-${noteIndex}-${noteName.replace(/\W/g, '')}`} cx="38%" cy="36%">
              <stop offset="0%" stopColor="#FFF7D6" />
              <stop offset="45%" stopColor={c} />
              <stop offset="100%" stopColor="#7C5308" />
            </radialGradient>
          </defs>
          <path d="M58 24 C74 8, 98 14, 96 34 C82 40, 68 36, 58 24 Z" fill="#2F6F3E" opacity="0.92" />
          <circle cx="58" cy="68" r="40" fill={`url(#cit-${noteIndex}-${noteName.replace(/\W/g, '')})`} stroke="#FFF3C4" strokeWidth="3" />
          <circle cx="58" cy="68" r="32" fill="none" stroke="#FFFBEB" strokeOpacity="0.65" strokeWidth="1.5" strokeDasharray="16 6" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="58"
              y1="68"
              x2={58 + Math.cos((deg * Math.PI) / 180) * 32}
              y2={68 + Math.sin((deg * Math.PI) / 180) * 32}
              stroke="#FFF8DC"
              strokeWidth="1.6"
              strokeOpacity="0.72"
            />
          ))}
          <circle cx="58" cy="68" r="5" fill="#FFFBEB" />
        </svg>
      );

    case 'cherry':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path d="M58 14 C56 36, 42 52, 38 68" fill="none" stroke="#4D7C0F" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M58 14 C68 38, 78 54, 82 72" fill="none" stroke="#4D7C0F" strokeWidth="3" strokeLinecap="round" />
          <path d="M58 16 C78 10, 96 20, 88 34 C74 34, 64 26, 58 16 Z" fill="#3F6212" />
          <circle cx="38" cy="80" r="24" fill={c} />
          <ellipse cx="30" cy="72" rx="7" ry="4" transform="rotate(-25 30 72)" fill="#FFE4E6" opacity="0.55" />
          <circle cx="80" cy="84" r="22" fill={c} opacity="0.92" />
          <ellipse cx="73" cy="76" rx="6" ry="3.5" transform="rotate(-20 73 76)" fill="#FFE4E6" opacity="0.5" />
        </svg>
      );

    case 'apple':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path d="M60 16 C60 28, 58 34, 60 40" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <path d="M61 24 C78 12, 96 22, 86 36 C74 36, 66 30, 61 24 Z" fill="#4D7C0F" />
          <path
            d="M60 36 C42 30, 22 44, 24 72 C26 98, 46 108, 60 102 C74 108, 94 98, 96 72 C98 44, 78 30, 60 36 Z"
            fill={c}
          />
          <ellipse cx="42" cy="56" rx="9" ry="16" transform="rotate(-18 42 56)" fill="#FFFFFF" opacity="0.28" />
        </svg>
      );

    case 'coffee':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <g transform="rotate(-22 44 64)">
            <ellipse cx="44" cy="64" rx="22" ry="32" fill="#451A03" stroke={c} strokeWidth="2" />
            <path d="M44 34 C38 50, 50 78, 44 94" fill="none" stroke="#1C0A00" strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx="36" cy="52" rx="5" ry="11" fill="#92400E" opacity="0.45" />
          </g>
          <g transform="rotate(24 78 72)">
            <ellipse cx="78" cy="72" rx="20" ry="29" fill="#5C260A" stroke={c} strokeWidth="1.8" />
            <path d="M78 45 C84 60, 72 82, 78 99" fill="none" stroke="#1C0A00" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'vanilla':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path d="M26 96 C46 72, 66 44, 96 20" stroke="#3F1D0B" strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M42 104 C60 80, 76 54, 102 30" stroke="#582912" strokeWidth="6" strokeLinecap="round" fill="none" />
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="56"
              cy="66"
              rx="10"
              ry="24"
              transform={`rotate(${deg} 56 66) translate(0 -18)`}
              fill={c}
              opacity="0.88"
            />
          ))}
          <circle cx="56" cy="66" r="8" fill="#FEF3C7" />
        </svg>
      );

    case 'floral':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="60"
              cy="62"
              rx="14"
              ry="28"
              transform={`rotate(${deg} 60 62) translate(0 -16)`}
              fill={c}
              opacity="0.84"
            />
          ))}
          <circle cx="60" cy="62" r="14" fill="#FDE68A" opacity="0.92" />
          <circle cx="60" cy="62" r="7" fill="#FFFFFF" opacity="0.7" />
        </svg>
      );

    case 'herb':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path d="M30 102 C48 74, 68 48, 92 20" stroke="#166534" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M48 76 C28 70, 22 52, 36 42 C50 48, 54 64, 48 76 Z" fill={c} opacity="0.9" />
          <path d="M62 60 C82 64, 96 50, 86 36 C72 38, 62 48, 62 60 Z" fill={c} opacity="0.82" />
          <path d="M68 50 C52 38, 52 20, 68 16 C76 26, 76 40, 68 50 Z" fill="#4ADE80" opacity="0.78" />
        </svg>
      );

    case 'spice':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <rect x="34" y="24" width="16" height="72" rx="7" transform="rotate(-18 42 60)" fill="#92400E" stroke={c} strokeWidth="2" />
          <rect x="56" y="28" width="15" height="70" rx="7" transform="rotate(14 63 63)" fill="#78350F" stroke={c} strokeWidth="2" />
          <circle cx="84" cy="78" r="11" fill={c} opacity="0.9" />
          <circle cx="34" cy="84" r="8" fill={c} opacity="0.78" />
        </svg>
      );

    case 'wood':
    case 'oud':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path
            d="M36 98 L44 26 C52 20, 74 22, 82 28 L90 98 C74 106, 52 106, 36 98 Z"
            fill="#451A03"
            stroke={c}
            strokeWidth="2.2"
          />
          <ellipse cx="63" cy="27" rx="19" ry="7" fill="#B45309" stroke="#FDE68A" strokeOpacity="0.4" />
          <path d="M52 38 C50 62, 54 80, 50 96" stroke={c} strokeOpacity="0.5" strokeWidth="2" fill="none" />
          <path d="M68 40 C72 60, 68 82, 72 96" stroke="#FDE68A" strokeOpacity="0.3" strokeWidth="1.6" fill="none" />
        </svg>
      );

    case 'marine':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <polygon points="60,16 94,46 82,94 38,94 26,46" fill={c} fillOpacity="0.32" stroke={c} strokeWidth="2.5" />
          <polygon points="60,26 84,50 74,84 46,84 36,50" fill={c} fillOpacity="0.42" />
          <line x1="60" y1="16" x2="60" y2="94" stroke="#E0F2FE" strokeOpacity="0.6" strokeWidth="1.5" />
          <line x1="26" y1="46" x2="94" y2="46" stroke="#E0F2FE" strokeOpacity="0.45" strokeWidth="1.5" />
        </svg>
      );

    case 'amber':
    default:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <polygon points="60,18 92,44 80,96 40,96 28,44" fill={c} fillOpacity="0.8" stroke="#FEF3C7" strokeOpacity="0.55" strokeWidth="2" />
          <polygon points="60,18 92,44 60,62 28,44" fill="#FFFBEB" fillOpacity="0.28" />
          <polygon points="60,62 80,96 40,96" fill="#000000" fillOpacity="0.22" />
        </svg>
      );
  }
};
