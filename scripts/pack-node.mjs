// After `BUILD_STANDALONE=1 next build`: puts everything the server needs into deploy/
// (the standalone server, public files and built assets), ready to copy to the host.
// Start it with `node app.js` inside deploy/.
import { cpSync, rmSync, existsSync, writeFileSync } from 'node:fs';

const out = 'deploy';
if (!existsSync('.next/standalone/server.js')) {
  console.error('No standalone build found. Run: npm run build:node');
  process.exit(1);
}
rmSync(out, { recursive: true, force: true });
cpSync('.next/standalone', out, { recursive: true });
cpSync('public', `${out}/public`, { recursive: true });
cpSync('.next/static', `${out}/.next/static`, { recursive: true });
// Startup file for hosting panels that ask for one. Next's own server reads HOSTNAME as the
// address to listen on, and many servers set HOSTNAME to the machine's name, so it is fixed here.
writeFileSync(`${out}/app.js`, "process.env.HOSTNAME = process.env.BIND_HOST || '0.0.0.0';\nrequire('./server.js');\n");
console.log(`Ready in ${out}/ (start with: node app.js)`);
