import dayjs, { Dayjs } from 'dayjs';

import { RecordStatus, TRecord, TUpdateRecord } from '@/entities/records';

export type TCalendarRecordAction =
  | { key: 'processed' | 'paid'; label: string; update: TUpdateRecord }
  | { key: 'edit'; label: string; path: string };

export type TCalendarFilters = {
  clientId?: number;
  serviceId?: number;
  status?: RecordStatus;
  payment?: 'paid' | 'unpaid';
};

export const matchesCalendarFilters = (
  record: TRecord,
  { clientId, serviceId, status, payment }: TCalendarFilters,
) =>
  (!clientId || record.clientId === clientId) &&
  (!serviceId || record.serviceId === serviceId) &&
  (!status || record.status === status) &&
  (!payment || (payment === 'paid' ? record.isPaid : !record.isPaid));

export const getRecordsForCalendarDay = (records: TRecord[], date: Dayjs) =>
  records.filter(({ startsAt }) => dayjs(startsAt).isSame(date, 'day'));

export const getCalendarMonday = (date: Dayjs) =>
  date.startOf('day').subtract((date.day() + 6) % 7, 'day');

export const getCalendarMonthStart = (date: Dayjs) => getCalendarMonday(date.startOf('month'));

export const getRecordEditPath = (recordId: number) => `/records/${recordId}/edit`;

export const getCalendarRecordActions = (
  record: Pick<TRecord, 'id' | 'isPaid' | 'status'>,
): TCalendarRecordAction[] => {
  const actions: TCalendarRecordAction[] = [];

  if (record.status === RecordStatus.Pending) {
    actions.push({
      key: 'processed',
      label: 'Отметить проведённым',
      update: { id: record.id, body: { status: RecordStatus.Processed } },
    });
  }

  if (!record.isPaid && record.status !== RecordStatus.Canceled) {
    actions.push({
      key: 'paid',
      label: 'Отметить оплату',
      update: { id: record.id, body: { isPaid: true } },
    });
  }

  actions.push({ key: 'edit', label: 'Изменить запись', path: getRecordEditPath(record.id) });
  return actions;
};
