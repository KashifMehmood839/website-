import { createApiApp } from './_server.mjs';

const appPromise = createApiApp();

export default async function handler(req, res) {
  const parsed = new URL(req.url || '/', 'http://localhost');
  const apiPath = parsed.searchParams.get('__bvd_api');
  if (apiPath !== null) {
    parsed.searchParams.delete('__bvd_api');
    const qs = parsed.searchParams.toString();
    const normalizedPath = apiPath.replace(/^\/+/, '');
    req.url = `/api/${normalizedPath}${qs ? `?${qs}` : ''}`;
  }
  const app = await appPromise;
  return app(req, res);
}
