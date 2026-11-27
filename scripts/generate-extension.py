import argparse
import re
from contextlib import closing
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from icalendar import Calendar, Event
from skyfield import almanac
from skyfield.api import load, load_file


ROOT = Path(__file__).resolve().parents[1]
ZONE = ZoneInfo('Asia/Jerusalem')
DAY = timedelta(days=1)
MOON_PHASES = ('New Moon', 'First Quarter', 'Full Moon', 'Last Quarter')
SEASONS = ('Alban Eilir', 'Alban Hefin', 'Alban Elfed', 'Alban Arthan')
EPHEMERIS_SOURCE = 'https://ssd.jpl.nasa.gov/planets/eph_export.html'


def template_name(event):
    summary = str(event['SUMMARY']).split(' · ', 1)[0]
    return re.sub(r'^[^A-Za-z]+', '', summary)


def publish_event(template, start, end, stamp, description=None, source=None):
    event = Event()
    name = re.sub(r'[^a-z]+', '-', template_name(template).lower())
    event.add('uid', f'extension-{name}-{start:%Y%m%d}@silver-grove.local')
    event.add('dtstamp', stamp)
    event.add('dtstart', start)
    event.add('dtend', end)
    event.add('summary', str(template['SUMMARY']))
    event.add('description', description if description is not None else str(template['DESCRIPTION']))
    event.add('categories', template['CATEGORIES'].cats)
    event.add('url', source if source is not None else str(template['URL']))
    event.add('transp', 'TRANSPARENT')
    event.add('status', 'CONFIRMED')
    return event


def astronomical_events(timescale, ephemeris, first, until, original_first, original_last, templates, stamp):
    bounds = [timescale.from_datetime(datetime.combine(bound, datetime.min.time(), ZONE)) for bound in (first, until)]
    for names, calculate in ((MOON_PHASES, almanac.moon_phases), (SEASONS, almanac.seasons)):
        instants, labels = almanac.find_discrete(*bounds, calculate(ephemeris))
        for instant, label in zip(instants, labels):
            local = (instant.utc_datetime() + timedelta(seconds=30)).astimezone(ZONE)
            start = local.date()
            if not first <= start < until or original_first <= start <= original_last:
                continue
            template = templates[names[label]]
            description, count = re.subn(r'\b\d{2}:\d{2}(?= \(Asia/Jerusalem\))', local.strftime('%H:%M'), str(template['DESCRIPTION']))
            if count != 1:
                raise ValueError(f'Expected one Jerusalem time in {template_name(template)}')
            description += f'\nEphemeris / נתוני חישוב: {EPHEMERIS_SOURCE}'
            if names == MOON_PHASES:
                source = f'https://www.timeanddate.com/moon/phases/israel/jerusalem?year={start.year}'
            else:
                source = f'https://www.timeanddate.com/calendar/seasons.html?n=110&year={start.year}'
            yield publish_event(template, start, start + DAY, stamp, description, source)


def historical_festivals(events, first, stamp):
    for template in events:
        if 'RRULE' not in template:
            continue
        if template['RRULE'].to_ical() != b'FREQ=YEARLY':
            raise ValueError('Expected the original Gaelic festivals to recur annually')
        original_start = template['DTSTART'].dt
        duration = template['DTEND'].dt - original_start
        for year in range(first.year, original_start.year):
            start = original_start.replace(year=year)
            yield publish_event(template, start, start + duration, stamp)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('ephemeris', type=Path, help='Path to the JPL de440s.bsp file')
    args = parser.parse_args()
    original = Calendar.from_ical((ROOT / 'Silver-Grove-Celtic-Calendar.ics').read_bytes()).walk('VEVENT')
    original_first = min(event['DTSTART'].dt for event in original)
    original_last = max(event['DTEND'].dt for event in original) - DAY
    first = date(original_first.year - 3, 1, 1)
    until = date(original_last.year + 4, 1, 1)
    stamp = datetime.now(timezone.utc).replace(microsecond=0)
    templates = {template_name(event): event for event in original}
    with closing(load_file(str(args.ephemeris))) as ephemeris:
        events = list(astronomical_events(load.timescale(), ephemeris, first, until, original_first, original_last, templates, stamp))
    events.extend(historical_festivals(original, first, stamp))
    calendar = Calendar()
    calendar.add('version', '2.0')
    calendar.add('prodid', '-//Silver Grove//Celtic Seasonal Calendar Extension//EN')
    calendar.add('calscale', 'GREGORIAN')
    calendar.add('method', 'PUBLISH')
    calendar.add('x-wr-calname', 'חורשת הכסף · Silver Grove Calendar Extension')
    calendar.add('x-wr-timezone', ZONE.key)
    for event in sorted(events, key=lambda item: (item['DTSTART'].dt, str(item['UID']))):
        calendar.add_component(event)
    output = ROOT / 'Silver-Grove-Celtic-Calendar-Extension.ics'
    output.write_bytes(calendar.to_ical())
    print(f'{len(events)} additional events saved to {output.name}')


if __name__ == '__main__':
    main()
