import { PropsWithChildren, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAppDispatch } from '@/app/store/hooks';
import { Role, setUser, TUser, useUser } from '@/entities/user';
import { useUserTokenCheckAlive } from '@/entities/user/hooks/useUserToken';
import { EPaths } from '@/shared/lib';
import { clearStoredSession, getStoredJson, sessionExpired } from '@/shared/lib/session';

const isStoredUser = (value: unknown): value is TUser => {
  if (!value || typeof value !== 'object') return false;

  const user = value as Record<string, unknown>;

  return (
    typeof user.id === 'number' &&
    typeof user.name === 'string' &&
    typeof user.surname === 'string' &&
    typeof user.username === 'string' &&
    typeof user.email === 'string' &&
    (user.role === Role.Teacher || user.role === Role.Doctor)
  );
};

export const AuthGuard = ({ children }: PropsWithChildren) => {
  const navigate = useNavigate();
  const { isTokenAlive } = useUserTokenCheckAlive();
  const { user } = useUser();
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const isAuthPath = pathname === `/${EPaths.Login}` || pathname === `/${EPaths.Registration}`;

  useEffect(() => {
    const storedUser = getStoredJson<unknown>('user');
    const parsedUser = isStoredUser(storedUser) ? storedUser : null;

    if (storedUser && !parsedUser) clearStoredSession();

    if (parsedUser && !user) {
      dispatch(setUser(parsedUser));
    }

    if (user && isTokenAlive && isAuthPath) {
      navigate('/');
    }

    const isUserMissing = !parsedUser && !user;
    const isUserInvalid = isUserMissing || !isTokenAlive;
    const shouldRedirectToLogin = isUserInvalid && !isAuthPath;

    if (shouldRedirectToLogin) {
      clearStoredSession();
      dispatch(sessionExpired());
      navigate(`/${EPaths.Login}`);
    }
  }, [dispatch, isAuthPath, isTokenAlive, navigate, user]);

  return children;
};
