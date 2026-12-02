import { createContext, useContext } from 'react';
import type { Game } from './game';

export const GameContext = createContext<Game | null>(null);

export function useGame(): Game {
  const g = useContext(GameContext);
  if (!g) throw new Error('GameContext missing');
  return g;
}

export type View = 'home' | 'sanctuary' | 'codex' | 'lineage' | 'share' | 'profile' | 'achievements' | 'settings';

export const NavContext = createContext<(view: View) => void>(() => undefined);

/** Navigate to another screen. */
export function useNav(): (view: View) => void {
  return useContext(NavContext);
}
