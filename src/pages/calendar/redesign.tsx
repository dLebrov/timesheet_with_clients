import {
  FilterOutlined,
  LeftOutlined,
  PlusOutlined,
  ReloadOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { Alert, Button, Drawer, Empty, Segmented, Select, Skeleton, Switch } from 'antd';
import classNames from 'classnames/bind';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { clientsApi } from '@/entities/clients';
import { recordsApi, RecordStatus, TRecord, TUpdateRecord } from '@/entities/records';
import { serviceApi } from '@/entities/services';
import { Role, useUser } from '@/entities/user';
import { getStoredJson } from '@/shared/lib/session';

import {
  getCalendarMonday,
  getCalendarMonthStart,
  getCalendarRecordActions,
  getRecordEditPath,
  getRecordsForCalendarDay,
  matchesCalendarFilters,
} from './lib/calendar-records';
import styles from './redesign.module.scss';

const cn = classNames.bind(styles);
const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
type TCalendarView = 'week' | 'month';
const viewOptions: Array<{ label: string; value: TCalendarView }> = [
  { label: 'Неделя', value: 'week' },
  { label: 'Месяц', value: 'month' },
];
const isCalendarView = (value: unknown): value is TCalendarView =>
  value === 'week' || value === 'month';
const getCalendarViewStorageKey = (userId: number) => `timesheet:calendar:view:v1:user:${userId}`;

export const Calendar = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const isDoctor = user?.role === Role.Doctor;
  const userId = user?.id;
  const defaultView: TCalendarView = isDoctor ? 'week' : 'month';
  const { data = [], isLoading, isError, refetch } = recordsApi.useGetRecordsQuery();
  const [updateRecord] = recordsApi.useUpdateRecordMutation();
  const { data: clients = [] } = clientsApi.useGetClientsQuery();
  const { data: services = [] } = serviceApi.useGetServicesQuery();
  const [selected, setSelected] = useState(dayjs());
  const [view, setView] = useState<TCalendarView>(defaultView);
  const [viewOwnerId, setViewOwnerId] = useState<number | null>(null);
  const [clientId, setClientId] = useState<number>();
  const [serviceId, setServiceId] = useState<number>();
  const [status, setStatus] = useState<RecordStatus>();
  const [payment, setPayment] = useState<'paid' | 'unpaid'>();
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftClientId, setDraftClientId] = useState<number>();
  const [draftServiceId, setDraftServiceId] = useState<number>();
  const [draftStatus, setDraftStatus] = useState<RecordStatus>();
  const [draftPayment, setDraftPayment] = useState<'paid' | 'unpaid'>();
  const [updatingAction, setUpdatingAction] = useState<string>();
  const [actionError, setActionError] = useState<string>();
  useEffect(() => {
    if (userId === undefined) {
      setViewOwnerId(null);
      return;
    }

    const storedView = getStoredJson<unknown>(getCalendarViewStorageKey(userId));
    setView(isCalendarView(storedView) ? storedView : defaultView);
    setViewOwnerId(userId);
  }, [defaultView, userId]);
  const activeView = userId !== undefined && viewOwnerId === userId ? view : defaultView;
  const isViewHydrated = userId !== undefined && viewOwnerId === userId;
  const changeView = (nextView: TCalendarView) => {
    setView(nextView);
    if (userId === undefined) return;
    setViewOwnerId(userId);
    try {
      localStorage.setItem(getCalendarViewStorageKey(userId), JSON.stringify(nextView));
    } catch {
      // Storage can be unavailable in restricted browser contexts.
    }
  };
  const records = useMemo(
    () =>
      data
        .filter((record) =>
          matchesCalendarFilters(record, { clientId, serviceId, status, payment }),
        )
        .sort((a, b) => dayjs(a.startsAt).valueOf() - dayjs(b.startsAt).valueOf()),
    [clientId, data, payment, serviceId, status],
  );
  const selectedRecords = getRecordsForCalendarDay(records, selected);
  const monthStart = getCalendarMonthStart(selected);
  const monthDays = Array.from({ length: 42 }, (_, index) => monthStart.add(index, 'day'));
  const weekStart = getCalendarMonday(selected);
  const week = Array.from({ length: 7 }, (_, index) => weekStart.add(index, 'day'));
  const periodTitle =
    activeView === 'week'
      ? `${week[0].format('D MMM')} — ${week[6].format('D MMM')}`
      : selected.format('MMMM YYYY');
  const shift = (amount: number) => setSelected((current) => current.add(amount, activeView));
  const reset = () => {
    setClientId(undefined);
    setServiceId(undefined);
    setStatus(undefined);
    setPayment(undefined);
  };
  const openFilters = () => {
    setDraftClientId(clientId);
    setDraftServiceId(serviceId);
    setDraftStatus(status);
    setDraftPayment(payment);
    setFilterOpen(true);
  };
  const resetDraftFilters = () => {
    setDraftClientId(undefined);
    setDraftServiceId(undefined);
    setDraftStatus(undefined);
    setDraftPayment(undefined);
  };
  const draftCount = data.filter((record) =>
    matchesCalendarFilters(record, {
      clientId: draftClientId,
      serviceId: draftServiceId,
      status: draftStatus,
      payment: draftPayment,
    }),
  ).length;
  const applyFilters = () => {
    setClientId(draftClientId);
    setServiceId(draftServiceId);
    setStatus(draftStatus);
    setPayment(draftPayment);
    setFilterOpen(false);
  };
  const runRecordUpdate = async (update: TUpdateRecord, action: 'paid' | 'processed') => {
    const actionId = `${update.id}:${action}`;
    setUpdatingAction(actionId);
    setActionError(undefined);
    try {
      await updateRecord(update).unwrap();
    } catch {
      setActionError(
        action === 'paid'
          ? 'Не удалось отметить оплату. Попробуйте ещё раз.'
          : 'Не удалось отметить запись проведённой. Попробуйте ещё раз.',
      );
    } finally {
      setUpdatingAction(undefined);
    }
  };
  const eventCard = (record: TRecord) => (
    <article key={record.id} className={cn('CalendarView__event')}>
      <button
        type="button"
        className={cn('CalendarView__event-main')}
        onClick={() => navigate(getRecordEditPath(record.id))}
      >
        <strong>
          {dayjs(record.startsAt).format('HH:mm')} · {record.clients?.surname}{' '}
          {record.clients?.name}
        </strong>
        <span>{record.services?.name}</span>
        <small className={cn({ CalendarView__unpaid: !record.isPaid })}>
          {record.isPaid ? 'Оплата получена' : 'Ожидает оплаты'}
        </small>
      </button>
      <div className={cn('CalendarView__event-actions')}>
        {getCalendarRecordActions(record).map((action) =>
          action.key === 'edit' ? (
            <Button
              key={action.key}
              className={cn('CalendarView__event-action')}
              size="small"
              onClick={() => navigate(action.path)}
            >
              {action.label}
            </Button>
          ) : (
            <Button
              key={action.key}
              className={cn('CalendarView__event-action')}
              size="small"
              type={action.key === 'processed' ? 'primary' : 'default'}
              loading={updatingAction === `${record.id}:${action.key}`}
              disabled={updatingAction !== undefined}
              onClick={() => runRecordUpdate(action.update, action.key)}
            >
              {action.label}
            </Button>
          ),
        )}
      </div>
    </article>
  );

  return (
    <div className={cn('CalendarView')}>
      <header className={cn('CalendarView__mobile-head')}>
        <Button
          type="text"
          aria-label="Предыдущий период"
          icon={<LeftOutlined />}
          onClick={() => shift(-1)}
        />
        <strong>{periodTitle}</strong>
        <Button
          type="text"
          aria-label="Следующий период"
          icon={<RightOutlined />}
          onClick={() => shift(1)}
        />
        <Button
          className={cn('CalendarView__mobile-filter')}
          type="text"
          aria-label="Открыть фильтры"
          icon={<FilterOutlined />}
          onClick={openFilters}
        />
      </header>
      <div className={cn('CalendarView__mobile-mode')}>
        <Segmented<TCalendarView>
          block
          className={cn('CalendarView__view-switch')}
          value={activeView}
          disabled={!isViewHydrated}
          options={viewOptions}
          onChange={changeView}
        />
      </div>
      <div className={cn('CalendarView__head')}>
        <div className={cn('CalendarView__heading-title')}>
          <h1>Календарь</h1>
          <Segmented<TCalendarView>
            className={cn('CalendarView__view-switch')}
            value={activeView}
            disabled={!isViewHydrated}
            options={viewOptions}
            onChange={changeView}
          />
        </div>
        <div className={cn('CalendarView__controls')}>
          <Button icon={<LeftOutlined />} onClick={() => shift(-1)} />
          <strong>{periodTitle}</strong>
          <Button icon={<RightOutlined />} onClick={() => shift(1)} />
          <Button onClick={() => setSelected(dayjs())}>Сегодня</Button>
          <Button icon={<ReloadOutlined />} onClick={() => navigate('/records/new?mode=series')}>
            Создать серию
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/records/new')}>
            Новая запись
          </Button>
        </div>
      </div>
      <div className={cn('CalendarView__filters')}>
        <Select
          allowClear
          value={serviceId}
          onChange={setServiceId}
          placeholder={isDoctor ? 'Все услуги' : 'Все предметы'}
          options={services.map((x) => ({ value: x.id, label: x.name }))}
        />
        <Select
          allowClear
          value={clientId}
          onChange={setClientId}
          placeholder={isDoctor ? 'Все пациенты' : 'Все клиенты'}
          options={clients.map((x) => ({ value: x.id, label: `${x.surname ?? ''} ${x.name}` }))}
        />
        <Select
          allowClear
          value={status}
          onChange={setStatus}
          placeholder="Все статусы"
          options={[
            { value: RecordStatus.Pending, label: 'Запланировано' },
            { value: RecordStatus.Processed, label: 'Проведено' },
            { value: RecordStatus.Canceled, label: 'Отменено' },
          ]}
        />
        <label>
          <Switch
            size="small"
            checked={payment === 'unpaid'}
            onChange={(checked) => setPayment(checked ? 'unpaid' : undefined)}
          />{' '}
          Оплата не отмечена
        </label>
        <Button type="text" onClick={reset}>
          Сбросить
        </Button>
      </div>
      {isError && (
        <Alert
          type="error"
          message="Не удалось загрузить календарь"
          action={<Button onClick={() => refetch()}>Повторить</Button>}
        />
      )}
      {isLoading ? (
        <Skeleton active />
      ) : (
        <div className={cn('CalendarView__layout')}>
          <section className={cn('CalendarView__calendar')}>
            {activeView === 'week' ? (
              <div className={cn('CalendarView__week')}>
                {week.map((date) => (
                  <div
                    key={date.toString()}
                    className={cn('CalendarView__week-day', {
                      'CalendarView__week-day--selected': date.isSame(selected, 'day'),
                    })}
                  >
                    <button type="button" onClick={() => setSelected(date)}>
                      <span>{date.format('dd')}</span>
                      <strong>{date.format('D')}</strong>
                    </button>
                    {records
                      .filter((r) => dayjs(r.startsAt).isSame(date, 'day'))
                      .map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          className={cn('CalendarView__slot')}
                          onClick={() => setSelected(date)}
                        >
                          <strong>{dayjs(r.startsAt).format('HH:mm')}</strong>
                          <span>{r.clients?.name}</span>
                        </button>
                      ))}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className={cn('CalendarView__weekdays')}>
                  {weekDays.map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
                <div className={cn('CalendarView__month')}>
                  {monthDays.map((date) => {
                    const items = records.filter((r) => dayjs(r.startsAt).isSame(date, 'day'));
                    return (
                      <button
                        type="button"
                        key={date.toString()}
                        className={cn('CalendarView__day', {
                          'CalendarView__day--outside': date.month() !== selected.month(),
                          'CalendarView__day--selected': date.isSame(selected, 'day'),
                        })}
                        onClick={() => setSelected(date)}
                      >
                        <strong>{date.format('D')}</strong>
                        {items.slice(0, 3).map((r) => (
                          <span key={r.id}>
                            {dayjs(r.startsAt).format('HH:mm')} {r.clients?.name}
                          </span>
                        ))}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>
          <aside className={cn('CalendarView__detail')}>
            <p>{selected.format('dddd, D MMMM')}</p>
            <h2>
              {selectedRecords.length} {isDoctor ? 'приёма' : 'занятия'}
            </h2>
            <div className={cn('CalendarView__agenda')}>
              {actionError && (
                <Alert
                  type="error"
                  showIcon
                  closable
                  message={actionError}
                  onClose={() => setActionError(undefined)}
                />
              )}
              {selectedRecords.length ? (
                selectedRecords.map(eventCard)
              ) : (
                <Empty description="Записей нет" />
              )}
            </div>
          </aside>
        </div>
      )}
      <Drawer
        className={cn('CalendarView__filter-sheet')}
        placement="bottom"
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        height="auto"
        title="Фильтры календаря"
        extra={
          <Button type="link" onClick={resetDraftFilters}>
            Сбросить
          </Button>
        }
      >
        <div className={cn('CalendarView__filter-sheet-body')}>
          <Select
            allowClear
            value={draftServiceId}
            onChange={setDraftServiceId}
            placeholder={isDoctor ? 'Все услуги' : 'Все предметы'}
            options={services.map((item) => ({ value: item.id, label: item.name }))}
          />
          <Select
            allowClear
            value={draftClientId}
            onChange={setDraftClientId}
            placeholder={isDoctor ? 'Все пациенты' : 'Все клиенты'}
            options={clients.map((item) => ({
              value: item.id,
              label: `${item.surname ?? ''} ${item.name}`.trim(),
            }))}
          />
          <Select
            allowClear
            value={draftStatus}
            onChange={setDraftStatus}
            placeholder="Все статусы"
            options={[
              { value: RecordStatus.Pending, label: 'Ожидает' },
              { value: RecordStatus.Processed, label: 'Проведено' },
              { value: RecordStatus.Canceled, label: 'Отменено' },
            ]}
          />
          <Select
            allowClear
            value={draftPayment}
            onChange={setDraftPayment}
            placeholder="Любая оплата"
            options={[
              { value: 'unpaid', label: 'Не отмечена' },
              { value: 'paid', label: 'Получена' },
            ]}
          />
          <div className={cn('CalendarView__filter-sheet-actions')}>
            <Button onClick={() => setFilterOpen(false)}>Отмена</Button>
            <Button type="primary" onClick={applyFilters}>
              Показать {draftCount}
            </Button>
          </div>
        </div>
      </Drawer>
    </div>
  );
};
