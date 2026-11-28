import { createApp } from '../server/app.js';
import { depsFromEnv } from '../server/deps.js';

export default createApp(depsFromEnv());
