import { Spin } from 'antd';
import classNames from 'classnames/bind';
import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';

import { EPaths } from '@/shared/lib';

import styles from './pages-router.module.scss';

const Clients = lazy(() =>
  import('@/pages/clients').then((module) => ({
    default: module.Clients,
  })),
);
const ClientEditor = lazy(() =>
  import('@/pages/clients').then((module) => ({ default: module.ClientEditorPage })),
);
const Calendar = lazy(() =>
  import('@/pages/calendar').then((module) => ({ default: module.Calendar })),
);
const Login = lazy(() =>
  import('@/pages/Login').then((module) => ({
    default: module.Login,
  })),
);
const MainPage = lazy(() =>
  import('@/pages/main-page').then((module) => ({
    default: module.MainPage,
  })),
);
const Registration = lazy(() =>
  import('@/pages/Registration').then((module) => ({
    default: module.Registration,
  })),
);
const Records = lazy(() =>
  import('@/pages/records').then((module) => ({ default: module.Records })),
);
const RecordEditor = lazy(() =>
  import('@/pages/records').then((module) => ({ default: module.RecordEditorPage })),
);
const Settings = lazy(() =>
  import('@/pages/settings').then((module) => ({ default: module.Settings })),
);
const Services = lazy(() =>
  import('@/pages/services').then((module) => ({ default: module.ServicesPage })),
);

const BLOCK_NAME = 'PagesRouter';
const cn = classNames.bind(styles);

export const PagesRouter = () => {
  return (
    <Suspense
      fallback={
        <div className={cn(`${BLOCK_NAME}__fallback`)}>
          <Spin size="large" />
        </div>
      }
    >
      <Routes>
        <Route index element={<MainPage />} />
        <Route path={EPaths.Registration} element={<Registration />} />
        <Route path={EPaths.Login} element={<Login />} />
        <Route path={EPaths.Calendar} element={<Calendar />} />
        <Route path={EPaths.Clients} element={<Clients />} />
        <Route path={`${EPaths.Clients}/new`} element={<ClientEditor />} />
        <Route path={`${EPaths.Clients}/:id/edit`} element={<ClientEditor />} />
        <Route path={EPaths.Records} element={<Records />} />
        <Route path={`${EPaths.Records}/new`} element={<RecordEditor />} />
        <Route path={`${EPaths.Records}/:id/edit`} element={<RecordEditor />} />
        <Route path={EPaths.Services} element={<Services />} />
        <Route path={EPaths.Settings} element={<Settings />} />
      </Routes>
    </Suspense>
  );
};
