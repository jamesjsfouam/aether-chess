import { publicAsset } from '../../config/assets';
import React from 'react';
import type { FactionId, PieceType } from '../../engine/types';

export interface Piece3DRendererProps {
  type: PieceType;
  faction: FactionId;
  overpowered?: boolean;
  color?: 'w' | 'b';
  pieceStyle?: 'faction_svg' | 'staunton_svg';
  readyGlow?: boolean;
  className?: string;
}

/**
 * Legacy no-op export kept for backwards compatibility; all vector shading and
 * faction details live inside the Neo-Staunton / Faction SVG assets.
 */
export const Piece3DFilterDefs: React.FC = () => null;

export const Piece3DRenderer: React.FC<Piece3DRendererProps> = ({
  type,
  faction,
  overpowered = false,
  color,
  pieceStyle = 'faction_svg',
  readyGlow = false,
  className = 'w-full h-full',
}) => {
  const pieceColor = color ?? (faction === 'classic' ? 'b' : 'w');
  const upper = type.toUpperCase();
  const useClassicSvg = pieceStyle === 'staunton_svg' || faction === 'classic';
  const src = useClassicSvg
    ? publicAsset(`/assets/pieces/${pieceColor}${upper}.svg`)
    : publicAsset(`/assets/pieces/${faction}/${pieceColor}${upper}.svg`);

  const baseFilter =
    pieceColor === 'b'
      ? 'drop-shadow(0 0 1.5px rgba(226,232,240,0.65)) drop-shadow(0 3px 5px rgba(0,0,0,0.6))'
      : 'drop-shadow(0 1px 0 rgba(2,6,23,0.85)) drop-shadow(0 -1px 0 rgba(2,6,23,0.75)) drop-shadow(1px 0 0 rgba(2,6,23,0.75)) drop-shadow(-1px 0 0 rgba(2,6,23,0.75)) drop-shadow(0 3px 4px rgba(2,6,23,0.45))';

  const filter = overpowered
    ? `${baseFilter} drop-shadow(0 0 3px rgba(234,179,8,0.75))`
    : baseFilter;

  const glowRingColor =
    faction === 'future'
      ? 'rgba(56, 189, 248, 0.36)'
      : faction === 'medieval'
      ? 'rgba(251, 191, 36, 0.36)'
      : 'rgba(52, 211, 153, 0.36)';

  return (
    <div
      className={`relative flex items-center justify-center select-none transition-transform duration-150 hover:-translate-y-0.5 hover:scale-[1.04] ${className}`}
    >
      {readyGlow && (
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(ellipse at center, ${glowRingColor} 0%, transparent 70%)`,
          }}
          className="pointer-events-none absolute bottom-0 left-1/2 h-2.5 w-[74%] -translate-x-1/2 rounded-full"
        />
      )}
      <img
        src={src}
        alt={`${faction} ${pieceColor} ${type}`}
        draggable={false}
        style={{ filter, imageRendering: 'auto' }}
        className="relative z-10 h-full w-full object-contain pointer-events-none select-none"
      />
    </div>
  );
};

export default Piece3DRenderer;
