import { createContext, useContext } from 'react';
import type { Game } from './game';

export const GameContext = createContext<Game | null>(null);

export function useGame(): Game {
  const g = useContext(GameContext);
  if (!g) throw new Error('GameContext missing');
  return g;
}
