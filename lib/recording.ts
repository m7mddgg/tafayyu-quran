const site = 'https://yaldosry.com';
export function normalize(name:string) {
  return name.replace(/[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]/g,'')
    .replace(/[أآإٱ]/g,'ا').trim().replace(/^سورة\s+/,'').replace(/\s+/g,' ');
}

export function findNumber(names:string[], name:string) {
  const target = normalize(name);
  return names.findIndex(n => normalize(n) === target) + 1;
}

export function validPage(raw:string) {
  try {
    const url = new URL(raw,site);
    return url.origin === site && !url.username && !url.password && /^\/quran\/\d+\/?$/.test(url.pathname)
      ? site + url.pathname : null;
  } catch { return null; }
}

export function mediaUrl(raw: unknown) {
  if (typeof raw !== 'string') return null;
  try {
    const url = new URL(raw.replace(/&#0*39;|&apos;/gi, '%27').replace(/&amp;/g, '&'));
    return url.origin === 'https://media.altilawat.com' && !url.username && !url.password
      && /^\/[^/]+\.mp3$/i.test(url.pathname) ? url.href : null;
  } catch { return null; }
}
