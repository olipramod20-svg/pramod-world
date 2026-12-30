import './styles/main.css';
import { GameApp } from './app/GameApp.js';

async function boot() {
  const root = document.getElementById('game-root');

  if (!root) {
    throw new Error('Missing #game-root element.');
  }

  const app = new GameApp(root);

  window.pramodWorld = app;

  try {
    await app.initialize();
    app.start();

    const bootScreen = document.getElementById('boot-screen');
    bootScreen?.classList.add('boot-screen-hidden');

    console.info('PRAMOD WORLD engine initialized.');
  } catch (error) {
    console.error('PRAMOD WORLD could not start:', error);

    root.innerHTML = `
      <section class="fatal-error">
        <h1>PRAMOD WORLD</h1>
        <p>The game could not initialize.</p>
        <p class="error-detail"></p>
        <button type="button" id="retry-game">Retry</button>
      </section>
    `;

    root.querySelector('.error-detail').textContent = error.message;

    root.querySelector('#retry-game').addEventListener('click', () => {
      window.location.reload();
    });
  }
}

boot();