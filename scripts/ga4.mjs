// Local Node 24 tool. Never import into the website.
import { randomBytes, createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile, rename, chmod } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

const dir = join(homedir(), '.config', 'juleswellner-ga4');
const tokenFile = join(dir, 'oauth.json');
const scopes = ['analytics.edit', 'analytics.readonly'].map(s => 'https://www.googleapis.com/auth/' + s);
const streamId = 'G-7VWZR5Z902';
const nonce = () => randomBytes(32).toString('base64url');

async function exchange(params) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', body: new URLSearchParams(params),
  });
  const data = await response.json();
  if (!response.ok) throw Error('Google OAuth failed: ' + data.error + '. Run login again.');
  return data;
}

async function login(file) {
  if (!file) throw Error('Supply the path to the Desktop app JSON file.');
  const { installed } = JSON.parse(await readFile(file, 'utf8'));
  if (!installed?.client_id || !installed.client_secret) throw Error('Expected a Desktop app OAuth client.');
  const { client_id, client_secret } = installed;
  const state = nonce();
  const verifier = nonce();
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const redirect_uri = 'http://127.0.0.1:' + server.address().port + '/';
  const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  auth.search = new URLSearchParams({
    client_id, redirect_uri, state, response_type: 'code', access_type: 'offline',
    prompt: 'consent', scope: scopes.join(' '), code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  });
  let timer;
  try {
    const code = await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(Error('Sign-in timed out.')), 300000);
      server.on('request', (req, res) => {
        const params = new URL(req.url, redirect_uri).searchParams;
        if (params.get('state') !== state) return res.writeHead(400).end();
        res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
        res.end('Return to Codex for the authorization result. You can close this tab.');
        if (params.get('code')) resolve(params.get('code'));
        else reject(Error('Google authorization was declined.'));
      });
      execFile('xdg-open', [auth.href], error => {
        if (error) console.log('Open this sign-in link locally:', auth.href);
      });
    });
    const result = await exchange({ client_id, client_secret, code, redirect_uri,
      code_verifier: verifier, grant_type: 'authorization_code' });
    if (!result.refresh_token || !scopes.every(scope => result.scope?.split(' ').includes(scope))) {
      throw Error('Missing offline access or Analytics permissions.');
    }
    await mkdir(dir, { recursive: true, mode: 0o700 });
    await chmod(dir, 0o700);
    const tmp = join(dir, nonce());
    await writeFile(tmp, JSON.stringify({ client_id, client_secret, refresh_token: result.refresh_token }),
      { mode: 0o600, flag: 'wx' });
    await rename(tmp, tokenFile);
    console.log('Google authorization saved locally.');
  } finally {
    clearTimeout(timer);
    server.close();
    server.closeAllConnections();
  }
}

const dimensions = {
    artwork_title: 'Artwork Title', artwork_slug: 'Artwork Slug',
    artwork_category: 'Artwork Category', artwork_year: 'Artwork Year',
    feed_position: 'Feed Position', view_count: 'Available Perspectives',
    view_number: 'Perspective Number', explored: 'Multiple Perspectives Viewed',
    last_artwork: 'Last Artwork Before Contact', depth_percent: 'Feed Scroll Depth',
    orientation: 'Screen Orientation', destination: 'Navigation Destination',
    vital_name: 'Web Vital Name', vital_rating: 'Web Vital Rating',
    image_context: 'Image Error Context'
  };
const metrics = {
    viewing_ms: 'Artwork Viewing Time', opening_ms: 'Gallery Opening Time',
    first_open_ms: 'Time to First Artwork Open', views_seen: 'Perspectives Viewed',
    vital_value: 'Web Vital Value'
  };


