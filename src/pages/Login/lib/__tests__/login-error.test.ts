import { getLoginErrorMessage } from '../login-error';

describe('login error messages', () => {
  it.each([401, 403])('uses credential message for HTTP %s', (status) => {
    expect(getLoginErrorMessage({ status })).toBe('Неверный логин или пароль');
  });

  it.each([500, 503, 'FETCH_ERROR', 'TIMEOUT_ERROR'])(
    'uses availability message for %s',
    (status) => {
      expect(getLoginErrorMessage({ status })).toBe('Не удалось войти. Попробуйте позже.');
    },
  );
});
