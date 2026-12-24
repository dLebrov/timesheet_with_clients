import { Alert, Button, Form, Input, Typography } from 'antd';
import classNames from 'classnames/bind';
import Cookies from 'js-cookie';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAppDispatch } from '@/app/store/hooks';
import { Role, userApi } from '@/entities/user';
import { EPaths } from '@/shared/lib';
import { sessionExpired } from '@/shared/lib/session';

import { TRegistrationForm } from '../lib/types';
import styles from './index.module.scss';

const BLOCK_NAME = 'Registration';
const cn = classNames.bind(styles);

export const Registration = () => {
  const [form] = Form.useForm<TRegistrationForm>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [createUser, { isLoading }] = userApi.useCreateUserMutation();
  const [submitError, setSubmitError] = useState<string>();
  const submitErrorRef = useRef<HTMLDivElement>(null);
  const selectedRole = Form.useWatch('role', form) ?? Role.Teacher;

  useEffect(() => {
    if (!submitError) return;

    const frame = window.requestAnimationFrame(() => {
      submitErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      submitErrorRef.current?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [submitError]);

  const onConfirm = async (values: TRegistrationForm) => {
    setSubmitError(undefined);
    try {
      dispatch(sessionExpired());
      const { email, name, password, role, surname, username } = values;

      const { access_token, user } = await createUser({
        email,
        name,
        password,
        role,
        surname,
        username,
      }).unwrap();

      Cookies.set('token', access_token, {
        expires: 7,
        sameSite: 'strict',
      });
      localStorage.setItem('user', JSON.stringify(user));

      navigate('/');
    } catch (error) {
      console.error({ error });
      setSubmitError(
        'Не удалось создать аккаунт. Возможно, логин или почта уже используются. Все данные сохранены.',
      );
    }
  };

  const handleLogin = () => {
    navigate(`/${EPaths.Login}`);
  };

  return (
    <div className={cn(BLOCK_NAME)}>
      <header className={cn(`${BLOCK_NAME}__brand-row`)}>
        <button
          type="button"
          className={cn(`${BLOCK_NAME}__back`)}
          aria-label="Назад ко входу"
          onClick={handleLogin}
        >
          ‹
        </button>
        <strong className={cn(`${BLOCK_NAME}__mobile-title`)}>Регистрация</strong>
        <div className={cn(`${BLOCK_NAME}__brand`)}>
          <span>М</span>
          <strong>Моё расписание</strong>
        </div>
        <button type="button" className={cn(`${BLOCK_NAME}__login-link`)} onClick={handleLogin}>
          Уже есть аккаунт? Войти
        </button>
      </header>
      <div className={cn(`${BLOCK_NAME}__content`)}>
        <div className={cn(`${BLOCK_NAME}__heading`)}>
          <Typography.Title level={1}>Создание аккаунта</Typography.Title>
          <Typography.Text type="secondary">
            <span className={cn(`${BLOCK_NAME}__desktop-copy`)}>
              Тип аккаунта выбирается один раз и определяет рабочий сценарий.
            </span>
            <span className={cn(`${BLOCK_NAME}__mobile-copy`)}>Выберите свой рабочий сценарий</span>
          </Typography.Text>
        </div>
        <Form
          className={cn(`${BLOCK_NAME}__form`)}
          form={form}
          name="register"
          layout="vertical"
          initialValues={{ role: Role.Teacher }}
          onFinish={onConfirm}
          scrollToFirstError
        >
          {submitError && (
            <div ref={submitErrorRef} tabIndex={-1}>
              <Alert showIcon type="error" role="alert" message={submitError} />
            </div>
          )}
          <Form.Item name="role" hidden>
            <Input />
          </Form.Item>
          <div className={cn(`${BLOCK_NAME}__roles`)}>
            <button
              type="button"
              className={cn(`${BLOCK_NAME}__role`, {
                [`${BLOCK_NAME}__role--selected`]: selectedRole === Role.Teacher,
              })}
              onClick={() => form.setFieldValue('role', Role.Teacher)}
            >
              <strong>Преподаватель</strong>
              <small className={cn(`${BLOCK_NAME}__desktop-copy`)}>Занятия, серии и ученики</small>
              <small className={cn(`${BLOCK_NAME}__mobile-copy`)}>Ученики и занятия</small>
            </button>
            <button
              type="button"
              className={cn(`${BLOCK_NAME}__role`, {
                [`${BLOCK_NAME}__role--selected`]: selectedRole === Role.Doctor,
              })}
              onClick={() => form.setFieldValue('role', Role.Doctor)}
            >
              <strong>Врач</strong>
              <small className={cn(`${BLOCK_NAME}__desktop-copy`)}>
                Приёмы, процедуры и пациенты
              </small>
              <small className={cn(`${BLOCK_NAME}__mobile-copy`)}>Пациенты и приёмы</small>
            </button>
          </div>
          <div className={cn(`${BLOCK_NAME}__grid`)}>
            <Form.Item
              name="name"
              label="Имя"
              rules={[
                { required: true, message: 'Пожалуйста, введите ваше имя', whitespace: true },
              ]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="surname"
              label="Фамилия"
              rules={[
                { required: true, message: 'Пожалуйста, введите вашу фамилию', whitespace: true },
              ]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="username"
              label="Логин"
              tooltip="Придумайте свой логин. Дальше с помощью него или email вы сможете входить в систему"
              rules={[
                { required: true, message: 'Пожалуйста, введите ваш логин', whitespace: true },
              ]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="email"
              label="Электронная почта"
              rules={[
                {
                  type: 'email',
                  message: 'Введите корректный E-mail',
                },
                {
                  required: true,
                  message: 'Пожалуйста, введите ваш E-mail',
                },
              ]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="password"
              label="Пароль"
              rules={[
                {
                  required: true,
                  message: 'Пожалуйста, введите ваш пароль',
                },
                {
                  min: 8,
                  message: 'Пароль должен содержать минимум 8 символов',
                },
              ]}
              hasFeedback
            >
              <Input.Password />
            </Form.Item>
            <Form.Item
              name="confirm"
              label="Подтвердите пароль"
              dependencies={['password']}
              hasFeedback
              rules={[
                {
                  required: true,
                  message: 'Пожалуйста, подтвердите ваш пароль',
                },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('Пароли не совпадают'));
                  },
                }),
              ]}
            >
              <Input.Password />
            </Form.Item>
          </div>
          <Button
            className={cn(`${BLOCK_NAME}__submit-button`)}
            type="primary"
            htmlType="submit"
            loading={isLoading}
            disabled={isLoading}
          >
            {submitError ? 'Повторить регистрацию' : 'Зарегистрироваться'}
          </Button>
          <p className={cn(`${BLOCK_NAME}__mobile-login`)}>
            Уже есть аккаунт?{' '}
            <button type="button" onClick={handleLogin}>
              Войти
            </button>
          </p>
        </Form>
      </div>
    </div>
  );
};
