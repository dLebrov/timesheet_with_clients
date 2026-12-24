import { ConfigProvider, Layout, theme } from 'antd';
import { App as AntdApp } from 'antd';
import ruRU from 'antd/es/locale/ru_RU';
import classNames from 'classnames/bind';
import { useEffect } from 'react';
import { HashRouter, useLocation } from 'react-router-dom';

import { useCustomTheme } from '@/entities/theme';
import { ThemeType } from '@/entities/theme';
import { Role, useUser } from '@/entities/user';
import { useDeviceDetect } from '@/shared/hooks/useDeviceDetect';
import { EPaths } from '@/shared/lib';
import { CustomHeader } from '@/widgets/custom-header';
import { MobileNav } from '@/widgets/mobile-nav';

import { AuthGuard } from '../auth-guard';
import styles from './index.module.scss';
import { PagesRouter } from './pages-router';

const BLOCK_NAME = 'App';
const cn = classNames.bind(styles);

const AppLayout = () => {
  const { theme: localTheme } = useCustomTheme();
  const { user } = useUser();
  const { pathname } = useLocation();
  const { isMobile } = useDeviceDetect();
  const isDark = localTheme !== ThemeType.LIGHT;
  const isDoctor = user?.role === Role.Doctor;
  const accent = isDark ? '#73a0ff' : isDoctor ? '#526b96' : '#2563eb';
  const isAuthPath = pathname === `/${EPaths.Login}` || pathname === `/${EPaths.Registration}`;
  const isRecordEditor = /^\/records\/(new|\d+\/edit)$/.test(pathname);
  const isClientEditor = /^\/clients\/(new|\d+\/edit)$/.test(pathname);
  const isMobileEditor = isMobile && (isRecordEditor || isClientEditor);
  const hideChrome = isAuthPath || isMobileEditor;

  useEffect(() => {
    if (!isMobile || !window.visualViewport) return undefined;
    const viewport = window.visualViewport;
    const updateViewportHeight = () => {
      document.documentElement.style.setProperty('--app-height', `${viewport.height}px`);
    };
    updateViewportHeight();
    viewport.addEventListener('resize', updateViewportHeight);
    viewport.addEventListener('scroll', updateViewportHeight);
    return () => {
      viewport.removeEventListener('resize', updateViewportHeight);
      viewport.removeEventListener('scroll', updateViewportHeight);
      document.documentElement.style.removeProperty('--app-height');
    };
  }, [isMobile]);

  return (
    <AuthGuard>
      <ConfigProvider
        theme={{
          algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
          token: {
            colorPrimary: accent,
            colorInfo: accent,
            borderRadius: 9,
            colorBgBase: isDark ? '#0e1117' : '#f5f7fa',
            colorBgContainer: isDark ? '#191e28' : '#ffffff',
            colorBorder: isDark ? '#313947' : '#e4e7ec',
            colorText: isDark ? '#f2f5f9' : '#172033',
            colorTextSecondary: isDark ? '#a6b0bf' : '#667085',
          },
        }}
        locale={ruRU}
      >
        <AntdApp>
          <Layout
            className={cn(BLOCK_NAME, {
              [`${BLOCK_NAME}__light-theme`]: !isDark,
              [`${BLOCK_NAME}__doctor`]: isDoctor,
            })}
          >
            {!hideChrome && (
              <div className={cn(`${BLOCK_NAME}__header`)}>
                <CustomHeader />
              </div>
            )}
            <div
              className={cn(`${BLOCK_NAME}__content`, {
                [`${BLOCK_NAME}__content--auth`]: isAuthPath,
                [`${BLOCK_NAME}__content--editor`]: isMobileEditor,
              })}
            >
              <div className={cn(`${BLOCK_NAME}__content-inner`)}>
                <PagesRouter />
              </div>
            </div>
            {!hideChrome && <MobileNav />}
          </Layout>
        </AntdApp>
      </ConfigProvider>
    </AuthGuard>
  );
};

export const App = () => {
  return (
    <HashRouter>
      <AppLayout />
    </HashRouter>
  );
};
