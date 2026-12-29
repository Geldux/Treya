// Runs once when the server starts. Cleans every log line of personal details and writes
// one searchable line for each failed request. See lib/server/log.js.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { installLogScrub } = await import('./lib/server/log.js');
  installLogScrub();
}

export async function onRequestError(err, request, context) {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { logError } = await import('./lib/server/log.js');
  logError('request', err, {
    method: request?.method || '',
    path: String(request?.path || '').split('?')[0],
    route: context?.routePath || '',
    kind: context?.routeType || '',
  });
}
