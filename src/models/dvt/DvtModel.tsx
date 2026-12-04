import { Local } from './Local';
import { Route } from './Route';

export type DvtView = 'location' | 'long' | 'cross' | 'route';
export interface DvtModelProps {
  mode: DvtView;
  healthy: boolean;
  time: number;
}
export const cameraTarget: [number,number,number] = [0,0,0];

export function DvtModel({ mode, healthy, time }: DvtModelProps) {
  const seconds = Math.min(12, Math.max(0, time));
  if (mode === 'route' && !healthy && seconds >= 1) return <Route time={seconds}/>;
  return <Local healthy={healthy} section={mode === 'route' ? 'long' : mode} time={seconds} detached={mode==='route' && seconds>.24}/>;
}
