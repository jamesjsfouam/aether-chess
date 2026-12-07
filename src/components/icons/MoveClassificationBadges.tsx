import React from 'react';
import type { MoveClassification } from '../../engine/types';

export interface ClassificationMeta {
  id: MoveClassification;
  label: string;
  color: string;
}

export const CLASSIFICATION_META: Record<MoveClassification, ClassificationMeta> = {
  brilliant: { id: 'brilliant', label: 'Brillante (!!)', color: '#1baca6' },
  great: { id: 'great', label: 'Gran Jugada (!)', color: '#5c8bb0' },
  best: { id: 'best', label: 'Mejor Jugada', color: '#96bc4b' },
  excellent: { id: 'excellent', label: 'Excelente', color: '#96bc4b' },
  good: { id: 'good', label: 'Buena', color: '#95af8a' },
  book: { id: 'book', label: 'Teoría', color: '#a88865' },
  inaccuracy: { id: 'inaccuracy', label: 'Imprecisión (?!) ', color: '#f7c631' },
  mistake: { id: 'mistake', label: 'Error (?)', color: '#e6912c' },
  miss: { id: 'miss', label: 'Oportunidad Perdida', color: '#ff7769' },
  blunder: { id: 'blunder', label: 'Grave Error (??)', color: '#ca3431' },
};

export function classifyMoveByCpDelta(
  cpLoss: number,
  options: {
    isBrilliant?: boolean;
    isTopEngine?: boolean;
    isOpeningBook?: boolean;
    missedMate?: boolean;
  } = {}
): MoveClassification {
  if (options.isBrilliant) return 'brilliant';
  if (options.isOpeningBook) return 'book';
  if (options.missedMate) return 'miss';
  if (cpLoss <= -40) return 'great';
  if (options.isTopEngine || cpLoss <= 15) return 'best';
  if (cpLoss <= 45) return 'excellent';
  if (cpLoss <= 95) return 'good';
  if (cpLoss <= 180) return 'inaccuracy';
  if (cpLoss <= 340) return 'mistake';
  return 'blunder';
}

export const MoveClassificationBadge: React.FC<{
  kind: MoveClassification;
  className?: string;
}> = ({ kind, className = 'h-5 w-5' }) => {
  const meta = CLASSIFICATION_META[kind];

  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-label={meta.label}
      role="img"
    >
      {/* Subtle outer shadow & crisp badge circle */}
      <circle
        cx="16"
        cy="16"
        r="14.5"
        fill={meta.color}
        stroke="#0f172a"
        strokeWidth="1.5"
      />
      <circle
        cx="16"
        cy="16"
        r="12.5"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1"
      />

      {kind === 'brilliant' && (
        <text
          x="16"
          y="21.5"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="15.5"
          fontWeight="900"
          fontFamily="Inter, system-ui, sans-serif"
          letterSpacing="-1"
        >
          !!
        </text>
      )}

      {kind === 'great' && (
        <text
          x="16"
          y="22"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="17"
          fontWeight="900"
          fontFamily="Inter, system-ui, sans-serif"
        >
          !
        </text>
      )}

      {kind === 'best' && (
        <polygon
          points="16,6.5 18.8,12.4 25.3,13.3 20.6,17.8 21.8,24.2 16,21.1 10.2,24.2 11.4,17.8 6.7,13.3 13.2,12.4"
          fill="#ffffff"
        />
      )}

      {(kind === 'excellent' || kind === 'good') && (
        <path
          d="M9.5 16.5 L14 21 L22.8 11.5"
          fill="none"
          stroke="#ffffff"
          strokeWidth={kind === 'excellent' ? '3.4' : '2.7'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {kind === 'book' && (
        <g fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8.5 10.5 C11.5 10.5 14.5 11.5 16 13 C17.5 11.5 20.5 10.5 23.5 10.5 L23.5 21.5 C20.5 21.5 17.5 22.3 16 23.5 C14.5 22.3 11.5 21.5 8.5 21.5 Z" />
          <line x1="16" y1="13" x2="16" y2="23.5" />
        </g>
      )}

      {kind === 'inaccuracy' && (
        <text
          x="16"
          y="21.5"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="14.5"
          fontWeight="900"
          fontFamily="Inter, system-ui, sans-serif"
          letterSpacing="-0.8"
        >
          ?!
        </text>
      )}

      {kind === 'mistake' && (
        <text
          x="16"
          y="22"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="17"
          fontWeight="900"
          fontFamily="Inter, system-ui, sans-serif"
        >
          ?
        </text>
      )}

      {kind === 'miss' && (
        <g stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round">
          <line x1="11" y1="11" x2="21" y2="21" />
          <line x1="21" y1="11" x2="11" y2="21" />
        </g>
      )}

      {kind === 'blunder' && (
        <text
          x="16"
          y="21.5"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="14.5"
          fontWeight="900"
          fontFamily="Inter, system-ui, sans-serif"
          letterSpacing="-1"
        >
          ??
        </text>
      )}
    </svg>
  );
};
