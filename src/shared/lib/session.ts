import { createAction } from '@reduxjs/toolkit';
import Cookies from 'js-cookie';

type TJwtPayload = {
  exp?: unknown;
};

export const sessionExpired = createAction('@session/expired');

export const clearStoredSession = () => {
  Cookies.remove('token');

  try {
    localStorage.removeItem('user');
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
};

export const getStoredJson = <T>(key: string): T | null => {
  try {
    const value = localStorage.getItem(key);

    if (!value) return null;

    return JSON.parse(value) as T;
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      // Storage can be unavailable in restricted browser contexts.
    }

    return null;
  }
};

export const getTokenExpiration = (token: string): number | null => {
  const encodedPayload = token.split('.')[1];

  if (!encodedPayload || typeof atob === 'undefined') return null;

  try {
    const normalizedPayload = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const paddedPayload = normalizedPayload.padEnd(
      normalizedPayload.length + ((4 - (normalizedPayload.length % 4)) % 4),
      '=',
    );
    const payload = JSON.parse(atob(paddedPayload)) as TJwtPayload;

    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
};
