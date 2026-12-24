import { FilterOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Alert, Button, Drawer, Empty, Input, Select, Skeleton, Tag } from 'antd';
import classNames from 'classnames/bind';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { clientsApi } from '@/entities/clients';
import { recordsApi } from '@/entities/records';
import { Role, useUser } from '@/entities/user';
import { useDeviceDetect } from '@/shared/hooks/useDeviceDetect';

import styles from './redesign.module.scss';

const cn = classNames.bind(styles);
type TMobileFilters = {
  subject?: string;
  group?: string;
  serviceId?: number;
  lastVisit?: 'recent' | 'older';
  sort: 'name' | 'new' | 'next';
};
const emptyMobileFilters = (): TMobileFilters => ({ sort: 'name' });

export const Clients = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  const { isMobile } = useDeviceDetect();
  const isDoctor = user?.role === Role.Doctor;
  const { data = [], isLoading, isError, refetch } = clientsApi.useGetClientsQuery();
  const { data: records = [] } = recordsApi.useGetRecordsQuery();
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState<string>();
  const [activity, setActivity] = useState<'upcoming' | 'none'>();
  const [selectedId, setSelectedId] = useState<number>();
  const [filterOpen, setFilterOpen] = useState(false);
  const [mobileFilters, setMobileFilters] = useState<TMobileFilters>(emptyMobileFilters);
  const [draftFilters, setDraftFilters] = useState<TMobileFilters>(emptyMobileFilters);
  const filtered = useMemo(
    () =>
      data
        .filter((client) => {
          const name = `${client.surname ?? ''} ${client.name}`.toLowerCase();
          const clientRecords = records.filter((record) => record.clientId === client.id);
          if (search && !name.includes(search.toLowerCase())) return false;
          if (subject && !client.client_subjects.some((item) => item.subjects.name === subject))
            return false;
          const hasUpcoming = clientRecords.some((record) =>
            dayjs(record.startsAt).isAfter(dayjs()),
          );
          if (activity === 'upcoming' && !hasUpcoming) return false;
          if (activity === 'none' && hasUpcoming) return false;
          if (
            mobileFilters.subject &&
            !client.client_subjects.some((item) => item.subjects.name === mobileFilters.subject)
          )
            return false;
          if (mobileFilters.group && client.group !== mobileFilters.group) return false;
          if (
            mobileFilters.serviceId &&
            !clientRecords.some((record) => record.serviceId === mobileFilters.serviceId)
          )
            return false;
          if (mobileFilters.lastVisit) {
            const last = clientRecords
              .filter((record) => dayjs(record.startsAt).isBefore(dayjs()))
              .sort((a, b) => dayjs(b.startsAt).valueOf() - dayjs(a.startsAt).valueOf())[0];
            const isRecent = last && dayjs(last.startsAt).isAfter(dayjs().subtract(30, 'day'));
            if (mobileFilters.lastVisit === 'recent' && !isRecent) return false;
            if (mobileFilters.lastVisit === 'older' && (!last || isRecent)) return false;
          }
          return true;
        })
        .sort((left, right) => {
          if (mobileFilters.sort === 'new') return right.id - left.id;
          if (mobileFilters.sort === 'next') {
            const getNextTime = (id: number) =>
              records
                .filter(
                  (record) => record.clientId === id && dayjs(record.startsAt).isAfter(dayjs()),
                )
                .reduce(
                  (nearest, record) => Math.min(nearest, dayjs(record.startsAt).valueOf()),
                  Number.POSITIVE_INFINITY,
                );
            return getNextTime(left.id) - getNextTime(right.id);
          }
          return `${left.surname ?? ''} ${left.name}`.localeCompare(
            `${right.surname ?? ''} ${right.name}`,
            'ru-RU',
          );
        }),
    [activity, data, mobileFilters, records, search, subject],
  );
  const selected = data.find((client) => client.id === (selectedId ?? filtered[0]?.id));
  const selectedRecords = records
    .filter((record) => record.clientId === selected?.id)
    .sort((a, b) => dayjs(b.startsAt).valueOf() - dayjs(a.startsAt).valueOf());
  const subjects = [
    ...new Set(data.flatMap((client) => client.client_subjects.map((item) => item.subjects.name))),
  ];
  const groups = [...new Set(data.map((client) => client.group).filter(Boolean))] as string[];
  const usedServices = [
    ...new Map(
      records
        .filter((record) => record.services)
        .map((record) => [record.serviceId, record.services]),
    ).values(),
  ];
  const openFilters = () => {
    setDraftFilters(mobileFilters);
    setFilterOpen(true);
  };
  const getNext = (id: number) =>
    records
      .filter((record) => record.clientId === id && dayjs(record.startsAt).isAfter(dayjs()))
      .sort((a, b) => dayjs(a.startsAt).valueOf() - dayjs(b.startsAt).valueOf())[0];
  const getLast = (id: number) =>
    records
      .filter((record) => record.clientId === id && dayjs(record.startsAt).isBefore(dayjs()))
      .sort((a, b) => dayjs(b.startsAt).valueOf() - dayjs(a.startsAt).valueOf())[0];
  const label = isDoctor ? 'Пациенты' : 'Клиенты';

  return (
    <div className={cn('ClientsView')}>
      <header className={cn('ClientsView__mobile-head')}>
        <div>
          <h1>{label}</h1>
          <small>{filtered.length} человек</small>
        </div>
        <Button
          aria-label={isDoctor ? 'Добавить пациента' : 'Добавить клиента'}
          type="primary"
          shape="circle"
          icon={<PlusOutlined />}
          onClick={() => navigate('/clients/new')}
        />
      </header>
      <div className={cn('ClientsView__head')}>
        <div>
          <h1>{label}</h1>
          <p>{data.length} в базе</p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/clients/new')}>
          {isDoctor ? 'Добавить пациента' : 'Добавить клиента'}
        </Button>
      </div>
      <div className={cn('ClientsView__filters')}>
        <Input
          prefix={<SearchOutlined />}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={isDoctor ? 'Найти пациента' : 'Найти клиента'}
        />
        {!isDoctor && (
          <Select
            allowClear
            value={subject}
            onChange={setSubject}
            placeholder="Все предметы"
            options={subjects.map((item) => ({ value: item, label: item }))}
          />
        )}
        <Select
          allowClear
          value={activity}
          onChange={setActivity}
          placeholder="Все записи"
          options={[
            { value: 'upcoming', label: 'Есть предстоящие' },
            { value: 'none', label: 'Без предстоящих' },
          ]}
        />
        <Button
          className={cn('ClientsView__filter-button')}
          aria-label="Открыть фильтры"
          icon={<FilterOutlined />}
          onClick={openFilters}
        />
      </div>
      {isError && (
        <Alert
          type="error"
          message="Не удалось загрузить список"
          action={<Button onClick={() => refetch()}>Повторить</Button>}
        />
      )}
      {isLoading ? (
        <Skeleton active />
      ) : (
        <div className={cn('ClientsView__workspace')}>
          <section className={cn('ClientsView__list')}>
            <div className={cn('ClientsView__thead')}>
              <span>{isDoctor ? 'Пациент' : 'Клиент'}</span>
              <span>{isDoctor ? 'Последний визит' : 'Класс / предметы'}</span>
              <span>Следующая запись</span>
            </div>
            {filtered.length ? (
              filtered.map((client) => {
                const next = getNext(client.id);
                const last = getLast(client.id);
                return (
                  <button
                    type="button"
                    key={client.id}
                    className={cn('ClientsView__row', {
                      'ClientsView__row--active': selected?.id === client.id,
                    })}
                    onClick={() =>
                      isMobile ? navigate(`/clients/${client.id}/edit`) : setSelectedId(client.id)
                    }
                  >
                    {isMobile && (
                      <span className={cn('ClientsView__initials')} aria-hidden="true">
                        {client.name[0]}
                        {client.surname?.[0]}
                      </span>
                    )}
                    <span>
                      <strong>
                        {client.surname} {client.name}
                      </strong>
                      <small>
                        {client.birthDate
                          ? dayjs().diff(dayjs(client.birthDate), 'year') + ' лет'
                          : ''}
                      </small>
                    </span>
                    <span>
                      {isDoctor ? (
                        last ? (
                          dayjs(last.startsAt).format('D MMM YYYY')
                        ) : (
                          '—'
                        )
                      ) : (
                        <>
                          <strong>{client.group || '—'}</strong>
                          <small>
                            {client.client_subjects.map((item) => item.subjects.name).join(', ')}
                          </small>
                        </>
                      )}
                    </span>
                    <span>
                      {next ? (
                        <>
                          <strong>{dayjs(next.startsAt).format('D MMM, HH:mm')}</strong>
                          <small>{next.services?.name}</small>
                        </>
                      ) : (
                        '—'
                      )}
                    </span>
                  </button>
                );
              })
            ) : (
              <Empty
                description={
                  data.length
                    ? 'Ничего не найдено'
                    : isDoctor
                      ? 'Пациентов пока нет'
                      : 'Клиентов пока нет'
                }
              >
                {!data.length && (
                  <Button type="primary" onClick={() => navigate('/clients/new')}>
                    {isDoctor ? 'Добавить пациента' : 'Добавить клиента'}
                  </Button>
                )}
              </Empty>
            )}
          </section>
          {selected && (
            <aside className={cn('ClientsView__detail')}>
              <div className={cn('ClientsView__person')}>
                <span>
                  {selected.name[0]}
                  {selected.surname?.[0]}
                </span>
                <div>
                  <h2>
                    {selected.surname} {selected.name}
                  </h2>
                  <p>{isDoctor ? 'Пациент' : 'Клиент'}</p>
                </div>
              </div>
              <Button block onClick={() => navigate(`/clients/${selected.id}/edit`)}>
                Редактировать
              </Button>
              {!isDoctor && (
                <dl>
                  <div>
                    <dt>Класс / группа</dt>
                    <dd>{selected.group || '—'}</dd>
                  </div>
                  <div>
                    <dt>Предметы</dt>
                    <dd>
                      {selected.client_subjects.map((item) => (
                        <Tag key={item.id}>{item.subjects.name}</Tag>
                      ))}
                    </dd>
                  </div>
                  <div>
                    <dt>Описание</dt>
                    <dd>{selected.description || '—'}</dd>
                  </div>
                </dl>
              )}
              <h3>{isDoctor ? 'Последние приёмы' : 'Последние записи'}</h3>
              <div className={cn('ClientsView__history')}>
                {selectedRecords.slice(0, 4).map((record) => (
                  <div key={record.id}>
                    <strong>{dayjs(record.startsAt).format('D MMMM, HH:mm')}</strong>
                    <span>{record.services?.name}</span>
                  </div>
                ))}
              </div>
              <p className={cn('ClientsView__warning')}>
                При удалении будут удалены связанные записи.
              </p>
            </aside>
          )}
        </div>
      )}
      <Drawer
        className={cn('ClientsView__filter-sheet')}
        placement="bottom"
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        height="auto"
        title={isDoctor ? 'Фильтры пациентов' : 'Фильтры клиентов'}
        extra={
          <Button type="link" onClick={() => setDraftFilters(emptyMobileFilters())}>
            Сбросить
          </Button>
        }
      >
        <div className={cn('ClientsView__filter-sheet-body')}>
          {isDoctor ? (
            <>
              <Select
                allowClear
                placeholder="Все услуги"
                value={draftFilters.serviceId}
                onChange={(serviceId) => setDraftFilters((value) => ({ ...value, serviceId }))}
                options={usedServices.map((service) => ({
                  value: service.id,
                  label: service.name,
                }))}
              />
              <Select
                allowClear
                placeholder="Любая дата последнего приёма"
                value={draftFilters.lastVisit}
                onChange={(lastVisit) => setDraftFilters((value) => ({ ...value, lastVisit }))}
                options={[
                  { value: 'recent', label: 'За 30 дней' },
                  { value: 'older', label: 'Более 30 дней' },
                ]}
              />
            </>
          ) : (
            <>
              <Select
                allowClear
                placeholder="Все предметы"
                value={draftFilters.subject}
                onChange={(mobileSubject) =>
                  setDraftFilters((value) => ({ ...value, subject: mobileSubject }))
                }
                options={subjects.map((item) => ({ value: item, label: item }))}
              />
              <Select
                allowClear
                placeholder="Все классы / группы"
                value={draftFilters.group}
                onChange={(group) => setDraftFilters((value) => ({ ...value, group }))}
                options={groups.map((item) => ({ value: item, label: item }))}
              />
            </>
          )}
          <Select
            value={draftFilters.sort}
            onChange={(sort) => setDraftFilters((value) => ({ ...value, sort }))}
            options={[
              { value: 'name', label: 'По имени' },
              { value: 'new', label: 'Сначала новые' },
              { value: 'next', label: isDoctor ? 'Ближайший приём' : 'Ближайшая запись' },
            ]}
          />
          <div className={cn('ClientsView__filter-sheet-actions')}>
            <Button onClick={() => setFilterOpen(false)}>Отмена</Button>
            <Button
              type="primary"
              onClick={() => {
                setMobileFilters(draftFilters);
                setFilterOpen(false);
              }}
            >
              Показать
            </Button>
          </div>
        </div>
      </Drawer>
    </div>
  );
};
