import dayjs, { Dayjs } from 'dayjs';

import { RecordStatus, TRecord } from '@/entities/records';

export const isTimeConflict = (error: unknown) =>
  typeof error === 'object' && error !== null && 'status' in error && error.status === 409;

export const getRecordStatusLabel = (status: RecordStatus) => {
  if (status === RecordStatus.Processed) return 'Проведено';
  if (status === RecordStatus.Canceled) return 'Отменено';
  return 'Запланировано';
};

export const getRecurringModeForRoute = (mode: string | null, isEditing: boolean) =>
  !isEditing && mode === 'series';

export const getInitialRecurringMode = (search: URLSearchParams, isEditing: boolean) =>
  getRecurringModeForRoute(search.get('mode'), isEditing);

type TReplaceableForm<T> = {
  resetFields: () => void;
  setFieldsValue: (values: Partial<T>) => void;
};

export const replaceRecordEditorFormValues = <T>(form: TReplaceableForm<T>, values: Partial<T>) => {
  form.resetFields();
  form.setFieldsValue(values);
};

export const getRecordEditFormValues = (record: TRecord) => ({
  clientId: record.clientId,
  serviceId: record.serviceId,
  date: dayjs(record.startsAt),
  startTime: dayjs(record.startsAt),
  endTime: dayjs(record.endsAt),
  price: record.price,
  status: record.status,
  isPaid: record.isPaid,
  description: record.description ?? undefined,
});

export type TSeriesPreviewState = 'idle' | 'loading' | 'success' | 'error';

export const getSeriesPreviewSummary = (
  state: TSeriesPreviewState,
  count: number | undefined,
  isDoctor: boolean,
) => {
  if (state === 'loading') return 'Расчёт…';
  if (state === 'error') return 'Расчёт недоступен';
  if (state === 'success' && count) return `${count} ${isDoctor ? 'приёмов' : 'занятий'}`;
  return 'Заполните параметры';
};

export type TRecordScope = 'single' | 'following' | 'all';

export const getSeriesScopeImpact = (
  records: TRecord[],
  record: TRecord,
  { scope, today = dayjs() }: { scope: TRecordScope; today?: Dayjs },
) => {
  if (!record.seriesId || scope === 'single') return { affected: 1, skipped: 0 };
  const boundary = scope === 'following' ? dayjs(record.startsAt) : today.startOf('day');
  const candidates = records.filter(
    (item) => item.seriesId === record.seriesId && !dayjs(item.startsAt).isBefore(boundary),
  );
  return {
    affected: candidates.filter((item) => item.status === RecordStatus.Pending && !item.isPaid)
      .length,
    skipped: candidates.filter((item) => item.status !== RecordStatus.Pending || item.isPaid)
      .length,
  };
};
