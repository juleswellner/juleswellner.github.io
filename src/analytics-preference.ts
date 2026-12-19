const production = ['juleswellner.com', 'www.juleswellner.com'].includes(location.hostname);
const cookie = 'jw_analytics_off';

function hasPreference(): boolean {
  return document.cookie.split(';').some(value => value.trim() === cookie + '=1');
}

export function optedOut(): boolean {
  try {
    return hasPreference();
  } catch {
    return true;
  }
}

export function setOptOut(disable: boolean): boolean {
  const domain = production ? '; Domain=juleswellner.com' : '';
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  const age = disable ? 365 * 86400 : 0;
  try {
    document.cookie = `${cookie}=1; Path=/; Max-Age=${age}; SameSite=Lax${domain}${secure}`;
    return hasPreference() === disable;
  } catch {
    return false;
  }
}

export const collectAnalytics = production && !optedOut();
