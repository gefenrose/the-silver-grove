import {calendarFile, civilDate, civilKey, extensionFile, festivals, occurrence, occurrenceFromKey, occurrencesBetween, parseCalendar, todayInJerusalem} from './calendar.js';
import {copy} from './copy.js';
import {listEntries, storeEntry} from './journal.js';

const select = selector => document.querySelector(selector);
const selectAll = selector => [...document.querySelectorAll(selector)];
const setting = (key, value) => {
  try {
    if (value === undefined) return localStorage.getItem(`silver-grove-${key}`);
    localStorage.setItem(`silver-grove-${key}`, value);
  } catch { return null; }
};
const pages = ['wheel', 'calendar', 'journal', 'guide'];
const photoTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const modal = select('#details');
const entryForm = select('#entry-form');
const loadStatus = select('#load-status');
const themeQuery = matchMedia('(prefers-color-scheme: dark)');
let language = setting('language') === 'en' ? 'en' : 'he';
let theme = setting('theme');
let today = todayInJerusalem();
let month = civilDate(`${today.slice(0, 7)}-01`);
let yearBounds;
let chosenDay = null;
let chosenFestival = null;
let filter = 'all';
let activePage;
let data = [];
let entries = new Map();
let activeEvent;
let activePhoto;
let imageUrl;
let storageReady = false;
let installPrompt;

const translate = key => copy[language][key];
const localizedFestival = festival => festival[language === 'he' ? 2 : 1];
const dateLabel = (value, options = {dateStyle: 'long'}) => new Intl.DateTimeFormat(language, {...options, timeZone: 'UTC'}).format(typeof value === 'string' ? civilDate(value) : value);
const moveMonth = (date, offset) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1));

function eventDates(event, options = {dateStyle: 'long'}) {
  const start = civilDate(event.start);
  const last = new Date(+civilDate(event.end) - 86400000);
  const formatter = new Intl.DateTimeFormat(language, {...options, timeZone: 'UTC'});
  return +start === +last ? formatter.format(start) : formatter.formatRange(start, last);
}

const make = (tag, className, value) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
};
const button = (className, value, action) => {
  const element = make('button', className, value);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
};

function safeLink(url) {
  try {
    const target = new URL(url);
    return ['https:', 'http:'].includes(target.protocol) ? target.href : null;
  } catch { return null; }
}

