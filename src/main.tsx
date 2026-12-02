import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { Game } from './ui/game';
import { registerServiceWorker } from './pwa';
import './styles/base.css';
import './styles/creature.css';
import './styles/components.css';
import './styles/genesis.css';
import './styles/overlay.css';

const game = new Game();
void game.init();

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App game={game} />
    </StrictMode>,
  );
}

registerServiceWorker();
