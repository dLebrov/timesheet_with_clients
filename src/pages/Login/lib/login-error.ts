export const getLoginErrorMessage = (error: unknown) => {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status?: unknown }).status;
    if (status === 401 || status === 403) return 'Неверный логин или пароль';
  }

  return 'Не удалось войти. Попробуйте позже.';
};
