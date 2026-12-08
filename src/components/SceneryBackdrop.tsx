import { Component, type ReactNode } from 'react';
import { publicAsset } from '../config/assets';
import type { ArenaEnvironmentId } from '../engine/types';

export function SceneryBackdrop({ scene }: { scene: ArenaEnvironmentId | 'studio' }) {
  return <div className="scenery-backdrop" data-scenery={scene} aria-hidden="true">
    <img src={publicAsset(`assets/backdrops/${scene}.webp`)} alt="" decoding="async" />
  </div>;
}

export class SceneryWebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}
