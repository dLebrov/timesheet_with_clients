import { createApi } from '@reduxjs/toolkit/query/react';

import { baseQuery } from '@/shared/api/baseQuery';
import { ENDPOINT_URL } from '@/shared/lib';

import {
  TCreateRecord,
  TCreateRecordSeries,
  TDeleteRecordSeries,
  TOccurrencePreview,
  TRecord,
  TRecordSeries,
  TSearchRecordsQueryParams,
  TSeriesMutationResult,
  TUpdateRecord,
  TUpdateRecordSeries,
} from '../lib/types';

export const recordsApi = createApi({
  baseQuery,
  reducerPath: '@records',
  tagTypes: ['records'],
  endpoints: (build) => ({
    getRecords: build.query<TRecord[], void>({
      query: () => ({ url: `${ENDPOINT_URL}/records`, method: 'GET' }),
      providesTags: ['records'],
    }),
    createRecord: build.mutation<TRecord, TCreateRecord>({
      query: (body) => ({ url: `${ENDPOINT_URL}/records`, method: 'POST', body }),
      invalidatesTags: ['records'],
    }),
    updateRecord: build.mutation<TRecord, TUpdateRecord>({
      query: ({ id, body }) => ({ url: `${ENDPOINT_URL}/records/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['records'],
    }),
    deleteRecord: build.mutation<TRecord, number>({
      query: (id) => ({ url: `${ENDPOINT_URL}/records/${id}`, method: 'DELETE' }),
      invalidatesTags: ['records'],
    }),
    searchRecordsByDateAndTime: build.query<TRecord, TSearchRecordsQueryParams>({
      query: ({ date, startTime, endTime }) => ({
        url: `${ENDPOINT_URL}/records/search`,
        method: 'GET',
        params: { date, startTime, endTime },
      }),
    }),
    previewRecordSeries: build.mutation<TOccurrencePreview[], TCreateRecordSeries>({
      query: (body) => ({ url: `${ENDPOINT_URL}/record-series/preview`, method: 'POST', body }),
    }),
    createRecordSeries: build.mutation<TRecordSeries, TCreateRecordSeries>({
      query: (body) => ({ url: `${ENDPOINT_URL}/record-series`, method: 'POST', body }),
      invalidatesTags: ['records'],
    }),
    getRecordSeries: build.query<TRecordSeries, number>({
      query: (id) => ({ url: `${ENDPOINT_URL}/record-series/${id}`, method: 'GET' }),
      providesTags: ['records'],
    }),
    updateRecordSeries: build.mutation<TSeriesMutationResult, TUpdateRecordSeries>({
      query: ({ id, body, scope, effectiveFrom }) => ({
        url: `${ENDPOINT_URL}/record-series/${id}`,
        method: 'PATCH',
        params: { scope, ...(effectiveFrom ? { effectiveFrom } : {}) },
        body,
      }),
      invalidatesTags: ['records'],
    }),
    deleteRecordSeries: build.mutation<TSeriesMutationResult, TDeleteRecordSeries>({
      query: ({ id, scope, effectiveFrom }) => ({
        url: `${ENDPOINT_URL}/record-series/${id}`,
        method: 'DELETE',
        params: { scope, ...(effectiveFrom ? { effectiveFrom } : {}) },
      }),
      invalidatesTags: ['records'],
    }),
  }),
});
