import { initBotId } from 'botid/client/core';

// Invisible bot check (Vercel BotID). Real visitors see nothing; requests from scripts and
// headless browsers to these forms are refused on the server. Paths are the pages whose
// forms post to the server. It only runs on Vercel, where the check service is available.
const forms = ['/admin/login', '/admin/setup', '/cart'];
if (process.env.NEXT_PUBLIC_VERCEL_ENV) {
  initBotId({
    protect: forms.flatMap((path) => [{ path, method: 'POST' }, { path: `${path}/`, method: 'POST' }]),
  });
}
