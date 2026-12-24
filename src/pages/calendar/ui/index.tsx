import type { CalendarProps } from 'antd';
import {
  Alert,
  Badge,
  Button,
  Calendar as AntCalendar,
  Empty,
  List,
  Segmented,
  Skeleton,
  Space,
  Typography,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useMemo, useState } from 'react';

import { recordsApi } from '@/entities/records';
import { Role, useUser } from '@/entities/user';
import { useDeviceDetect } from '@/shared/hooks/useDeviceDetect';

export const Calendar = () => {
  const { data, isLoading, isError, refetch } = recordsApi.useGetRecordsQuery();
  const { isMobile } = useDeviceDetect();
  const { user } = useUser();
  const isDoctor = user?.role === Role.Doctor;
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [view, setView] = useState<string>('month');

  const sortedRecords = useMemo(
    () =>
      [...(data ?? [])].sort((a, b) => dayjs(a.startsAt).valueOf() - dayjs(b.startsAt).valueOf()),
    [data],
  );
  const visibleRecords = useMemo(() => {
    if (isMobile)
      return sortedRecords
        .filter(({ endsAt }) => dayjs(endsAt).isAfter(dayjs().startOf('day')))
        .slice(0, 30);
    if (view === 'day')
      return sortedRecords.filter(({ startsAt }) => dayjs(startsAt).isSame(selectedDate, 'day'));
    if (view === 'week')
      return sortedRecords.filter(
        ({ startsAt }) =>
          dayjs(startsAt).isAfter(selectedDate.startOf('week')) &&
          dayjs(startsAt).isBefore(selectedDate.endOf('week')),
      );
    return [];
  }, [isMobile, selectedDate, sortedRecords, view]);

  const cellRender: CalendarProps<Dayjs>['cellRender'] = (date, info) => {
    if (info.type !== 'date') return info.originNode;
    const count = sortedRecords.filter(({ startsAt }) =>
      dayjs(startsAt).isSame(date, 'day'),
    ).length;
    return count ? <Badge count={count} size="small" /> : null;
  };

  const agenda = (
    <List
      dataSource={visibleRecords}
      locale={{
        emptyText: (
          <Empty description={`На выбранный период ${isDoctor ? 'приёмов' : 'записей'} нет`} />
        ),
      }}
      renderItem={(record) => (
        <List.Item>
          <List.Item.Meta
            title={`${dayjs(record.startsAt).format('DD.MM, HH:mm')} · ${record.clients?.surname ?? ''} ${record.clients?.name ?? ''}`}
            description={`${record.services?.name ?? ''} · ${record.isPaid ? 'Оплата получена' : 'Ожидает оплаты'}`}
          />
        </List.Item>
      )}
    />
  );

  return (
    <Space
      className="PageShell CalendarPage"
      direction="vertical"
      size="middle"
      style={{ width: '100%' }}
    >
      <Typography.Title className="PageShell__title" level={1} style={{ margin: 0 }}>
        {isDoctor ? 'Календарь приёмов' : 'Календарь'}
      </Typography.Title>
      {isError && (
        <Alert
          type="error"
          message="Не удалось загрузить календарь"
          action={<Button onClick={() => refetch()}>Повторить</Button>}
        />
      )}
      {isLoading ? (
        <Skeleton active />
      ) : isMobile ? (
        agenda
      ) : (
        <>
          <Segmented
            options={[
              { value: 'month', label: 'Месяц' },
              { value: 'week', label: 'Неделя' },
              { value: 'day', label: 'День' },
            ]}
            value={view}
            onChange={(value) => setView(String(value))}
          />
          {view === 'month' ? (
            <AntCalendar value={selectedDate} onSelect={setSelectedDate} cellRender={cellRender} />
          ) : (
            <>
              <AntCalendar fullscreen={false} value={selectedDate} onSelect={setSelectedDate} />
              {agenda}
            </>
          )}
        </>
      )}
    </Space>
  );
};