async function main(command, file) {
  if (command === 'login') return login(file);
  if (!['preview', 'apply', 'report'].includes(command)) {
    throw Error('Usage: node scripts/ga4.mjs login <desktop.json> | preview | apply | report');
  }
  const credentials = JSON.parse(await readFile(tokenFile, 'utf8'));
  const { access_token } = await exchange({ ...credentials, grant_type: 'refresh_token' });
  async function request(path, method = 'GET', body) {
    const response = await fetch('https://' + path, {
      method, headers: { Authorization: 'Bearer ' + access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw Error(response.status + ' ' + data.error?.message);
    return data;
  }
  const admin = 'analyticsadmin.googleapis.com/v1beta/';
  async function list(parent, resource) {
    const rows = [];
    let token;
    do {
      const suffix = token ? '?pageToken=' + encodeURIComponent(token) : '';
      const page = await request(admin + parent + resource + suffix);
      rows.push(...(page[resource] ?? []));
      token = page.nextPageToken;
    } while (token);
    return rows;
  }
  const accounts = await list('', 'accountSummaries');
  const properties = accounts.flatMap(account => account.propertySummaries ?? []);
  let match;
  for (const { property } of properties) {
    const streams = await list(property + '/', 'dataStreams');
    const stream = streams.find(s => s.webStreamData?.measurementId === streamId);
    if (stream) {
      match = { property, stream };
      break;
    }
  }
  if (!match) throw Error('No accessible property contains ' + streamId);
  const { property, stream } = match;
  console.log(property, streamId, stream.webStreamData.defaultUri);
  if (command === 'report') {
    const report = await request('analyticsdata.googleapis.com/v1beta/' + property + ':runReport', 'POST', {
      dateRanges: [{ startDate: '28daysAgo', endDate: 'yesterday' }],
      dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }, { name: 'totalUsers' }],
    });
    console.log('Last 28 complete days: event, count, users');
    for (const row of report.rows ?? []) console.log(row.dimensionValues[0].value, ...row.metricValues.map(v => v.value));
    return;
  }

  const groups = {
    customDimensions: Object.entries(dimensions).map(([parameterName, displayName]) =>
      ({ parameterName, displayName, scope: 'EVENT' })),
    customMetrics: Object.entries(metrics).map(([parameterName, displayName]) =>
      ({ parameterName, displayName, scope: 'EVENT',
        measurementUnit: parameterName.endsWith('_ms') ? 'MILLISECONDS' : 'STANDARD' })),
    keyEvents: ['contact_email_click', 'contact_phone_click', 'contact_sms_click']
      .map(eventName => ({ eventName, countingMethod: 'ONCE_PER_EVENT' })),
  };
  const changes = [];
  for (const [resource, items] of Object.entries(groups)) {
    const existing = await list(property + '/', resource);
    for (const item of items) {
      const id = item.eventName ?? item.parameterName;
      const found = existing.find(row => item.eventName ? row.eventName === id :
        row.parameterName === id && row.scope === item.scope);
      if (found) {
        if (Object.keys(item).some(key => item[key] !== found[key])) console.log('Preserving existing settings for', id);
        continue;
      }
      if (item.displayName && existing.some(row => row.displayName === item.displayName)) {
        throw Error('Display name already in use: ' + item.displayName);
      }
      console.log('Create', resource, id);
      changes.push(() => request(admin + property + '/' + resource, 'POST', item));
    }
  }
  const url = 'analyticsadmin.googleapis.com/v1alpha/' + stream.name + '/enhancedMeasurementSettings';
  const settings = await request(url);
  const desired = { streamEnabled: true, pageChangesEnabled: false, scrollsEnabled: true,
    outboundClicksEnabled: true, siteSearchEnabled: false, videoEngagementEnabled: true,
    fileDownloadsEnabled: true, formInteractionsEnabled: true };
  const patch = Object.fromEntries(Object.entries(desired).filter(([key, value]) => !!settings[key] !== value));
  if (Object.keys(patch).length) {
    console.log('Update enhanced measurement', patch);
    changes.push(() => request(url + '?updateMask=' + Object.keys(patch).join(','), 'PATCH', patch));
  }
  if (command === 'preview') return console.log('Preview only. Pending requests:', changes.length);
  for (const change of changes) await change();
  console.log('Completed requests:', changes.length);
}

main(...process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
