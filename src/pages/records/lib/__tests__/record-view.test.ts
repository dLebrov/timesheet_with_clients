import dayjs from 'dayjs';

import { RecordStatus, TRecord } from '@/entities/records';

import {
  getInitialRecurringMode,
  getRecordEditFormValues,
  getRecordStatusLabel,
  getRecurringModeForRoute,
  getSeriesPreviewSummary,
  getSeriesScopeImpact,
  isTimeConflict,
  replaceRecordEditorFormValues,
} from '../record-view';

describe('record presentation helpers', () => {
  it('recognizes RTK Query HTTP 409 conflicts only', () => {
    expect(isTimeConflict({ status: 409, data: { message: 'busy' } })).toBe(true);
    expect(isTimeConflict({ status: 500 })).toBe(false);
    expect(isTimeConflict(new Error('network'))).toBe(false);
  });

  it.each([
    [RecordStatus.Pending, 'Запланировано'],
    [RecordStatus.Processed, 'Проведено'],
    [RecordStatus.Canceled, 'Отменено'],
  ])('maps %s status to %s', (status, label) => {
    expect(getRecordStatusLabel(status)).toBe(label);
  });

  it('initializes series only from the explicit supported mode signal', () => {
    expect(getInitialRecurringMode(new URLSearchParams('mode=series'), false)).toBe(true);
    expect(getInitialRecurringMode(new URLSearchParams('mode=single'), false)).toBe(false);
    expect(getInitialRecurringMode(new URLSearchParams('mode=series'), true)).toBe(false);
  });

  it('recomputes mode when a mounted editor moves between edit and new routes', () => {
    expect(getRecurringModeForRoute('series', true)).toBe(false);
    expect(getRecurringModeForRoute('series', false)).toBe(true);
    expect(getRecurringModeForRoute(null, true)).toBe(false);
    expect(getRecurringModeForRoute(null, false)).toBe(false);
  });

  it('replaces the mounted form store across edit and new route identities', () => {
    let store: Record<string, unknown> = {
      clientId: 701,
      serviceId: 501,
      price: 1777,
      description: 'Старое описание',
    };
    const form = {
      resetFields: () => {
        store = {};
      },
      setFieldsValue: (values: Record<string, unknown>) => {
        store = { ...store, ...values };
      },
    };

    replaceRecordEditorFormValues(form, { status: RecordStatus.Pending, isPaid: false });
    expect(store).toEqual({ status: RecordStatus.Pending, isPaid: false });

    const editValues = getRecordEditFormValues({
      id: 801,
      clientId: 702,
      serviceId: 502,
      startsAt: '2026-12-22T10:00:00Z',
      endsAt: '2026-12-22T11:00:00Z',
      price: 2100,
      status: RecordStatus.Processed,
      isPaid: true,
      description: 'Свежее описание',
    } as TRecord);
    replaceRecordEditorFormValues(form, editValues);

    expect(store).toEqual(expect.objectContaining(editValues));
    expect(store.clientId).toBe(702);
    expect(store.description).toBe('Свежее описание');
  });

  it('does not show a false dash count when preview fails', () => {
    expect(getSeriesPreviewSummary('error', undefined, false)).toBe('Расчёт недоступен');
    expect(getSeriesPreviewSummary('idle', undefined, true)).toBe('Заполните параметры');
    expect(getSeriesPreviewSummary('success', 9, true)).toBe('9 приёмов');
  });

  it('protects processed and paid occurrences in bulk series scope', () => {
    const records = [
      {
        id: 1,
        seriesId: 7,
        startsAt: '2026-12-22T10:00:00Z',
        status: RecordStatus.Pending,
        isPaid: false,
      },
      {
        id: 2,
        seriesId: 7,
        startsAt: '2026-12-24T10:00:00Z',
        status: RecordStatus.Pending,
        isPaid: true,
      },
      {
        id: 3,
        seriesId: 7,
        startsAt: '2026-12-26T10:00:00Z',
        status: RecordStatus.Processed,
        isPaid: false,
      },
    ] as TRecord[];

    expect(
      getSeriesScopeImpact(records, records[0], {
        scope: 'all',
        today: dayjs('2026-12-21'),
      }),
    ).toEqual({
      affected: 1,
      skipped: 2,
    });
  });
});
