import Cookies from 'js-cookie';

import { getTokenExpiration } from '@/shared/lib/session';

export const useUserTokenCheckAlive = () => {
  const token = Cookies.get('token');
  const tokenExpiration = token ? getTokenExpiration(token) : null;
  const isTokenAlive = tokenExpiration !== null && tokenExpiration * 1000 > Date.now();

  return { token, isTokenAlive };
};
