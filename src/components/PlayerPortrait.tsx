import React from 'react';
import type { FaceTraits } from '../game/types';

interface PlayerPortraitProps {
  face: FaceTraits;
  primaryColor: string;
  accentColor: string;
  headgear?: 'helmet' | 'cap' | 'none';
  mood?: 'focused' | 'happy' | 'shocked' | 'appeal';
  size?: number;
  className?: string;
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

export const PlayerPortrait: React.FC<PlayerPortraitProps> = ({
  face,
  primaryColor,
  accentColor,
  headgear = 'none',
  mood = 'focused',
  size = 56,
  className = '',
}) => {
  const shadowSkin = shadeHex(face.skinTone, -26);
  const lightSkin = shadeHex(face.skinTone, 16);
  const browY = mood === 'shocked' ? 37 : mood === 'appeal' ? 39 : 40;
  const browTilt = mood === 'focused' ? 1.8 : mood === 'appeal' ? 2.6 : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Background crest disc */}
      <defs>
        <radialGradient id={`bg_${primaryColor.replace('#', '')}`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor={shadeHex(primaryColor, 34)} />
          <stop offset="100%" stopColor={shadeHex(primaryColor, -42)} />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill={`url(#bg_${primaryColor.replace('#', '')})`} stroke="rgba(255,255,255,0.22)" strokeWidth="2" />

      {/* Shoulders & Cricket Jersey */}
      <path d="M16 96 C20 74 36 69 50 69 C64 69 80 74 84 96 Z" fill={primaryColor} />
      <path d="M36 72 L50 86 L64 72" fill="none" stroke={accentColor} strokeWidth="5" strokeLinejoin="round" />
      <path d="M40 71 L50 81 L60 71 Z" fill={shadeHex(primaryColor, -24)} />

      {/* Neck */}
      <rect x="42" y="61" width="16" height="15" rx="6" fill={shadowSkin} />
      <ellipse cx="50" cy="67" rx="8" ry="4" fill={face.skinTone} opacity="0.5" />

      {/* Ears */}
      <ellipse cx="26" cy="48" rx="4.5" ry="7.5" fill={shadowSkin} />
      <ellipse cx="74" cy="48" rx="4.5" ry="7.5" fill={shadowSkin} />

      {/* Face silhouette */}
      <path
        d="M28 42 C28 24 38 18 50 18 C62 18 72 24 72 42 C72 56 63 68 50 68 C37 68 28 56 28 42 Z"
        fill={face.skinTone}
      />
      {/* Cheekbone highlight */}
      <ellipse cx="38" cy="49" rx="6" ry="3.5" fill={lightSkin} opacity="0.45" />
      <ellipse cx="62" cy="49" rx="6" ry="3.5" fill={lightSkin} opacity="0.45" />

      {/* Hair (when no helmet/cap) */}
      {headgear === 'none' && face.hairStyle === 'short' && (
        <path d="M27 40 C26 20 38 14 50 14 C62 14 74 20 73 40 C69 30 61 26 50 26 C39 26 31 30 27 40 Z" fill={face.hairColor} />
      )}
      {headgear === 'none' && face.hairStyle === 'fade' && (
        <>
          <path d="M28 38 C28 21 38 15 50 15 C62 15 72 21 72 38 L68 31 C60 25 40 25 32 31 Z" fill={face.hairColor} />
          <path d="M28 36 L32 31 L32 42 L28 42 Z" fill={face.hairColor} opacity="0.45" />
          <path d="M72 36 L68 31 L68 42 L72 42 Z" fill={face.hairColor} opacity="0.45" />
        </>
      )}
      {headgear === 'none' && face.hairStyle === 'curly' && (
        <g fill={face.hairColor}>
          <circle cx="34" cy="24" r="9" />
          <circle cx="44" cy="19" r="9.5" />
          <circle cx="56" cy="19" r="9.5" />
          <circle cx="66" cy="24" r="9" />
          <circle cx="29" cy="33" r="6.5" />
          <circle cx="71" cy="33" r="6.5" />
        </g>
      )}
      {headgear === 'none' && face.hairStyle === 'spiky' && (
        <path d="M28 39 L31 20 L39 24 L45 12 L52 21 L59 13 L64 23 L71 19 L72 39 C65 28 35 28 28 39 Z" fill={face.hairColor} />
      )}
      {headgear === 'none' && face.hairStyle === 'long' && (
        <>
          <path d="M23 56 C22 25 33 14 50 14 C67 14 78 25 77 56 L71 54 C71 34 64 26 50 26 C36 26 29 34 29 54 Z" fill={face.hairColor} />
        </>
      )}
      {headgear === 'none' && face.hairStyle === 'bun' && (
        <>
          <circle cx="50" cy="14" r="8" fill={face.hairColor} />
          <path d="M27 40 C27 20 38 16 50 16 C62 16 73 20 73 40 C68 30 60 27 50 27 C40 27 32 30 27 40 Z" fill={face.hairColor} />
        </>
      )}

      {/* Headband */}
      {face.headband && headgear === 'none' && (
        <rect x="27" y="29" width="46" height="5" rx="2" fill={accentColor} />
      )}

      {/* Facial Hair */}
      {face.beardStyle === 'full' && (
        <path
          d="M29 48 C29 63 39 70 50 70 C61 70 71 63 71 48 L67 49 C66 57 60 61 50 61 C40 61 34 57 33 49 Z"
          fill={face.hairColor}
          opacity="0.92"
        />
      )}
      {face.beardStyle === 'stubble' && (
        <path
          d="M30 50 C31 63 40 68 50 68 C60 68 69 63 70 50 C66 58 58 63 50 63 C42 63 34 58 30 50 Z"
          fill={face.hairColor}
          opacity="0.28"
        />
      )}
      {face.beardStyle === 'mustache' && (
        <path
          d="M40 55 C44 52 48 53 50 54.5 C52 53 56 52 60 55 C57 57 53 57 50 55.5 C47 57 43 57 40 55 Z"
          fill={face.hairColor}
        />
      )}
      {face.beardStyle === 'goatee' && (
        <path d="M42 57 C45 66 55 66 58 57 L55 59 C52 61 48 61 45 59 Z" fill={face.hairColor} />
      )}

      {/* Eyes */}
      <g>
        <ellipse cx="40" cy="45" rx="4.2" ry={mood === 'shocked' ? 4.2 : 2.9} fill="#fdfbf7" />
        <ellipse cx="60" cy="45" rx="4.2" ry={mood === 'shocked' ? 4.2 : 2.9} fill="#fdfbf7" />
        <circle cx="40" cy="45" r={mood === 'shocked' ? 2.1 : 1.9} fill="#181412" />
        <circle cx="60" cy="45" r={mood === 'shocked' ? 2.1 : 1.9} fill="#181412" />
        <circle cx="40.9" cy="44.2" r="0.7" fill="#fff" />
        <circle cx="60.9" cy="44.2" r="0.7" fill="#fff" />
      </g>

      {/* Eyebrows */}
      <path
        d={`M34 ${browY - browTilt * 0.5} Q40 ${browY - 2.6} 46 ${browY + browTilt}`}
        stroke={face.hairColor}
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={`M54 ${browY + browTilt} Q60 ${browY - 2.6} 66 ${browY - browTilt * 0.5}`}
        stroke={face.hairColor}
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />

      {/* Nose */}
      <path d="M50 45 L48 52 Q50 54 52 52" fill="none" stroke={shadowSkin} strokeWidth="1.8" strokeLinecap="round" />

      {/* Mouth reacting to mood */}
      {mood === 'happy' && (
        <path d="M42 57 Q50 64 58 57 Z" fill="#fff" stroke="#72332a" strokeWidth="1.4" />
      )}
      {mood === 'shocked' && (
        <ellipse cx="50" cy="59" rx="4.2" ry="5" fill="#461e1a" />
      )}
      {mood === 'appeal' && (
        <path d="M43 58 Q50 63 57 58" fill="#5e241f" stroke="#5e241f" strokeWidth="2.5" strokeLinecap="round" />
      )}
      {mood === 'focused' && (
        <path d="M44 58.5 Q50 60 56 58.5" fill="none" stroke="#6f3a31" strokeWidth="2" strokeLinecap="round" />
      )}

      {/* Glasses */}
      {face.glasses && (
        <g fill="none" stroke="#22252b" strokeWidth="1.8">
          <rect x="33.5" y="40.5" width="13" height="9" rx="2.5" />
          <rect x="53.5" y="40.5" width="13" height="9" rx="2.5" />
          <line x1="46.5" y1="44.5" x2="53.5" y2="44.5" />
        </g>
      )}

      {/* Team Cap */}
      {headgear === 'cap' && (
        <g>
          <path d="M25 36 C25 18 36 12 50 12 C64 12 75 18 75 36 Z" fill={primaryColor} />
          <path d="M25 34 Q50 28 75 34 L79 39 Q50 32 21 39 Z" fill={accentColor} />
          <circle cx="50" cy="24" r="3" fill={accentColor} />
        </g>
      )}

      {/* Cricket Helmet + Steel Grille */}
      {headgear === 'helmet' && (
        <g>
          <path d="M23 41 C23 17 35 11 50 11 C65 11 77 17 77 41 C77 47 75 50 72 52 L70 36 C60 28 40 28 30 36 L28 52 C25 50 23 47 23 41 Z" fill={primaryColor} />
          <path d="M26 35 Q50 29 74 35 L77 39 Q50 33 23 39 Z" fill={shadeHex(primaryColor, -28)} />
          <circle cx="50" cy="23" r="3.5" fill={accentColor} />
          {/* Steel face grille */}
          <g stroke="#d5dbe0" strokeWidth="1.6" fill="none" opacity="0.88">
            <path d="M28 51 Q50 56 72 51" />
            <path d="M30 57 Q50 63 70 57" />
            <line x1="39" y1="50" x2="39" y2="62" />
            <line x1="50" y1="52" x2="50" y2="65" />
            <line x1="61" y1="50" x2="61" y2="62" />
          </g>
        </g>
      )}
    </svg>
  );
};
