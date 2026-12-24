import { combineReducers, UnknownAction } from '@reduxjs/toolkit';

import { clientsApi } from '@/entities/clients';
import { recordsApi } from '@/entities/records';
import { serviceApi } from '@/entities/services';
import { subjectApi } from '@/entities/subjects';
import themeReducer from '@/entities/theme/model/themeSlice';
import { authApi, userApi, userSlice } from '@/entities/user';
import { sessionExpired } from '@/shared/lib/session';

const appReducer = combineReducers({
  theme: themeReducer.reducer,
  [authApi.reducerPath]: authApi.reducer,
  [userSlice.reducerPath]: userSlice.reducer,
  [userApi.reducerPath]: userApi.reducer,
  [clientsApi.reducerPath]: clientsApi.reducer,
  [recordsApi.reducerPath]: recordsApi.reducer,
  [subjectApi.reducerPath]: subjectApi.reducer,
  [serviceApi.reducerPath]: serviceApi.reducer,
});

export const mainReducer = (
  state: ReturnType<typeof appReducer> | undefined,
  action: UnknownAction,
) => appReducer(sessionExpired.match(action) ? undefined : state, action);
