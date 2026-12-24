import { PlusOutlined } from '@ant-design/icons';
import { Alert, Button, Empty, Skeleton, Tag, Typography } from 'antd';
import classNames from 'classnames/bind';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';

import { recordsApi, RecordStatus } from '@/entities/records';
import { Role, useUser } from '@/entities/user';

import styles from './index.module.scss';

const cn = classNames.bind(styles);

export const MainPage = () => {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = recordsApi.useGetRecordsQuery();
  const { user } = useUser();
  const isDoctor = user?.role === Role.Doctor;
  const today = dayjs();
  const records = [...(data ?? [])].sort(
    (left, right) => dayjs(left.startsAt).valueOf() - dayjs(right.startsAt).valueOf(),
  );
  const todayRecords = records.filter(({ startsAt }) => dayjs(startsAt).isSame(today, 'day'));
  const nextRecord = records.find(
    ({ startsAt, status }) => dayjs(startsAt).isAfter(today) && status !== RecordStatus.Canceled,
  );
  const unpaid = records.filter(
    ({ startsAt, isPaid, status }) =>
      dayjs(startsAt).isAfter(today.startOf('day')) && !isPaid && status !== RecordStatus.Canceled,
  );
  const unpaidTotal = unpaid.reduce((sum, record) => sum + (record.price ?? 0), 0);
  const personLabel = isDoctor ? 'Пациент' : 'Клиент';

  return (
    <div className={cn('Dashboard')}>
      <header className={cn('Dashboard__mobile-head')}>
        <span>
          <strong>Сегодня, {today.format('D MMMM')}</strong>
          <small>
            {todayRecords.length} {isDoctor ? 'приёмов' : 'занятий'}
          </small>
        </span>
        <span className={cn('Dashboard__mobile-avatar')}>
          {user?.name?.[0]}
          {user?.surname?.[0]}
        </span>
      </header>
      <div className={cn('Dashboard__heading')}>
        <div>
          <Typography.Title level={1} className={cn('Dashboard__title')}>
            {user?.name ? `Добрый день, ${user.name}` : 'Добрый день'}
          </Typography.Title>
          <Typography.Text type="secondary">{today.format('dddd, D MMMM')}</Typography.Text>
        </div>
        <Button
          className={cn('Dashboard__create')}
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/records/new')}
        >
          {isDoctor ? 'Новый приём' : 'Новая запись'}
        </Button>
      </div>
      <Button
        className={cn('Dashboard__mobile-create')}
        type="primary"
        icon={<PlusOutlined />}
        onClick={() => navigate('/records/new')}
        block
      >
        Новая запись
      </Button>
      {isError && (
        <Alert
          type="error"
          showIcon
          message="Не удалось загрузить расписание"
          action={<Button onClick={() => refetch()}>Повторить</Button>}
        />
      )}
      {isLoading ? (
        <Skeleton active />
      ) : (
        <div className={cn('Dashboard__grid')}>
          <section className={cn('Dashboard__surface', 'Dashboard__schedule')}>
            <div className={cn('Dashboard__surface-head')}>
              <div>
                <Typography.Title level={3}>Расписание на сегодня</Typography.Title>
                <Typography.Text type="secondary">Всего: {todayRecords.length}</Typography.Text>
              </div>
              <Button type="link" onClick={() => navigate('/calendar')}>
                Открыть календарь
              </Button>
            </div>
            {todayRecords.length ? (
              <div className={cn('Dashboard__timeline')}>
                {todayRecords.map((record) => (
                  <article key={record.id} className={cn('Dashboard__event')}>
                    <div className={cn('Dashboard__time')}>
                      <strong>{dayjs(record.startsAt).format('HH:mm')}</strong>
                      <span>{dayjs(record.endsAt).format('HH:mm')}</span>
                    </div>
                    <div className={cn('Dashboard__line')} />
                    <div className={cn('Dashboard__event-body')}>
                      <Typography.Text strong>
                        {record.clients?.surname} {record.clients?.name}
                      </Typography.Text>
                      <Typography.Text type="secondary">{record.services?.name}</Typography.Text>
                    </div>
                    <div className={cn('Dashboard__badges')}>
                      <Tag
                        color={
                          record.status === RecordStatus.Canceled
                            ? 'red'
                            : record.status === RecordStatus.Processed
                              ? 'green'
                              : 'blue'
                        }
                      >
                        {record.status === RecordStatus.Canceled
                          ? 'Отменено'
                          : record.status === RecordStatus.Processed
                            ? 'Проведено'
                            : 'Ожидает'}
                      </Tag>
                      <span
                        className={cn('Dashboard__payment', {
                          'Dashboard__payment--paid': record.isPaid,
                        })}
                      >
                        {record.isPaid ? 'Оплата получена' : 'Ожидает оплаты'}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Empty description={isDoctor ? 'Сегодня приёмов нет' : 'Сегодня всё свободно'}>
                <Button type="primary" onClick={() => navigate('/records/new')}>
                  Новая запись
                </Button>
                <Button onClick={() => navigate('/calendar')}>Календарь</Button>
              </Empty>
            )}
          </section>
          <aside className={cn('Dashboard__aside')}>
            <section className={cn('Dashboard__surface', 'Dashboard__next')}>
              <Typography.Text className={cn('Dashboard__section-label')}>
                {isDoctor ? 'Ближайший приём' : 'Ближайшая запись'}
              </Typography.Text>
              {nextRecord ? (
                <>
                  <div className={cn('Dashboard__next-date')}>
                    {dayjs(nextRecord.startsAt).format('D MMM, HH:mm')}
                  </div>
                  <Typography.Title level={3}>
                    {nextRecord.clients?.surname} {nextRecord.clients?.name}
                  </Typography.Title>
                  <Typography.Text type="secondary">
                    {personLabel} · {nextRecord.services?.name}
                  </Typography.Text>
                </>
              ) : (
                <Typography.Text type="secondary">Предстоящих событий нет</Typography.Text>
              )}
            </section>
            <section className={cn('Dashboard__surface', 'Dashboard__unpaid')}>
              <div>
                <Typography.Text className={cn('Dashboard__section-label')}>
                  Ожидают оплаты
                </Typography.Text>
                <div className={cn('Dashboard__metric')}>{unpaid.length}</div>
              </div>
              <div className={cn('Dashboard__amount')}>
                {unpaidTotal ? `${unpaidTotal.toLocaleString('ru-RU')} ₽` : '—'}
              </div>
              {unpaid.length > 0 && (
                <ul className={cn('Dashboard__unpaid-list')}>
                  {unpaid.slice(0, 3).map((record) => (
                    <li key={record.id}>
                      <span>
                        {record.clients?.name} {record.clients?.surname}
                      </span>
                      <time>{dayjs(record.startsAt).format('D MMM')}</time>
                      <strong>
                        {record.price == null ? '—' : `${record.price.toLocaleString('ru-RU')} ₽`}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      )}
    </div>
  );
};
