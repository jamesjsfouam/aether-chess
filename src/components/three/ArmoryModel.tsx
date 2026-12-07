import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { Color, FactionId, PieceType } from '../../engine/types';
import { DynamicPieceLoader } from './DynamicPieceLoader';

export function ArmoryModel({ faction, type, color }: { faction: FactionId; type: PieceType; color: Color }) {
  return (
    <div className="h-48 rounded-xl border border-white/15 bg-[#101722]" aria-label="Modelo 3D interactivo">
      <Canvas dpr={[1, 1.5]} camera={{ position: [1.6, 1.3, 2.1], fov: 37 }}>
        <ambientLight intensity={0.75} />
        <directionalLight position={[2, 4, 2]} intensity={2.5} color="#f8fafc" />
        <directionalLight position={[-2, 2, -2]} intensity={1.8} color="#93c5fd" />
        <DynamicPieceLoader faction={faction} pieceType={type} color={color} />
        <OrbitControls target={[0, 0.48, 0]} enablePan={false} minDistance={1.5} maxDistance={3.8} autoRotate />
      </Canvas>
    </div>
  );
}
