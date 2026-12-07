import React from 'react';
import { Piece3DRenderer, type Piece3DRendererProps } from './Piece3DRenderer';

export type Props = Piece3DRendererProps;

export const FactionPieceSVG: React.FC<Props> = (props) => {
  return <Piece3DRenderer {...props} />;
};

export default FactionPieceSVG;
