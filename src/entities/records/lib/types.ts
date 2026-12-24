import { TClientResponse } from '@/entities/clients';
import { TService } from '@/entities/services';

export enum RecordStatus {
  Processed = 'processed',
  Canceled = 'canceled',
  Pending = 'pending',
}

export type TRecord = {
  id: number;
  ownerId: number;
  clientId: number;
  clients: TClientResponse;
  serviceId: number;
  services: TService;
  seriesId?: number | null;
  recurrenceOriginalStart?: string | null;
  status: RecordStatus;
  isPaid: boolean;
  description?: string | null;
  price?: number | null;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  updatedAt: string;
};

export type TCreateRecord = Pick<
  TRecord,
  'clientId' | 'serviceId' | 'status' | 'isPaid' | 'startsAt' | 'endsAt'
> & {
  description?: string | null;
  price?: number | null;
};

export type TUpdateRecord = {
  id: number;
  body: Partial<TCreateRecord>;
};

export type TSearchRecordsQueryParams = {
  date: string;
  startTime: string;
  endTime: string;
};

export type TSeriesSlot = {
  weekday: number;
  time: string;
  endTime?: string;
};

export type TCreateRecordSeries = {
  clientId: number;
  serviceId: number;
  startDate: string;
  until: string;
  slots: TSeriesSlot[];
  duration?: number;
  price?: number | null;
  description?: string | null;
  status?: RecordStatus;
  isPaid?: boolean;
};

export type TOccurrencePreview = {
  startsAt: string;
  endsAt: string;
};

export type TRecordSeries = TCreateRecordSeries & {
  id: number;
  ownerId: number;
  timezone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TSeriesScope = 'all' | 'following';

export type TSeriesMutationResult = TRecordSeries & {
  affectedCount: number;
  skippedCount: number;
};

export type TUpdateRecordSeries = {
  id: number;
  body: Partial<TCreateRecordSeries>;
  scope: TSeriesScope;
  effectiveFrom?: string;
};

export type TDeleteRecordSeries = Omit<TUpdateRecordSeries, 'body'>;
