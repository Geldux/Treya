// After `BUILD_STANDALONE=1 next build`: puts everything the server needs into deploy/
// (the standalone server, public files and built assets), ready to copy to the host.
// Start it with `node app.js` inside deploy/.
import { cpSync, rmSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';

const out = 'deploy';
if (!existsSync('.next/standalone/server.js')) {
  console.error('No standalone build found. Run: npm run build:node');
  process.exit(1);
}
rmSync(out, { recursive: true, force: true });
// Keep links inside the build relative, so deploy/ works on its own once copied elsewhere.
cpSync('.next/standalone', out, { recursive: true, verbatimSymlinks: true });
cpSync('public', `${out}/public`, { recursive: true });
cpSync('.next/static', `${out}/.next/static`, { recursive: true });
// Backup and restore tools, run on the host with: node --env-file=... tools/backup.mjs
mkdirSync(`${out}/tools`);
for (const f of ['db-connect.mjs', 'backup.mjs', 'restore.mjs']) cpSync(`scripts/${f}`, `${out}/tools/${f}`);
// Startup file for hosting panels that ask for one. Next's own server reads HOSTNAME as the
// address to listen on, and many servers set HOSTNAME to the machine's name, so it is fixed here.
writeFileSync(`${out}/app.js`, "process.env.HOSTNAME = process.env.BIND_HOST || '0.0.0.0';\nrequire('./server.js');\n");
console.log(`Ready in ${out}/ (start with: node app.js)`);
