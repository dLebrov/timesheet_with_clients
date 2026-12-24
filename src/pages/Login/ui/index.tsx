import { Button, Checkbox, Form, Input, Typography } from 'antd';
import classNames from 'classnames/bind';
import Cookies from 'js-cookie';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAppDispatch } from '@/app/store/hooks';
import { authApi } from '@/entities/user';
import { EPaths } from '@/shared/lib';
import { sessionExpired } from '@/shared/lib/session';

import { getLoginErrorMessage } from '../lib/login-error';
import { TLoginForm } from '../lib/types';
import styles from './index.module.scss';

const BLOCK_NAME = 'Login';
const cn = classNames.bind(styles);

export const Login = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [fetchAuth, { isLoading }] = authApi.useLazyAuthUserQuery();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRegister = () => {
    navigate(`/${EPaths.Registration}`);
  };

  const handleSubmitForm = async (values: TLoginForm) => {
    try {
      dispatch(sessionExpired());
      const { login, password, canRemember } = values;

      const { access_token, user } = await fetchAuth({ login, password }).unwrap();

      setErrorMessage(null);

      Cookies.set('token', access_token, {
        ...(canRemember ? { expires: 7 } : {}),
        sameSite: 'strict',
      });
      localStorage.setItem('user', JSON.stringify(user));

      navigate('/');
    } catch (error) {
      console.error({ error });
      setErrorMessage(getLoginErrorMessage(error));
    }
  };

  return (
    <div className={cn(BLOCK_NAME)}>
      <div className={cn(`${BLOCK_NAME}__brand`)}>
        <span>М</span>
        <strong>Моё расписание</strong>
      </div>
      <div className={cn(`${BLOCK_NAME}__panel`)}>
        <header>
          <Typography.Title level={1}>С возвращением</Typography.Title>
          <Typography.Text type="secondary" className={cn(`${BLOCK_NAME}__desktop-copy`)}>
            Войдите, чтобы открыть своё расписание
          </Typography.Text>
          <Typography.Text type="secondary" className={cn(`${BLOCK_NAME}__mobile-copy`)}>
            Войдите в свой аккаунт
          </Typography.Text>
        </header>
        {errorMessage && <Typography.Text type="danger">{errorMessage}</Typography.Text>}
        <Form
          className={cn(`${BLOCK_NAME}__form`)}
          name="loginForm"
          initialValues={{ canRemember: true }}
          layout="vertical"
          onFinish={handleSubmitForm}
        >
          <Form.Item
            name="login"
            label="Логин или электронная почта"
            rules={[{ required: true, message: 'Пожалуйста, введите имя или почту пользователя' }]}
          >
            <Input placeholder="name@example.ru" autoComplete="username" />
          </Form.Item>
          <Form.Item
            name="password"
            label="Пароль"
            rules={[{ required: true, message: 'Пожалуйста, введите пароль' }]}
          >
            <Input.Password placeholder="Введите пароль" autoComplete="current-password" />
          </Form.Item>
          <div className={cn(`${BLOCK_NAME}__inline`)}>
            <Form.Item name="canRemember" valuePropName="checked" noStyle>
              <Checkbox>
                <span className={cn(`${BLOCK_NAME}__desktop-copy`)}>Запомнить меня</span>
                <span className={cn(`${BLOCK_NAME}__mobile-copy`)}>Запомнить</span>
              </Checkbox>
            </Form.Item>
          </div>
          <Button loading={isLoading} disabled={isLoading} block type="primary" htmlType="submit">
            Войти
          </Button>
        </Form>
        <p className={cn(`${BLOCK_NAME}__register`)}>
          Нет аккаунта?{' '}
          <button type="button" className={cn(`${BLOCK_NAME}__link`)} onClick={handleRegister}>
            <span className={cn(`${BLOCK_NAME}__desktop-copy`)}>Зарегистрироваться</span>
            <span className={cn(`${BLOCK_NAME}__mobile-copy`)}>Регистрация</span>
          </button>
        </p>
      </div>
    </div>
  );
};
