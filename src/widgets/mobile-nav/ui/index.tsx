import {
  AppstoreOutlined,
  CalendarOutlined,
  HomeOutlined,
  LogoutOutlined,
  MenuOutlined,
  PlusOutlined,
  ScheduleOutlined,
  SettingOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Drawer } from 'antd';
import classNames from 'classnames/bind';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAppDispatch } from '@/app/store/hooks';
import { Role, useUser } from '@/entities/user';
import { EPaths } from '@/shared/lib';
import { clearStoredSession, sessionExpired } from '@/shared/lib/session';

import styles from './index.module.scss';

const cn = classNames.bind(styles);

export const MobileNav = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const { user } = useUser();
  const [moreOpen, setMoreOpen] = useState(false);
  const isDoctor = user?.role === Role.Doctor;
  const clientLabel = isDoctor ? 'Пациенты' : 'Клиенты';

  const items = [
    { path: '/', label: 'Сегодня', icon: <HomeOutlined /> },
    { path: '/calendar', label: 'Календарь', icon: <CalendarOutlined /> },
    { path: '/clients', label: clientLabel, icon: <TeamOutlined /> },
  ];

  const goTo = (path: string) => {
    setMoreOpen(false);
    navigate(path);
  };

  const logout = () => {
    setMoreOpen(false);
    clearStoredSession();
    dispatch(sessionExpired());
    navigate(`/${EPaths.Login}`);
  };

  return (
    <nav className={cn('MobileNav')} aria-label="Основная навигация">
      {items.slice(0, 2).map((item) => (
        <button
          key={item.path}
          type="button"
          className={cn('MobileNav__item', { 'MobileNav__item--active': pathname === item.path })}
          onClick={() => navigate(item.path)}
        >
          <span className={cn('MobileNav__icon')}>{item.icon}</span>
          <span>{item.label}</span>
        </button>
      ))}
      <button
        type="button"
        className={cn('MobileNav__create')}
        aria-label={user?.role === Role.Doctor ? 'Новый приём' : 'Новая запись'}
        onClick={() => navigate('/records?new=1')}
      >
        <PlusOutlined />
      </button>
      {items.slice(2).map((item) => (
        <button
          key={item.path}
          type="button"
          className={cn('MobileNav__item', { 'MobileNav__item--active': pathname === item.path })}
          onClick={() => navigate(item.path)}
        >
          <span className={cn('MobileNav__icon')}>{item.icon}</span>
          <span>{item.label}</span>
        </button>
      ))}
      <button
        type="button"
        className={cn('MobileNav__item', { 'MobileNav__item--active': moreOpen })}
        onClick={() => setMoreOpen(true)}
      >
        <span className={cn('MobileNav__icon')}>
          <MenuOutlined />
        </span>
        <span>Ещё</span>
      </button>
      <Drawer
        className={cn('MobileNav__sheet')}
        placement="bottom"
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        height="auto"
        title="Меню"
      >
        <div className={cn('MobileNav__sheet-list')}>
          <button type="button" onClick={() => goTo(`/${EPaths.Records}`)}>
            <ScheduleOutlined /> Записи
          </button>
          <button type="button" onClick={() => goTo(`/${EPaths.Services}`)}>
            <AppstoreOutlined /> {isDoctor ? 'Услуги' : 'Услуги и предметы'}
          </button>
          <button type="button" onClick={() => goTo(`/${EPaths.Settings}`)}>
            <SettingOutlined /> Настройки
          </button>
          <button type="button" className={cn('MobileNav__logout')} onClick={logout}>
            <LogoutOutlined /> Выйти
          </button>
        </div>
      </Drawer>
    </nav>
  );
};
