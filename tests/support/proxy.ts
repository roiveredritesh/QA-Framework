/**
 * Outbound proxy for tests, read from HTTPS_PROXY / https_proxy (and NO_PROXY for bypass).
 * Browsers and API request contexts do not pick the proxy up from the environment by themselves,
 * so the config and the `api` fixture pass this in. Returns undefined when no proxy is set.
 */
export function proxyFromEnv(): { server: string; bypass?: string; username?: string; password?: string } | undefined {
  const raw = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (!raw) return undefined;
  const url = new URL(raw);
  const bypass = process.env.NO_PROXY || process.env.no_proxy;
  return {
    server: `${url.protocol}//${url.host}`,
    ...(bypass ? { bypass } : {}),
    ...(url.username ? { username: decodeURIComponent(url.username), password: decodeURIComponent(url.password) } : {}),
  };
}
