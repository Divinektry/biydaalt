import { env } from './config/env.js';
import app from './app.js';
app.listen(env.port, '127.0.0.1', () => console.log(`AquaPure API: http://localhost:${env.port}`));
