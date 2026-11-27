export const zone = 'Asia/Jerusalem';
export const calendarFile = './Silver-Grove-Celtic-Calendar.ics';
export const extensionFile = './Silver-Grove-Celtic-Calendar-Extension.ics';
export const festivals = [
  ['yule', 'Yule', 'יול', 'Alban Arthan'],
  ['imbolc', 'Imbolc', 'אימבולק', 'Imbolc'],
  ['ostara', 'Ostara', 'אוסטרה', 'Alban Eilir'],
  ['beltane', 'Beltane', 'בלטיין', 'Bealtaine'],
  ['litha', 'Litha', 'לית׳ה', 'Alban Hefin'],
  ['lughnasadh', 'Lughnasadh', 'לונאסה', 'Lughnasadh'],
  ['mabon', 'Mabon', 'מבון', 'Alban Elfed'],
  ['samhain', 'Samhain', 'סאוויין', 'Samhain'],
];

export const phases = [
  ['new', 'New Moon', 'מולד הירח'],
  ['first', 'First Quarter', 'רבע ראשון'],
  ['full', 'Full Moon', 'ירח מלא'],
  ['last', 'Last Quarter', 'רבע אחרון'],
];

const categoryKeys = {
  'Lunar phases': 'lunar',
  'Gaelic festivals': 'gaelic',
  'Modern seasonal observances': 'seasonal',
};
const jerusalemDate = new Intl.DateTimeFormat('en-CA', {timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'});
const unescapeText = value => value.replace(/\\([nN,;\\])/g, (_, escaped) => /[nN]/.test(escaped) ? '\n' : escaped);
const isoDate = value => value.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
export const civilDate = value => new Date(`${value}T00:00:00Z`);
export const civilKey = date => date.toISOString().slice(0, 10);

export function todayInJerusalem(now = new Date()) {
  const parts = Object.fromEntries(jerusalemDate.formatToParts(now).map(({type, value}) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function parseCalendar(raw) {
  const unfolded = raw.replace(/\r?\n[ \t]/g, '');
  if (!unfolded.includes(`X-WR-TIMEZONE:${zone}`)) throw new Error('Unexpected calendar timezone');
  const events = [...unfolded.matchAll(/^BEGIN:VEVENT\r?\n([\s\S]*?)\r?\nEND:VEVENT\r?$/gm)].map(([, body]) => {
    const fields = Object.fromEntries(body.split(/\r?\n/).map(line => {
      const colon = line.indexOf(':');
      return [line.slice(0, colon), line.slice(colon + 1)];
    }));
    const start = fields['DTSTART;VALUE=DATE'];
    const end = fields['DTEND;VALUE=DATE'];
    if (!/^\d{8}$/.test(start) || !/^\d{8}$/.test(end) || !fields.UID || !fields.SUMMARY) throw new Error('Invalid all-day event');
    if (fields.RRULE && fields.RRULE !== 'FREQ=YEARLY') throw new Error('Unsupported recurrence rule');
    const summary = unescapeText(fields.SUMMARY);
    const display = summary.replace(/^\p{Extended_Pictographic}[\uFE0E\uFE0F]?\s*/u, '');
    return {
      uid: fields.UID, summary, display,
      description: unescapeText(fields.DESCRIPTION ?? ''),
      start: isoDate(start), end: isoDate(end), url: fields.URL,
      category: categoryKeys[fields.CATEGORIES],
      festival: festivals.find(festival => display.startsWith(`${festival[3]} ·`))?.[0],
      phase: phases.find(phase => display.startsWith(`${phase[1]} ·`))?.[0],
      yearly: fields.RRULE === 'FREQ=YEARLY',
    };
  });
  if (!events.length) throw new Error('Calendar is empty');
  return events;
}

export function occurrence(event, start = event.start) {
  const duration = civilDate(event.end) - civilDate(event.start);
  return {...event, start, end: civilKey(new Date(+civilDate(start) + duration)), key: `${event.uid}/${start}`};
}

export function occurrencesBetween(events, from, until) {
  const firstYear = Number(from.slice(0, 4));
  const lastYear = Number(until.slice(0, 4));
  const instances = [];
  for (const event of events) {
    if (!event.yearly) {
      if (event.start < until && event.end > from) instances.push(occurrence(event));
      continue;
    }
    for (let year = Math.max(firstYear - 1, Number(event.start.slice(0, 4))); year <= lastYear; year += 1) {
      const start = `${String(year).padStart(4, '0')}${event.start.slice(4)}`;
      if (civilKey(civilDate(start)) !== start) continue;
      const instance = occurrence(event, start);
      if (instance.start < until && instance.end > from) instances.push(instance);
    }
  }
  return instances.sort((left, right) => left.start.localeCompare(right.start) || left.uid.localeCompare(right.uid));
}

export function occurrenceFromKey(events, key) {
  const [uid, start] = key.split('/');
  const event = events.find(item => item.uid === uid);
  if (!event || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
  if (start === event.start || (event.yearly && start > event.start && start.slice(4) === event.start.slice(4))) return occurrence(event, start);
  return null;
}
