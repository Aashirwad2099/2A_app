import { config } from '../src/config/index.js';

const url = `${config.cricbuzz.baseUrl}/matches/v1/live`;
console.log('GET', url);
console.log('key present', Boolean(config.cricbuzz.apiKey), 'len', config.cricbuzz.apiKey.length);

try {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  const res = await fetch(url, {
    signal: ctrl.signal,
    headers: {
      'x-rapidapi-key': config.cricbuzz.apiKey,
      'x-rapidapi-host': config.cricbuzz.host,
      Accept: 'application/json',
    },
  });
  clearTimeout(t);
  console.log('HTTP', res.status, res.statusText);
  const text = await res.text();
  console.log('bytes', text.length);
  console.log('preview', text.slice(0, 500));
} catch (e) {
  const err = e as Error & { cause?: unknown };
  console.error('FAIL', err.name, err.message);
  console.error('CAUSE', err.cause);
}
