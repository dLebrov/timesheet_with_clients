import { createApi } from '@reduxjs/toolkit/query/react';

import { baseQuery } from '@/shared/api/baseQuery';
import { ENDPOINT_URL } from '@/shared/lib';

import {
  TAuthResponse,
  TCreateUserParams,
  TUpdatePasswordParams,
  TUpdateProfileParams,
  TUser,
} from '../lib/types';
import { setUser } from '../model/userSlice';

export const userApi = createApi({
  baseQuery,
  reducerPath: '@user',
  tagTypes: ['user'],
  endpoints: (build) => ({
    createUser: build.mutation<TAuthResponse, TCreateUserParams>({
      query: (body) => ({
        url: `${ENDPOINT_URL}/users`,
        method: 'POST',
        body,
      }),
      onQueryStarted: async (args, { dispatch, queryFulfilled }) => {
        try {
          const { data } = await queryFulfilled;

          dispatch(setUser(data.user));
        } catch (error) {
          console.error('Ошибка создания пользователя', error);
        }
      },
    }),
    getCurrentUser: build.query<TUser, void>({
      query: () => ({ url: `${ENDPOINT_URL}/users/me`, method: 'GET' }),
      providesTags: ['user'],
    }),
    updateProfile: build.mutation<TUser, Partial<TUpdateProfileParams>>({
      query: (body) => ({ url: `${ENDPOINT_URL}/users/me`, method: 'PATCH', body }),
      invalidatesTags: ['user'],
    }),
    uploadAvatar: build.mutation<TUser, File>({
      query: (file) => {
        const body = new FormData();
        body.append('file', file);

        return { url: `${ENDPOINT_URL}/users/me/avatar`, method: 'POST', body };
      },
      invalidatesTags: ['user'],
    }),
    updatePassword: build.mutation<{ success: true }, TUpdatePasswordParams>({
      query: (body) => ({ url: `${ENDPOINT_URL}/users/me/password`, method: 'PATCH', body }),
    }),
  }),
});
