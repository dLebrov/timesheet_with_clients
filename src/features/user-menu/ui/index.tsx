import {
  DownOutlined,
  LoginOutlined,
  LogoutOutlined,
  SettingOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Avatar, Button, Dropdown, MenuProps, Typography } from 'antd';
import classNames from 'classnames/bind';
import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAppDispatch } from '@/app/store/hooks';
import { ThemeType, useCustomTheme } from '@/entities/theme';
import { userRoleName, useUser } from '@/entities/user';
import { EPaths } from '@/shared/lib';
import { clearStoredSession, sessionExpired } from '@/shared/lib/session';

import styles from './index.module.scss';

const BLOCK_NAME = 'UserMenu';
const cn = classNames.bind(styles);

export const UserMenu = () => {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const { user } = useUser();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { theme } = useCustomTheme();

  const handleClickLogout = useCallback(() => {
    clearStoredSession();
    dispatch(sessionExpired());
    navigate(`/${EPaths.Login}`);
  }, [dispatch, navigate]);

  const handleOpenChange = useCallback((open: boolean) => {
    setDropdownOpen(open);
  }, []);

  const items: MenuProps['items'] = useMemo(() => {
    return [
      {
        label: 'Настройки',
        icon: <SettingOutlined />,
        key: 'settings',
      },

      {
        label: 'Выйти',
        icon: <LogoutOutlined />,
        key: 'logout',
      },
    ];
  }, []);

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    setDropdownOpen(false);
    if (key === 'settings') navigate(`/${EPaths.Settings}`);
    if (key === 'logout') handleClickLogout();
  };

  if (!user) {
    return (
      <Button
        onClick={() => navigate(`/${EPaths.Login}`)}
        icon={<LoginOutlined />}
        iconPosition="end"
      >
        Войти
      </Button>
    );
  }

  return (
    <Dropdown
      menu={{ items, onClick: handleMenuClick }}
      open={dropdownOpen}
      onOpenChange={handleOpenChange}
    >
      <div className={cn(BLOCK_NAME)}>
        <Avatar
          className={cn(`${BLOCK_NAME}__avatar`)}
          size="large"
          src={user.avatarUrl}
          icon={<UserOutlined />}
        />
        <div className={cn(`${BLOCK_NAME}__user-info`)}>
          <Typography.Text
            style={{ cursor: 'pointer' }}
          >{`${user.surname} ${user.name}`}</Typography.Text>
          <Typography.Text style={{ cursor: 'pointer' }}>{userRoleName[user.role]}</Typography.Text>
        </div>
        <DownOutlined
          className={cn(`${BLOCK_NAME}__dropdown-icon`, {
            [`${BLOCK_NAME}__dropdown-icon--open`]: dropdownOpen,
            [`${BLOCK_NAME}__dropdown-icon--white`]: theme === ThemeType.DARK,
          })}
        />
      </div>
    </Dropdown>
  );
};
