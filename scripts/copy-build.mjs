import { copyFileSync } from 'node:fs';
copyFileSync('build/app.js', 'app.js');
console.log('app.js actualizado');