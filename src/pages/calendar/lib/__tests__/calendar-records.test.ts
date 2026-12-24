import dayjs from 'dayjs';

import { RecordStatus, TRecord } from '@/entities/records';

import {
  getCalendarMonday,
  getCalendarMonthStart,
  getCalendarRecordActions,
  getRecordsForCalendarDay,
  matchesCalendarFilters,
} from '../calendar-records';

const record = (id: number, startsAt: string, isPaid = false): TRecord =>
  ({ id, startsAt, status: RecordStatus.Pending, isPaid }) as TRecord;

describe('calendar record card actions', () => {
  it('keeps actions scoped to each of two records on the same day', () => {
    const records = [
      record(41, '2026-12-21T09:00:00.000Z'),
      record(87, '2026-12-21T15:00:00.000Z'),
      record(99, '2026-12-22T09:00:00.000Z'),
    ];
    const selected = getRecordsForCalendarDay(records, dayjs('2026-12-21T12:00:00.000Z'));

    expect(selected.map(({ id }) => id)).toEqual([41, 87]);
    expect(getCalendarRecordActions(selected[0])).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: 'processed',
          update: { id: 41, body: { status: 'processed' } },
        }),
        expect.objectContaining({ key: 'paid', update: { id: 41, body: { isPaid: true } } }),
        expect.objectContaining({ key: 'edit', path: '/records/41/edit' }),
      ]),
    );
    expect(getCalendarRecordActions(selected[1])).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: 'processed',
          update: { id: 87, body: { status: 'processed' } },
        }),
        expect.objectContaining({ key: 'paid', update: { id: 87, body: { isPaid: true } } }),
        expect.objectContaining({ key: 'edit', path: '/records/87/edit' }),
      ]),
    );
  });

  it('does not offer a processed action after an appointment is completed', () => {
    const completed = {
      ...record(41, '2026-12-21T09:00:00.000Z', true),
      status: RecordStatus.Processed,
    };

    expect(getCalendarRecordActions(completed).map(({ key }) => key)).toEqual(['edit']);
  });
});

describe('calendar Monday boundaries', () => {
  it('starts December 2026 grid on Monday 30 November regardless of locale week start', () => {
    expect(getCalendarMonthStart(dayjs('2026-12-21')).format('YYYY-MM-DD')).toBe('2026-11-30');
  });

  it('starts the selected doctor week on Monday 21 December', () => {
    expect(getCalendarMonday(dayjs('2026-12-24')).format('YYYY-MM-DD')).toBe('2026-12-21');
  });
});

describe('calendar mobile filters', () => {
  it('applies client, service, status and payment together', () => {
    const item = {
      clientId: 2,
      serviceId: 4,
      status: RecordStatus.Pending,
      isPaid: false,
    } as TRecord;

    expect(
      matchesCalendarFilters(item, {
        clientId: 2,
        serviceId: 4,
        status: RecordStatus.Pending,
        payment: 'unpaid',
      }),
    ).toBe(true);
    expect(matchesCalendarFilters(item, { payment: 'paid' })).toBe(false);
  });
});
