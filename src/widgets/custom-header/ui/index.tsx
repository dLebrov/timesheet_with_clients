import { Menu, Typography } from 'antd';
import classNames from 'classnames/bind';
import { memo, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { Role, useUser } from '@/entities/user';
import { UserMenu } from '@/features/user-menu';
import { useDeviceDetect } from '@/shared/hooks/useDeviceDetect';

import { MENU_ITEMS } from '../lib/constants';
import { TCustomMenuItem } from '../lib/types';
import styles from './index.module.scss';

const cn = classNames.bind(styles);

export const CustomHeader = memo(function CustomHeader() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { pathname } = useLocation();
  const { isMobile } = useDeviceDetect();

  const items = useMemo(
    () =>
      (MENU_ITEMS as TCustomMenuItem[]).map((item) => {
        if (item.path === '/clients' && user?.role === Role.Doctor)
          return { ...item, label: 'Пациенты' };
        return item;
      }),
    [user?.role],
  );

  const handleMenu = useCallback(
    ({ key }: { key: string }) => {
      const item = items.find(({ key: itemKey }) => itemKey === key);
      if (item) navigate(item.path);
    },
    [items, navigate],
  );

  const selectedKey =
    items.find(({ path }) => (path === '/' ? pathname === path : pathname.startsWith(path)))?.key ??
    items[0]?.key;

  return (
    <header className={cn('CustomHeader')}>
      <button type="button" className={cn('CustomHeader__brand')} onClick={() => navigate('/')}>
        <span className={cn('CustomHeader__brand-icon')}>М</span>
        <Typography.Text className={cn('CustomHeader__brand-text')}>Моё расписание</Typography.Text>
      </button>
      {!isMobile && (
        <Menu
          className={cn('CustomHeader__menu')}
          mode="horizontal"
          selectedKeys={selectedKey ? [String(selectedKey)] : []}
          items={items}
          onClick={handleMenu}
          disabled={!user}
        />
      )}
      <div className={cn('CustomHeader__profile')}>
        <UserMenu />
      </div>
    </header>
  );
});
