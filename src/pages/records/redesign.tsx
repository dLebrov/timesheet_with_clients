import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Alert, Button, Empty, Input, Select, Skeleton, Statistic, Table, Tag } from 'antd';
import classNames from 'classnames/bind';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { recordsApi, RecordStatus, TRecord } from '@/entities/records';
import { serviceApi } from '@/entities/services';
import { Role, useUser } from '@/entities/user';

import { getRecordStatusLabel } from './lib/record-view';
import styles from './redesign.module.scss';

const cn = classNames.bind(styles);

export const Records = () => {
  const { data = [], isLoading, isError, refetch } = recordsApi.useGetRecordsQuery();
  const { data: services = [] } = serviceApi.useGetServicesQuery();
  const { user } = useUser();
  const isDoctor = user?.role === Role.Doctor;
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [segment, setSegment] = useState<'upcoming' | 'done' | 'all'>('upcoming');
  const [search, setSearch] = useState('');
  const [serviceId, setServiceId] = useState<number>();
  const [status, setStatus] = useState<RecordStatus>();
  const [payment, setPayment] = useState<'paid' | 'unpaid'>();
  useEffect(() => {
    if (params.get('new') === '1') {
      setParams({}, { replace: true });
      navigate('/records/new', { replace: true });
    }
  }, [navigate, params, setParams]);
  const filtered = useMemo(
    () =>
      data
        .filter((record) => {
          const name =
            `${record.clients?.surname ?? ''} ${record.clients?.name ?? ''}`.toLowerCase();
          if (search && !name.includes(search.toLowerCase())) return false;
          if (serviceId && record.serviceId !== serviceId) return false;
          if (status && record.status !== status) return false;
          if (payment === 'paid' && !record.isPaid) return false;
          if (payment === 'unpaid' && record.isPaid) return false;
          if (segment === 'upcoming' && dayjs(record.endsAt).isBefore(dayjs())) return false;
          if (segment === 'done' && record.status !== RecordStatus.Processed) return false;
          return true;
        })
        .sort((a, b) => dayjs(b.startsAt).valueOf() - dayjs(a.startsAt).valueOf()),
    [data, payment, search, segment, serviceId, status],
  );
  const upcoming = data.filter(
    (record) => dayjs(record.endsAt).isAfter(dayjs()) && record.status !== RecordStatus.Canceled,
  ).length;
  const done = data.filter((record) => record.status === RecordStatus.Processed).length;
  const unpaid = data.filter((record) => !record.isPaid).length;
  const edit = (record: TRecord) => {
    navigate(`/records/${record.id}/edit`);
  };
  const columns = [
    {
      title: 'Дата и время',
      key: 'date',
      render: (_: unknown, record: TRecord) => (
        <>
          <strong>{dayjs(record.startsAt).format('D MMMM, HH:mm')}</strong>
          <br />
          <small>{dayjs(record.endsAt).format('HH:mm')}</small>
        </>
      ),
    },
    {
      title: isDoctor ? 'Пациент' : 'Клиент',
      key: 'client',
      render: (_: unknown, record: TRecord) =>
        `${record.clients?.surname ?? ''} ${record.clients?.name ?? ''}`,
    },
    {
      title: isDoctor ? 'Услуга' : 'Предмет / услуга',
      key: 'service',
      render: (_: unknown, record: TRecord) => record.services?.name,
    },
    {
      title: 'Статус',
      key: 'status',
      render: (_: unknown, record: TRecord) => (
        <Tag
          color={
            record.status === RecordStatus.Processed
              ? 'green'
              : record.status === RecordStatus.Canceled
                ? 'red'
                : 'blue'
          }
        >
          {getRecordStatusLabel(record.status)}
        </Tag>
      ),
    },
    {
      title: 'Оплата',
      key: 'paid',
      render: (_: unknown, record: TRecord) => (
        <Tag color={record.isPaid ? 'green' : 'orange'}>
          {record.isPaid ? 'Отмечена' : 'Не отмечена'}
        </Tag>
      ),
    },
    {
      title: '',
      key: 'action',
      render: (_: unknown, record: TRecord) => (
        <Button onClick={() => edit(record)}>Открыть</Button>
      ),
    },
  ];
  const create = () => {
    navigate('/records/new');
  };

  return (
    <div className={cn('RecordsView')}>
      <header className={cn('RecordsView__mobile-head')}>
        <h1>Записи</h1>
        <Button type="primary" shape="circle" icon={<PlusOutlined />} onClick={create} />
      </header>
      <div className={cn('RecordsView__head')}>
        <div>
          <h1>Записи</h1>
          <p>{isDoctor ? 'Приёмы пациентов' : 'Занятия и консультации'}</p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={create}>
          Новая запись
        </Button>
      </div>
      <div className={cn('RecordsView__stats')}>
        <Statistic title="Предстоящие" value={upcoming} />
        <Statistic title="Проведено" value={done} />
        <Statistic title="Оплата не отмечена" value={unpaid} />
      </div>
      <div className={cn('RecordsView__mobile-segments')}>
        {(
          [
            ['upcoming', 'Предстоящие'],
            ['done', 'Проведённые'],
            ['all', 'Все'],
          ] as const
        ).map(([value, label]) => (
          <button
            type="button"
            className={cn({ 'RecordsView__segment--active': segment === value })}
            onClick={() => setSegment(value)}
            key={value}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={cn('RecordsView__filters')}>
        <Input
          prefix={<SearchOutlined />}
          placeholder={isDoctor ? 'Найти пациента' : 'Найти клиента'}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Select
          value={segment}
          onChange={setSegment}
          options={[
            { value: 'upcoming', label: 'Предстоящие' },
            { value: 'done', label: 'Проведённые' },
            { value: 'all', label: 'Все' },
          ]}
        />
        <Select
          allowClear
          placeholder="Все услуги"
          value={serviceId}
          onChange={setServiceId}
          options={services.map((item) => ({ value: item.id, label: item.name }))}
        />
        <Select
          allowClear
          placeholder="Все статусы"
          value={status}
          onChange={setStatus}
          options={[
            { value: RecordStatus.Pending, label: 'Запланировано' },
            { value: RecordStatus.Processed, label: 'Проведено' },
            { value: RecordStatus.Canceled, label: 'Отменено' },
          ]}
        />
        <Select
          allowClear
          placeholder="Любая оплата"
          value={payment}
          onChange={setPayment}
          options={[
            { value: 'paid', label: 'Отмечена' },
            { value: 'unpaid', label: 'Не отмечена' },
          ]}
        />
      </div>
      {isError && (
        <Alert
          type="error"
          message="Не удалось загрузить записи"
          action={<Button onClick={() => refetch()}>Повторить</Button>}
        />
      )}
      {isLoading ? (
        <Skeleton active />
      ) : (
        <>
          <div className={cn('RecordsView__table')}>
            <Table
              rowKey="id"
              dataSource={filtered}
              columns={columns}
              pagination={{ pageSize: 10 }}
            />
          </div>
          <div className={cn('RecordsView__cards')}>
            {filtered.length ? (
              filtered.map((record) => (
                <button type="button" key={record.id} onClick={() => edit(record)}>
                  <time>{dayjs(record.startsAt).format('D MMMM · HH:mm')}</time>
                  <strong>
                    {record.clients?.surname} {record.clients?.name}
                  </strong>
                  <span>{record.services?.name}</span>
                  <footer>
                    <Tag>{getRecordStatusLabel(record.status)}</Tag>
                    <Tag color={record.isPaid ? 'green' : 'orange'}>
                      {record.isPaid ? 'Отмечена' : 'Не отмечена'}
                    </Tag>
                  </footer>
                </button>
              ))
            ) : (
              <Empty description="Записей пока нет">
                <Button type="primary" onClick={create}>
                  Новая запись
                </Button>
              </Empty>
            )}
          </div>
        </>
      )}
    </div>
  );
};