function externalLink(url, label) {
  const link = make('a', 'text-link', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function renderDescription(text) {
  const description = make('p', 'description');
  description.dir = 'auto';
  for (const segment of text.split(/(https?:\/\/[^\s<>"']+)/g)) {
    const candidate = segment.replace(/[.,;:)]+$/, '');
    const url = safeLink(candidate);
    if (url) description.append(externalLink(url, candidate), segment.slice(candidate.length));
    else description.append(segment);
  }
  return description;
}

function eventName(event) {
  const titles = event.display.split(' · ');
  return language === 'he' ? titles.at(-1) : titles.slice(0, -1).join(' · ') || titles[0];
}

function eventIcon(event) {
  const icon = make('span', event.phase ? `event-icon phase phase-${event.phase}` : `event-icon sprig ${event.category ?? ''}`);
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function themed() {
  const dark = theme === 'dark' || (!theme && themeQuery.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  select('meta[name="theme-color"]').content = dark ? '#142720' : '#f4f3ed';
  select('#theme').setAttribute('aria-label', translate(dark ? 'light' : 'dark'));
  select('#theme').replaceChildren(make('span', dark ? 'theme-sun' : 'theme-moon'));
}

function localize() {
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'he' ? 'rtl' : 'ltr';
  selectAll('[data-text]').forEach(node => { node.textContent = translate(node.dataset.text); });
  selectAll('[data-label]').forEach(node => {
    const label = translate(node.dataset.label);
    if (node instanceof HTMLImageElement) node.alt = label;
    else node.setAttribute('aria-label', label);
  });
  select('.brand').setAttribute('aria-label', language === 'he' ? 'חורשת הכסף' : 'The Silver Grove');
  const switcher = select('#language');
  switcher.textContent = language === 'he' ? 'English' : 'עברית';
  switcher.lang = language === 'he' ? 'en' : 'he';
  themed();
  for (const [id, side] of [['#previous', 'previous'], ['#next', 'next']]) {
    select(id).replaceChildren(make('span', `chevron ${side}`));
  }
}

function route(focus = false) {
  const page = location.hash.slice(1);
  if (page === 'content' && activePage) return;
  const nextPage = pages.includes(page) ? page : 'wheel';
  const changed = nextPage !== activePage;
  activePage = nextPage;
  for (const name of pages) select(`#view-${name}`).hidden = name !== activePage;
  selectAll('[data-page]').forEach(link => {
    if (link.dataset.page === activePage) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  renderPage();
  if (focus && changed) {
    window.scrollTo(0, 0);
    select(`#${activePage}-title`).focus({preventScroll: true});
  }
}

function renderPage() {
  if (activePage === 'wheel') renderWheel();
  if (activePage === 'calendar') renderMonth();
  if (activePage === 'journal') renderJournal();
}

function projectedEvents() {
  const through = `${Number(today.slice(0, 4)) + 3}-01-01`;
  return occurrencesBetween(data, today, through);
}

function renderWheel() {
  const future = projectedEvents();
  if (!chosenFestival) chosenFestival = future.find(event => event.festival)?.festival ?? festivals[0][0];
  const dial = select('#dial');
  const rim = make('div', 'dial-rim');
  rim.setAttribute('aria-hidden', 'true');
  const hub = make('div', 'dial-hub');
  hub.setAttribute('aria-hidden', 'true');
  hub.append(make('span', 'hub-moon'), make('span', 'hub-star'));
  dial.replaceChildren(rim, hub);
  festivals.forEach((festival, index) => {
    const angle = index * Math.PI / 4 - Math.PI / 2;
    const spoke = make('span', 'spoke');
    spoke.style.setProperty('--angle', `${index * 45 - 22.5}deg`);
    spoke.setAttribute('aria-hidden', 'true');
    const control = button('festival', localizedFestival(festival), () => {
      chosenFestival = festival[0];
      dial.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === control)));
      renderSeason(projectedEvents());
    });
    control.dataset.festival = festival[0];
    control.setAttribute('aria-pressed', String(festival[0] === chosenFestival));
    control.style.setProperty('--left', `${50 + Math.cos(angle) * 35}%`);
    control.style.setProperty('--top', `${50 + Math.sin(angle) * 35}%`);
    if (language === 'he') {
      const subtitle = make('small', '', festival[1]);
      subtitle.lang = 'en';
      control.append(subtitle);
    }
    dial.append(spoke, control);
  });
  const next = future[0];
  const upcoming = select('#upcoming');
  if (next) {
    const heading = make('div', 'rail-title');
    heading.append(eventIcon(next), make('h3', '', eventName(next)));
    upcoming.replaceChildren(heading, make('p', 'event-date', eventDates(next)), button('text-link', translate('details'), () => openDetails(next)));
  } else upcoming.replaceChildren(make('p', 'muted', translate('noneUpcoming')));
  renderSeason(future);
  const year = Number(today.slice(0, 4));
  select('#month-links').replaceChildren(...Array.from({length: 12}, (_, index) => {
    const target = new Date(Date.UTC(year, index, 1));
    const link = make('a', 'month-link', dateLabel(target, {month: 'short'}));
    link.href = '#calendar';
    if (target.getUTCMonth() === civilDate(today).getUTCMonth()) link.setAttribute('aria-current', 'date');
    link.addEventListener('click', () => { month = target; chosenDay = null; });
    return link;
  }));
}

function renderSeason(future) {
  const festival = festivals.find(item => item[0] === chosenFestival);
  const next = future.find(event => event.festival === chosenFestival);
  const last = data.filter(event => event.festival === chosenFestival).sort((left, right) => right.start.localeCompare(left.start))[0];
  const event = next ?? (last ? occurrence(last) : null);
  const area = select('#season');
  area.replaceChildren(make('h3', '', localizedFestival(festival)));
  if (!event) {
    area.append(make('p', 'muted', translate('missingFestival')));
    return;
  }
  const date = make('p', 'event-date', `${translate(next ? 'nextOccurrence' : 'pastOccurrence')} · ${eventDates(event)}`);
  area.append(date, button('outline', translate('details'), () => openDetails(event)));
}

function calendarEventCard(event) {
  const control = button('event-row', undefined, () => openDetails(event));
  const info = make('span', 'event-row-info');
  info.append(make('strong', '', eventName(event)), make('small', '', translate(event.category)));
  control.append(eventIcon(event), info, make('span', 'row-date', eventDates(event, {day: 'numeric', month: 'short'})));
  return control;
}

function renderMonth() {
  select('#month-title').textContent = dateLabel(month, {month: 'long', year: 'numeric'});
  const year = month.getUTCFullYear();
  const firstYear = Math.min(year - 1, yearBounds[0]);
  const lastYear = Math.max(year + 1, yearBounds[1]);
  const yearSelect = select('#calendar-year');
  yearSelect.replaceChildren(...Array.from({length: lastYear - firstYear + 1}, (_, index) => {
    const option = make('option', '', firstYear + index);
    option.value = firstYear + index;
    return option;
  }));
  yearSelect.value = year;
  const filters = select('#filters');
  filters.replaceChildren(...['all', 'lunar', 'gaelic', 'seasonal'].map(key => {
    const control = button('filter', translate(key), () => {
      filter = key;
      renderMonth();
      filters.querySelector(`[data-filter="${key}"]`).focus();
    });
    control.dataset.filter = key;
    control.setAttribute('aria-pressed', String(filter === key));
    return control;
  }));
  const from = civilKey(month);
  const until = civilKey(moveMonth(month, 1));
  const filtered = occurrencesBetween(data, from, until).filter(event => filter === 'all' || event.category === filter);
  const onDay = date => filtered.filter(event => event.start <= date && event.end > date);
  const grid = select('#calendar-grid');
  grid.replaceChildren();
  const firstSunday = Date.UTC(2026, 10, 29);
  for (let day = 0; day < 7; day += 1) grid.append(make('span', 'weekday', dateLabel(new Date(firstSunday + day * 86400000), {weekday: 'short'})));
  for (let offset = 0; offset < month.getUTCDay(); offset += 1) grid.append(make('span', 'calendar-blank'));
  const days = new Date(+moveMonth(month, 1) - 86400000).getUTCDate();
  for (let day = 1; day <= days; day += 1) {
    const date = `${from.slice(0, 8)}${String(day).padStart(2, '0')}`;
    const events = onDay(date);
    const cell = button('calendar-day', undefined, () => {
      chosenDay = chosenDay === date ? null : date;
      renderMonth();
      grid.querySelector(`[data-date="${date}"]`).focus();
    });
    cell.dataset.date = date;
    cell.setAttribute('aria-label', [dateLabel(date), ...events.map(eventName)].join(' · '));
    cell.setAttribute('aria-pressed', String(chosenDay === date));
    if (date === today) cell.setAttribute('aria-current', 'date');
    cell.append(make('span', 'day-number', day));
    const markers = make('span', 'day-markers');
    markers.append(...events.map(eventIcon));
    cell.append(markers);
    grid.append(cell);
  }
  const list = chosenDay ? onDay(chosenDay) : filtered;
  select('#event-list-title').textContent = chosenDay ? dateLabel(chosenDay, {day: 'numeric', month: 'long'}) : translate('eventsThisMonth');
  select('#clear-day').hidden = !chosenDay;
  select('#event-list').replaceChildren(...(list.length ? list.map(calendarEventCard) : [make('p', 'muted', translate('noEvents'))]));
}

function renderJournal() {
  const records = [...entries.values()].sort((left, right) => right.updated - left.updated);
  const cards = records.flatMap(record => {
    const event = occurrenceFromKey(data, record.key);
    if (!event) return [];
    const card = make('article', 'journal-card');
    card.append(make('h2', '', eventName(event)), make('p', 'event-date', eventDates(event)));
    if (record.bookmarked) card.append(make('span', 'bookmark-tag', translate('bookmark')));
    if (record.note) {
      const excerpt = record.note.length > 220 ? `${record.note.slice(0, 220)}…` : record.note;
      const note = make('p', 'journal-note', excerpt);
      note.dir = 'auto';
      card.append(note);
    }
    if (record.photo) card.append(make('p', 'muted', translate('photo')));
    card.append(button('outline', translate('edit'), () => openDetails(event)));
    return [card];
  });
  select('#journal-list').replaceChildren(...(cards.length ? cards : [make('p', 'empty', translate(storageReady ? 'emptyJournal' : 'storageError'))]));
}

function renderPhoto() {
  const image = select('#photo-image');
  if (imageUrl) URL.revokeObjectURL(imageUrl);
  imageUrl = activePhoto ? URL.createObjectURL(activePhoto) : null;
  if (imageUrl) image.src = imageUrl;
  else image.removeAttribute('src');
  select('#photo-preview').hidden = !imageUrl;
}

function openDetails(event) {
  activeEvent = event;
  const information = select('#detail-content');
  const heading = make('h2', '', eventName(event));
  heading.id = 'detail-title';
  const alternate = make('p', 'detail-alt', event.display);
  alternate.dir = 'auto';
  const date = make('p', 'event-date', `${eventDates(event)} · ${translate('timeZone')}`);
  const category = make('p', 'section-label', translate(event.category));
  category.prepend(eventIcon(event));
  information.replaceChildren(category, heading, alternate, date, make('h3', '', translate('originalText')), renderDescription(event.description));
  const sourceUrl = safeLink(event.url);
  if (sourceUrl) information.append(externalLink(sourceUrl, translate('source')));
  const record = entries.get(event.key);
  select('#bookmarked').checked = record?.bookmarked ?? false;
  select('#note').value = record?.note ?? '';
  select('#photo').value = '';
  activePhoto = record?.photo ?? null;
  select('#entry-status').textContent = storageReady ? '' : translate('storageError');
  entryForm.querySelectorAll('input, textarea, button').forEach(control => { control.disabled = !storageReady; });
  renderPhoto();
  modal.showModal();
  modal.scrollTop = 0;
}

select('#language').addEventListener('click', () => {
  language = language === 'he' ? 'en' : 'he';
  setting('language', language);
  localize();
  if (data.length) renderPage();
  else loadStatus.textContent = translate('loadError');
});
select('#theme').addEventListener('click', () => {
  theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setting('theme', theme);
  themed();
});
themeQuery.addEventListener('change', themed);
for (const [id, offset] of [['#previous', -1], ['#next', 1]]) {
  select(id).addEventListener('click', () => { month = moveMonth(month, offset); chosenDay = null; renderMonth(); });
}
select('#calendar-year').addEventListener('change', event => {
  month.setUTCFullYear(Number(event.target.value));
  chosenDay = null;
  renderMonth();
});
select('#today').addEventListener('click', () => {
  today = todayInJerusalem();
  month = civilDate(`${today.slice(0, 7)}-01`);
  chosenDay = today;
  renderMonth();
});
select('#clear-day').addEventListener('click', () => { chosenDay = null; renderMonth(); select('#event-list-title').setAttribute('tabindex', '-1'); select('#event-list-title').focus(); });
select('#photo').addEventListener('change', event => {
  const file = event.target.files[0];
  if (!file) return;
  if (!photoTypes.includes(file.type) || file.size > 10 * 1024 * 1024) {
    select('#entry-status').textContent = translate('photoError');
    event.target.value = '';
    return;
  }
  select('#entry-status').textContent = '';
  activePhoto = file;
  renderPhoto();
});
select('#remove-photo').addEventListener('click', () => {
  activePhoto = null;
  select('#photo').value = '';
  select('#photo').focus();
  renderPhoto();
});
entryForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!activeEvent || !storageReady) return;
  const submit = entryForm.querySelector('button[type="submit"]');
  const entry = {key: activeEvent.key, note: select('#note').value, bookmarked: select('#bookmarked').checked, photo: activePhoto, updated: Date.now()};
  submit.disabled = true;
  try {
    await storeEntry(entry);
    if (entry.note.trim() || entry.bookmarked || entry.photo) entries.set(entry.key, entry);
    else entries.delete(entry.key);
    select('#entry-status').textContent = translate('saved');
    if (activePage === 'journal') modal.addEventListener('close', renderJournal, {once: true});
  } catch {
    select('#entry-status').textContent = translate('saveError');
  } finally {
    submit.disabled = false;
  }
});
modal.addEventListener('close', () => {
  activeEvent = null;
  activePhoto = null;
  renderPhoto();
});
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  select('#install').hidden = false;
});
select('#install').addEventListener('click', async () => {
  const prompt = installPrompt;
  select('#install').hidden = true;
  installPrompt = null;
  await prompt?.prompt();
});

async function start() {
  localize();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline cache unavailable:', error));
  const storage = listEntries().then(records => {
    entries = new Map(records.map(entry => [entry.key, entry]));
    storageReady = true;
    if (activePage === 'journal') renderJournal();
  }).catch(() => {});
  try {
    const calendars = await Promise.all([calendarFile, extensionFile].map(async file => {
      const response = await fetch(file);
      if (!response.ok) throw new Error(`Calendar HTTP ${response.status}: ${file}`);
      return parseCalendar(await response.text());
    }));
    data = calendars.flat();
    const years = data.map(entry => Number(entry.start.slice(0, 4)));
    yearBounds = [Math.min(...years), Math.max(...years)];
  } catch (error) {
    loadStatus.textContent = translate('loadError');
    console.error(error);
  }
  if (data.length) {
    await storage;
    loadStatus.hidden = true;
    window.addEventListener('hashchange', () => route(true));
    route();
    document.addEventListener('visibilitychange', () => {
      const current = todayInJerusalem();
      if (document.visibilityState === 'visible' && current !== today) {
        today = current;
        renderPage();
      }
    });
  } else if (location.hash === '#guide') {
    select('#view-guide').hidden = false;
  }
}

start();
