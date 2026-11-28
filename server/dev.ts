import { createApp } from './app.js';
import { depsFromEnv } from './deps.js';

const port = Number(process.env.API_PORT ?? 3001);

createApp(depsFromEnv()).listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
