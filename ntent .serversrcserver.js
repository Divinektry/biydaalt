warning: in the working copy of 'server/src/server.js', LF will be replaced by CRLF the next time Git touches it
[1mdiff --git a/server/src/server.js b/server/src/server.js[m
[1mindex 39a9a6e..fdc24a5 100644[m
[1m--- a/server/src/server.js[m
[1m+++ b/server/src/server.js[m
[36m@@ -1,3 +1,4 @@[m
[31m-import { env } from './config/env.js';[m
[32m+[m[32m﻿import { env } from './config/env.js';[m
 import app from './app.js';[m
[31m-app.listen(env.port, '127.0.0.1', () => console.log(`AquaPure API: http://localhost:${env.port}`));[m
[32m+[m[32mapp.listen(env.port, '0.0.0.0', () => console.log(`AquaPure API: http://localhost:${env.port}`));[m
[41m+[m
