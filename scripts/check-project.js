import fs from 'node:fs';

const required = [
  'index.html',
  'package.json',
  'src/main.js',
  'src/app/GameApp.js',
  'src/core/GameLoop.js',
  'src/core/GameState.js',
  'src/core/EventBus.js',
  'src/core/ErrorReporter.js',
  'src/config/gameConfig.js'
];

const missing = required.filter((path) => !fs.existsSync(path));

if (missing.length) {
  console.error('Project check failed. Missing files:');
  for (const path of missing) console.error(`- ${path}`);
  process.exitCode = 1;
} else {
  console.log('PRAMOD WORLD project structure check passed.');
}