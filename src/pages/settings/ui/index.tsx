import {
  CameraOutlined,
  KeyOutlined,
  LeftOutlined,
  LogoutOutlined,
  MoonOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { Alert, Avatar, Button, Form, Input, message, Modal } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAppDispatch } from '@/app/store/hooks';
import { ThemeType, useCustomTheme } from '@/entities/theme';
import { setUser, userApi, useUser } from '@/entities/user';
import { useDeviceDetect } from '@/shared/hooks/useDeviceDetect';
import { EPaths } from '@/shared/lib';
import { clearStoredSession, sessionExpired } from '@/shared/lib/session';

import styles from './index.module.scss';

type TProfileForm = { name: string; surname: string; avatarUrl?: string | null };
type TPasswordForm = { currentPassword: string; newPassword: string; confirm: string };

export const Settings = () => {
  const [profileForm] = Form.useForm<TProfileForm>();
  const [passwordForm] = Form.useForm<TPasswordForm>();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [profileError, setProfileError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const photoInput = useRef<HTMLInputElement>(null);
  const { isMobile } = useDeviceDetect();
  const { user } = useUser();
  const { theme, changeTheme } = useCustomTheme();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [updateProfile, { isLoading: isProfileLoading }] = userApi.useUpdateProfileMutation();
  const [updatePassword, { isLoading: isPasswordLoading }] = userApi.useUpdatePasswordMutation();
  const [uploadAvatar, { isLoading: isAvatarLoading }] = userApi.useUploadAvatarMutation();
  const avatarUrl = Form.useWatch('avatarUrl', profileForm);

  const selectedTheme = theme ?? ThemeType.DARK;

  const name = user?.name;
  const surname = user?.surname;
  const savedAvatarUrl = user?.avatarUrl;

  useEffect(() => {
    profileForm.setFieldsValue({ name, surname });
  }, [name, profileForm, surname]);

  useEffect(() => {
    profileForm.setFieldsValue({ avatarUrl: savedAvatarUrl });
  }, [profileForm, savedAvatarUrl]);

  const saveUser = (nextUser: NonNullable<typeof user>) => {
    dispatch(setUser(nextUser));
    localStorage.setItem('user', JSON.stringify(nextUser));
  };

  const handleProfile = async (values: TProfileForm) => {
    setProfileError(undefined);
    try {
      const nextUser = await updateProfile(values).unwrap();
      saveUser(nextUser);
      message.success('Профиль сохранён');
    } catch {
      setProfileError('Не удалось сохранить профиль. Изменения остались в форме.');
    }
  };

  const handleTheme = async (value: ThemeType) => {
    if (value === selectedTheme) return;
    changeTheme(value);
    try {
      saveUser(await updateProfile({ theme: value }).unwrap());
    } catch {
      message.warning('Тема сохранена на этом устройстве');
    }
  };

  const handlePhoto = async (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      message.error('Выберите JPG или PNG размером до 5 МБ');
      return;
    }

    try {
      const updatedUser = await uploadAvatar(file).unwrap();
      saveUser(updatedUser);
    } catch {
      message.error('Не удалось загрузить фото');
    }
  };

  const handlePassword = async ({ currentPassword, newPassword }: TPasswordForm) => {
    setPasswordError(undefined);
    try {
      await updatePassword({ currentPassword, newPassword }).unwrap();
      passwordForm.resetFields();
      setPasswordOpen(false);
      message.success('Пароль изменён');
    } catch {
      setPasswordError('Не удалось изменить пароль. Проверьте текущий пароль и повторите.');
    }
  };

  const logout = () => {
    clearStoredSession();
    dispatch(sessionExpired());
    navigate(`/${EPaths.Login}`);
  };

  const closePassword = () => {
    passwordForm.resetFields();
    setPasswordError(undefined);
    setPasswordOpen(false);
  };

  const PasswordContainer = isMobile ? 'section' : Modal;
  const passwordContainerProps = isMobile
    ? { 'className': styles.mobilePassword, 'aria-label': 'Поменять пароль' }
    : { open: true, width: 480, title: 'Поменять пароль', footer: null, onCancel: closePassword };

  return (
    <div className={styles.page}>
      <header className={styles.mobileHeader}>
        <Button
          type="text"
          aria-label="Назад"
          icon={<LeftOutlined />}
          onClick={() => navigate('/')}
        />
        <strong>Настройки</strong>
      </header>
      <h1 className={styles.desktopTitle}>Настройки</h1>
      <Form<TProfileForm>
        className={styles.panel}
        form={profileForm}
        layout="vertical"
        onFinish={handleProfile}
      >
        {profileError && <Alert showIcon type="error" message={profileError} />}
        <div className={styles.actionRow}>
          <Avatar size={60} src={avatarUrl}>
            {user?.name[0]}
            {user?.surname[0]}
          </Avatar>
          <div className={styles.grow}>
            <strong>Фото профиля</strong>
            <small>JPG или PNG{!isMobile && ', до 5 МБ'}</small>
          </div>
          <input
            ref={photoInput}
            hidden
            type="file"
            accept="image/jpeg,image/png"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              void handlePhoto(file);
            }}
          />
          <Button
            loading={isAvatarLoading}
            aria-label="Сменить фото"
            icon={<CameraOutlined />}
            onClick={() => photoInput.current?.click()}
          >
            <span className={styles.desktopLabel}>Сменить фото</span>
          </Button>
          <Form.Item hidden name="avatarUrl">
            <Input />
          </Form.Item>
        </div>
        <section>
          <h2>Личные данные</h2>
          <div className={styles.fields}>
            <Form.Item name="name" label="Имя" rules={[{ required: true, whitespace: true }]}>
              <Input />
            </Form.Item>
            <Form.Item
              name="surname"
              label="Фамилия"
              rules={[{ required: true, whitespace: true }]}
            >
              <Input />
            </Form.Item>
          </div>
        </section>
        <section>
          <h2>Тема оформления</h2>
          <div className={styles.themeRow}>
            <Button
              aria-pressed={selectedTheme === ThemeType.LIGHT}
              icon={<SunOutlined />}
              disabled={isProfileLoading}
              onClick={() => void handleTheme(ThemeType.LIGHT)}
            >
              Светлая
            </Button>
            <Button
              aria-pressed={selectedTheme === ThemeType.DARK}
              icon={<MoonOutlined />}
              disabled={isProfileLoading}
              onClick={() => void handleTheme(ThemeType.DARK)}
            >
              Тёмная
            </Button>
          </div>
        </section>
        <section className={styles.actionRow}>
          <div className={styles.grow}>
            <h2>Пароль</h2>
            <small>Измените пароль для входа в аккаунт</small>
          </div>
          <Button
            aria-label="Поменять пароль"
            icon={<KeyOutlined />}
            onClick={() => setPasswordOpen(true)}
          >
            <span className={styles.desktopLabel}>Поменять пароль</span>
          </Button>
        </section>
        <div className={styles.footer}>
          <Button danger icon={<LogoutOutlined />} onClick={logout}>
            Выйти
          </Button>
          <Button
            className={styles.profileSave}
            type="primary"
            htmlType="submit"
            loading={isProfileLoading}
          >
            Сохранить изменения
          </Button>
        </div>
      </Form>
      {passwordOpen && (
        <PasswordContainer {...passwordContainerProps}>
          {isMobile && (
            <header className={styles.mobileHeader}>
              <Button
                type="text"
                aria-label="Назад"
                icon={<LeftOutlined />}
                onClick={closePassword}
              />
              <strong>Поменять пароль</strong>
            </header>
          )}
          <p className={styles.passwordHint}>
            После изменения используйте новый пароль при следующем входе.
          </p>
          <Form<TPasswordForm>
            className={styles.passwordPanel}
            form={passwordForm}
            layout="vertical"
            onFinish={handlePassword}
          >
            {passwordError && <Alert showIcon type="error" message={passwordError} />}
            <Form.Item name="currentPassword" label="Текущий пароль" rules={[{ required: true }]}>
              <Input.Password autoComplete="current-password" />
            </Form.Item>
            <Form.Item
              name="newPassword"
              label="Новый пароль"
              extra="Не менее 8 символов"
              rules={[{ required: true }, { min: 8 }]}
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
            <Form.Item
              name="confirm"
              label="Повторите новый пароль"
              dependencies={['newPassword']}
              rules={[
                { required: true },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    return !value || value === getFieldValue('newPassword')
                      ? Promise.resolve()
                      : Promise.reject(new Error('Пароли не совпадают'));
                  },
                }),
              ]}
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
            <div className={styles.passwordActions}>
              {!isMobile && <Button onClick={closePassword}>Отмена</Button>}
              <Button type="primary" htmlType="submit" loading={isPasswordLoading}>
                Изменить пароль
              </Button>
            </div>
          </Form>
        </PasswordContainer>
      )}
    </div>
  );
};
