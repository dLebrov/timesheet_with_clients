import { DeleteOutlined, LeftOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Checkbox,
  DatePicker,
  Empty,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Radio,
  Select,
  Skeleton,
  TimePicker,
} from 'antd';
import classNames from 'classnames/bind';
import dayjs, { Dayjs } from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { clientsApi, getClientName } from '@/entities/clients';
import {
  normalizeSeriesSlots,
  recordsApi,
  RecordStatus,
  TCreateRecord,
  TCreateRecordSeries,
  toUtcSeriesDate,
  TSeriesScope,
} from '@/entities/records';
import { serviceApi } from '@/entities/services';
import { Role, useUser } from '@/entities/user';

import styles from './editor-page.module.scss';
import {
  getInitialRecurringMode,
  getRecordEditFormValues,
  getRecurringModeForRoute,
  getSeriesPreviewSummary,
  getSeriesScopeImpact,
  isTimeConflict,
  replaceRecordEditorFormValues,
  TRecordScope,
  TSeriesPreviewState,
} from './lib/record-view';

const cn = classNames.bind(styles);
const weekdays = [
  { value: 1, short: 'Пн', label: 'Понедельник' },
  { value: 2, short: 'Вт', label: 'Вторник' },
  { value: 3, short: 'Ср', label: 'Среда' },
  { value: 4, short: 'Чт', label: 'Четверг' },
  { value: 5, short: 'Пт', label: 'Пятница' },
  { value: 6, short: 'Сб', label: 'Суббота' },
  { value: 7, short: 'Вс', label: 'Воскресенье' },
];
type TSlot = { weekday: number; time: Dayjs; endTime: Dayjs };
type TForm = {
  clientId: number;
  serviceId: number;
  date: Dayjs;
  startTime: Dayjs;
  endTime: Dayjs;
  seriesStart: Dayjs;
  seriesEnd: Dayjs;
  slots: TSlot[];
  price?: number | null;
  status: RecordStatus;
  isPaid: boolean;
  description?: string;
};
const isoDay = (date: Dayjs) => (date.day() === 0 ? 7 : date.day());
const defaults = (): Partial<TForm> => {
  const start = dayjs().add(1, 'hour').startOf('hour');
  return {
    date: dayjs(),
    startTime: start,
    endTime: start.add(1, 'hour'),
    seriesStart: dayjs(),
    seriesEnd: dayjs().add(1, 'month'),
    slots: [{ weekday: isoDay(dayjs()), time: start, endTime: start.add(1, 'hour') }],
    status: RecordStatus.Pending,
    isPaid: false,
  };
};

export const RecordEditorPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const recordId = id ? Number(id) : null;
  const routeMode = searchParams.get('mode');
  const { user } = useUser();
  const isDoctor = user?.role === Role.Doctor;
  const [form] = Form.useForm<TForm>();
  const [recurring, setRecurring] = useState(() =>
    getInitialRecurringMode(searchParams, recordId !== null),
  );
  const [previewState, setPreviewState] = useState<TSeriesPreviewState>('idle');
  const [previewError, setPreviewError] = useState<string>();
  const [editScope, setEditScope] = useState<TRecordScope>('single');
  const [deleteScope, setDeleteScope] = useState<TRecordScope>('single');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [deleteError, setDeleteError] = useState<string>();
  const hydratedRecordId = useRef<number | null>(null);
  const { data: records = [], isLoading: recordsLoading } = recordsApi.useGetRecordsQuery();
  const record = recordId ? records.find((item) => item.id === recordId) : undefined;
  const { data: clients = [], isLoading: clientsLoading } = clientsApi.useGetClientsQuery();
  const { data: services = [], isLoading: servicesLoading } = serviceApi.useGetServicesQuery();
  const [createRecord, { isLoading: creating }] = recordsApi.useCreateRecordMutation();
  const [updateRecord, { isLoading: updating }] = recordsApi.useUpdateRecordMutation();
  const [createSeries, { isLoading: seriesCreating }] = recordsApi.useCreateRecordSeriesMutation();
  const [updateSeries, { isLoading: seriesUpdating }] = recordsApi.useUpdateRecordSeriesMutation();
  const [deleteRecord, { isLoading: deletingRecord }] = recordsApi.useDeleteRecordMutation();
  const [deleteSeries, { isLoading: deletingSeries }] = recordsApi.useDeleteRecordSeriesMutation();
  const [previewSeries, { data: preview, reset: resetPreview }] =
    recordsApi.usePreviewRecordSeriesMutation();
  const values = Form.useWatch([], form) as TForm | undefined;
  const slots = Form.useWatch('slots', form) ?? [];
  const selectedDays = new Set(slots.map((slot) => slot.weekday));
  const clearPreview = () => {
    resetPreview();
    setPreviewState('idle');
    setPreviewError(undefined);
  };
  useEffect(() => {
    hydratedRecordId.current = null;
    replaceRecordEditorFormValues(form, recordId === null ? defaults() : {});
    setRecurring(getRecurringModeForRoute(routeMode, recordId !== null));
    setPreviewState('idle');
    setPreviewError(undefined);
    setEditScope('single');
    setDeleteScope('single');
    setDeleteOpen(false);
    setSaveError(undefined);
    setDeleteError(undefined);
  }, [form, recordId, routeMode]);
  useEffect(() => {
    if (!record || recordId === null || hydratedRecordId.current === recordId) return;
    replaceRecordEditorFormValues(form, getRecordEditFormValues(record));
    hydratedRecordId.current = recordId;
  }, [form, record, recordId, routeMode]);
  const activeServices = services.filter((service) => service.isActive);
  const changeService = (serviceId: number) => {
    const service = services.find((item) => item.id === serviceId);
    if (!service) return;
    const start = form.getFieldValue('startTime') ?? dayjs().startOf('hour');
    form.setFieldsValue({
      price: service.defaultPrice,
      endTime: start.add(service.duration, 'minute'),
    });
    clearPreview();
  };
  const seriesBody = (formValues: TForm): TCreateRecordSeries => {
    const { seriesStart: startDate, seriesEnd: until } = formValues;
    return {
      clientId: formValues.clientId,
      serviceId: formValues.serviceId,
      startDate: toUtcSeriesDate(startDate.year(), startDate.month(), startDate.date()),
      until: toUtcSeriesDate(until.year(), until.month(), until.date()),
      slots: normalizeSeriesSlots(
        formValues.slots.map((slot) => ({
          weekday: slot.weekday,
          time: slot.time.format('HH:mm'),
          endTime: slot.endTime.format('HH:mm'),
        })),
      ),
      price: formValues.price ?? null,
      description: formValues.description?.trim() || null,
      status: formValues.status,
      isPaid: formValues.isPaid,
    };
  };
  const submit = async (formValues: TForm) => {
    setSaveError(undefined);
    try {
      if (recurring && !record) {
        if (previewState !== 'success' || !preview?.length) {
          setPreviewError('Сначала дождитесь успешного расчёта серии.');
          return;
        }
        await createSeries(seriesBody(formValues)).unwrap();
        message.success('Серия создана');
      } else {
        const startsAt = formValues.date
          .hour(formValues.startTime.hour())
          .minute(formValues.startTime.minute())
          .second(0);
        const endsAt = formValues.date
          .hour(formValues.endTime.hour())
          .minute(formValues.endTime.minute())
          .second(0);
        if (!endsAt.isAfter(startsAt)) {
          message.error('Окончание должно быть позже начала');
          return;
        }
        const body: TCreateRecord = {
          clientId: formValues.clientId,
          serviceId: formValues.serviceId,
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
          price: formValues.price ?? null,
          description: formValues.description?.trim() || null,
          status: formValues.status,
          isPaid: formValues.isPaid,
        };
        if (record?.seriesId && editScope !== 'single') {
          const result = await updateSeries({
            id: record.seriesId,
            scope: editScope as TSeriesScope,
            ...(editScope === 'following'
              ? { effectiveFrom: record.recurrenceOriginalStart ?? record.startsAt }
              : {}),
            body: {
              clientId: body.clientId,
              serviceId: body.serviceId,
              price: body.price,
              description: body.description,
            },
          }).unwrap();
          message.success(
            `Обновлено: ${result.affectedCount}. Пропущено защищённых: ${result.skippedCount}.`,
          );
        } else if (record) await updateRecord({ id: record.id, body }).unwrap();
        else await createRecord(body).unwrap();
        if (!(record?.seriesId && editScope !== 'single')) {
          message.success(record ? 'Запись сохранена' : 'Запись создана');
        }
      }
      navigate('/records');
    } catch (error) {
      setSaveError(
        isTimeConflict(error)
          ? 'На выбранную дату и время уже есть запись'
          : 'Не удалось сохранить запись. Все значения остались в форме.',
      );
    }
  };
  const removeRecord = async () => {
    if (!record) return;
    setDeleteError(undefined);
    try {
      if (record.seriesId && deleteScope !== 'single') {
        const result = await deleteSeries({
          id: record.seriesId,
          scope: deleteScope as TSeriesScope,
          ...(deleteScope === 'following'
            ? { effectiveFrom: record.recurrenceOriginalStart ?? record.startsAt }
            : {}),
        }).unwrap();
        message.success(
          `Удалено будущих: ${result.affectedCount}. Пропущено защищённых: ${result.skippedCount}.`,
        );
      } else {
        await deleteRecord(record.id).unwrap();
        message.success(isDoctor ? 'Приём удалён' : 'Запись удалена');
      }
      navigate('/records');
    } catch {
      setDeleteError('Не удалось удалить. Ничего не изменено.');
    }
  };
  useEffect(() => {
    if (
      !recurring ||
      record ||
      !values?.clientId ||
      !values.serviceId ||
      !values.seriesStart ||
      !values.seriesEnd ||
      !values.slots?.length
    )
      return;
    if (
      values.seriesEnd.isBefore(values.seriesStart, 'day') ||
      values.slots.some((slot) => !slot.time || !slot.endTime || !slot.endTime.isAfter(slot.time))
    ) {
      setPreviewState('idle');
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      setPreviewState('loading');
      setPreviewError(undefined);
      try {
        const result = await previewSeries(seriesBody(values)).unwrap();
        if (!active) return;
        if (result.length === 0) {
          setPreviewState('error');
          setPreviewError('По выбранным параметрам серия не содержит записей.');
          return;
        }
        setPreviewState('success');
      } catch {
        if (!active) return;
        setPreviewState('error');
        setPreviewError('Не удалось рассчитать серию. Проверьте данные или попробуйте позже.');
      }
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [previewSeries, record, recurring, values]);
  const toggleDay = (weekday: number) => {
    const current: TSlot[] = form.getFieldValue('slots') ?? [];
    if (current.some((slot) => slot.weekday === weekday)) {
      form.setFieldValue(
        'slots',
        current.filter((slot) => slot.weekday !== weekday),
      );
    } else {
      const start = dayjs().add(1, 'hour').startOf('hour');
      form.setFieldValue('slots', [
        ...current,
        { weekday, time: start, endTime: start.add(1, 'hour') },
      ]);
    }
    clearPreview();
  };
  const selectedClient = clients.find((item) => item.id === values?.clientId);
  const selectedService = services.find((item) => item.id === values?.serviceId);
  const saving = creating || updating || seriesCreating || seriesUpdating;
  const scopeImpact = record
    ? getSeriesScopeImpact(records, record, { scope: editScope })
    : { affected: 0, skipped: 0 };
  const deleteImpact = record
    ? getSeriesScopeImpact(records, record, { scope: deleteScope })
    : { affected: 0, skipped: 0 };
  if (recordId && recordsLoading) return <Skeleton active />;
  if (recordId && !record) return <Empty description="Запись не найдена" />;
  return (
    <div
      className={cn('RecordEditorPage', {
        'RecordEditorPage--doctor': isDoctor,
        'RecordEditorPage--recurring': recurring,
      })}
    >
      <header className={cn('RecordEditorPage__mobile-head')}>
        <Button type="text" icon={<LeftOutlined />} onClick={() => navigate('/records')} />
        <strong>{record ? 'Редактирование' : isDoctor ? 'Новый приём' : 'Новая запись'}</strong>
        <span />
      </header>
      <div className={cn('RecordEditorPage__head')}>
        <small>
          Записи / {record ? 'Редактирование' : isDoctor ? 'Новый приём' : 'Новая запись'}
        </small>
        <h1>
          {record
            ? `Редактирование ${isDoctor ? 'приёма' : 'записи'}`
            : isDoctor
              ? 'Новый приём'
              : 'Новая запись'}
        </h1>
        <p>
          {isDoctor
            ? 'Создайте разовый приём или повторяющееся расписание'
            : 'Создайте одно занятие или расписание на месяц'}
        </p>
      </div>
      {!record && (
        <div className={cn('RecordEditorPage__modes')}>
          <button
            type="button"
            className={cn({ 'RecordEditorPage__mode--active': !recurring })}
            onClick={() => {
              setRecurring(false);
              clearPreview();
            }}
          >
            {isDoctor ? 'Разовый приём' : 'Разовое занятие'}
          </button>
          <button
            type="button"
            className={cn({ 'RecordEditorPage__mode--active': recurring })}
            onClick={() => {
              setRecurring(true);
              clearPreview();
            }}
          >
            {isDoctor ? 'Повторяющиеся приёмы' : 'Серия занятий'}
          </button>
        </div>
      )}
      <div className={cn('RecordEditorPage__layout')}>
        <Form<TForm>
          className={cn('RecordEditorPage__form')}
          form={form}
          layout="vertical"
          onFinish={submit}
          onValuesChange={() => recurring && clearPreview()}
        >
          <section>
            <h2>{isDoctor ? 'Пациент и услуга' : 'Клиент и услуга'}</h2>
            <Form.Item
              name="clientId"
              label={isDoctor ? 'Пациент' : 'Клиент'}
              rules={[{ required: true }]}
            >
              <Select
                loading={clientsLoading}
                showSearch
                optionFilterProp="label"
                options={clients.map((client) => ({
                  value: client.id,
                  label: getClientName(client),
                }))}
              />
            </Form.Item>
            <Form.Item
              name="serviceId"
              label={isDoctor ? 'Медицинская услуга' : 'Предмет / услуга'}
              rules={[{ required: true }]}
            >
              <Select
                loading={servicesLoading}
                onChange={changeService}
                options={activeServices.map((service) => ({
                  value: service.id,
                  label: service.name,
                }))}
              />
            </Form.Item>
          </section>
          {record?.seriesId && (
            <section>
              <h2>Область изменения</h2>
              <Radio.Group value={editScope} onChange={(event) => setEditScope(event.target.value)}>
                <div className={cn('RecordEditorPage__scope')}>
                  <Radio value="single">Только эту запись</Radio>
                  <Radio value="following">Эту и следующие</Radio>
                  <Radio value="all">Всю серию</Radio>
                </div>
              </Radio.Group>
              {editScope !== 'single' && (
                <Alert
                  type="warning"
                  showIcon
                  message={`Будут изменены ${scopeImpact.affected} будущих записей. Проведённые и оплаченные (${scopeImpact.skipped}) останутся без изменений.`}
                />
              )}
            </section>
          )}
          {recurring && !record ? (
            <section>
              <h2>Повторение</h2>
              <span className={cn('RecordEditorPage__label')}>Дни недели</span>
              <div className={cn('RecordEditorPage__days')}>
                {weekdays.map((day) => (
                  <button
                    type="button"
                    key={day.value}
                    className={cn({ 'RecordEditorPage__day--active': selectedDays.has(day.value) })}
                    onClick={() => toggleDay(day.value)}
                  >
                    {day.short}
                  </button>
                ))}
              </div>
              <div className={cn('RecordEditorPage__two')}>
                <Form.Item name="seriesStart" label="Начало периода" rules={[{ required: true }]}>
                  <DatePicker format="DD.MM.YYYY" disabled={editScope !== 'single'} />
                </Form.Item>
                <Form.Item name="seriesEnd" label="Конец периода" rules={[{ required: true }]}>
                  <DatePicker format="DD.MM.YYYY" />
                </Form.Item>
              </div>
              <Form.List name="slots">
                {(fields, { add, remove }) => (
                  <>
                    <span className={cn('RecordEditorPage__label')}>
                      {isDoctor ? 'Время приёмов' : 'Время занятий'}
                    </span>
                    <div className={cn('RecordEditorPage__slots')}>
                      {fields.map((field) => (
                        <div key={field.key}>
                          <Form.Item {...field} name={[field.name, 'weekday']} hidden>
                            <InputNumber />
                          </Form.Item>
                          <b>
                            {
                              weekdays.find((day) => day.value === slots[field.name]?.weekday)
                                ?.short
                            }
                          </b>
                          <Form.Item
                            {...field}
                            name={[field.name, 'time']}
                            rules={[{ required: true }]}
                          >
                            <TimePicker format="HH:mm" />
                          </Form.Item>
                          <span>—</span>
                          <Form.Item
                            {...field}
                            name={[field.name, 'endTime']}
                            rules={[{ required: true }]}
                          >
                            <TimePicker format="HH:mm" />
                          </Form.Item>
                          <Button icon={<DeleteOutlined />} onClick={() => remove(field.name)} />
                        </div>
                      ))}
                    </div>
                    <Button
                      type="dashed"
                      icon={<PlusOutlined />}
                      onClick={() => {
                        const start = dayjs().add(1, 'hour').startOf('hour');
                        add({
                          weekday: [...selectedDays][0] ?? 1,
                          time: start,
                          endTime: start.add(1, 'hour'),
                        });
                      }}
                      block
                    >
                      {isDoctor
                        ? 'Добавить ещё время приёма'
                        : 'Добавить ещё время на выбранный день'}
                    </Button>
                  </>
                )}
              </Form.List>
            </section>
          ) : (
            <section>
              <h2>Дата и время</h2>
              <div className={cn('RecordEditorPage__three')}>
                <Form.Item name="date" label="Дата" rules={[{ required: true }]}>
                  <DatePicker format="DD.MM.YYYY" disabled={editScope !== 'single'} />
                </Form.Item>
                <Form.Item name="startTime" label="Начало" rules={[{ required: true }]}>
                  <TimePicker format="HH:mm" disabled={editScope !== 'single'} />
                </Form.Item>
                <Form.Item name="endTime" label="Окончание" rules={[{ required: true }]}>
                  <TimePicker format="HH:mm" disabled={editScope !== 'single'} />
                </Form.Item>
              </div>
            </section>
          )}
          <section>
            {!recurring && <h2>{isDoctor ? 'Детали приёма' : 'Стоимость и состояние'}</h2>}
            <div className={cn('RecordEditorPage__two')}>
              <Form.Item name="price" label={isDoctor ? 'Стоимость, ₽' : 'Стоимость занятия, ₽'}>
                <InputNumber min={0} />
              </Form.Item>
              <Form.Item
                className={cn('RecordEditorPage__status')}
                name="status"
                label="Статус"
                rules={[{ required: true }]}
              >
                <Select
                  disabled={Boolean(record?.seriesId && editScope !== 'single')}
                  options={[
                    { value: RecordStatus.Pending, label: 'Ожидает' },
                    { value: RecordStatus.Processed, label: 'Проведено' },
                    { value: RecordStatus.Canceled, label: 'Отменено' },
                  ]}
                />
              </Form.Item>
            </div>
            <Form.Item
              className={cn('RecordEditorPage__payment')}
              name="isPaid"
              valuePropName="checked"
            >
              <Checkbox disabled={Boolean(record?.seriesId && editScope !== 'single')}>
                Оплата получена
              </Checkbox>
            </Form.Item>
          </section>
          {(!recurring || isDoctor) && (
            <Form.Item
              className={cn('RecordEditorPage__description')}
              name="description"
              label={isDoctor ? 'Описание (необязательно)' : 'Комментарий'}
            >
              <Input.TextArea autoSize={{ minRows: 3, maxRows: 5 }} />
            </Form.Item>
          )}
          {recurring && previewError && <Alert type="error" showIcon message={previewError} />}
          {saveError && <Alert type="error" showIcon message={saveError} />}
          <div className={cn('RecordEditorPage__actions')}>
            {record && (
              <Button
                className={cn('RecordEditorPage__delete-trigger')}
                danger
                icon={<DeleteOutlined />}
                onClick={() => setDeleteOpen(true)}
              >
                Удалить
              </Button>
            )}
            <Button className={cn('RecordEditorPage__cancel')} onClick={() => navigate('/records')}>
              Отмена
            </Button>
            <Button
              className={cn('RecordEditorPage__submit')}
              type="primary"
              htmlType="submit"
              loading={saving}
              disabled={recurring && (previewState !== 'success' || !preview?.length)}
            >
              {record
                ? 'Сохранить'
                : recurring
                  ? 'Создать серию'
                  : isDoctor
                    ? 'Создать приём'
                    : 'Создать запись'}
            </Button>
          </div>
        </Form>
        <aside className={cn('RecordEditorPage__summary')}>
          {recurring ? (
            <>
              <span>Будет создано</span>
              <strong>{getSeriesPreviewSummary(previewState, preview?.length, isDoctor)}</strong>
              <p>
                {selectedClient
                  ? getClientName(selectedClient)
                  : `Выберите ${isDoctor ? 'пациента' : 'клиента'}`}
              </p>
            </>
          ) : (
            <>
              <h3>{isDoctor ? 'Новый приём' : 'Новая запись'}</h3>
              <b>
                {selectedClient
                  ? getClientName(selectedClient)
                  : `Выберите ${isDoctor ? 'пациента' : 'клиента'}`}
              </b>
            </>
          )}
          <p>{selectedService?.name ?? 'Выберите услугу'}</p>
          <hr />
          {recurring ? (
            <>
              <p>
                {values?.seriesStart && values?.seriesEnd
                  ? `${values.seriesStart.format('D MMM')} — ${values.seriesEnd.format('D MMM')}`
                  : 'Укажите период'}
              </p>
              <p>
                {[...selectedDays]
                  .map((day) => weekdays.find((item) => item.value === day)?.short)
                  .join(', ')}
              </p>
            </>
          ) : (
            <p>
              {values?.date && values?.startTime && values?.endTime
                ? `${values.date.format('D MMMM')} · ${values.startTime.format('HH:mm')}–${values.endTime.format('HH:mm')}`
                : 'Укажите дату и время'}
            </p>
          )}
          <p>
            {values?.price == null
              ? 'Стоимость не указана'
              : recurring
                ? `${values.price.toLocaleString('ru-RU')} ₽ / ${isDoctor ? 'приём' : 'занятие'}`
                : `${values.price.toLocaleString('ru-RU')} ₽ · ${values.isPaid ? 'оплата получена' : 'оплата не отмечена'}`}
          </p>
          <small>Отдельные события можно изменить после создания.</small>
        </aside>
      </div>
      <Modal
        className={cn('RecordEditorPage__delete-modal')}
        open={deleteOpen}
        title={isDoctor ? 'Удалить приём?' : 'Удалить запись?'}
        footer={null}
        onCancel={() => setDeleteOpen(false)}
      >
        <div className={cn('RecordEditorPage__delete-dialog')}>
          {record?.seriesId && (
            <Radio.Group
              value={deleteScope}
              onChange={(event) => setDeleteScope(event.target.value)}
            >
              <div className={cn('RecordEditorPage__scope')}>
                <Radio value="single">Только эту</Radio>
                <Radio value="following">Эту и следующие</Radio>
                <Radio value="all">Всю серию</Radio>
              </div>
            </Radio.Group>
          )}
          {record?.seriesId && deleteScope !== 'single' && (
            <Alert
              type="warning"
              showIcon
              message={`Будут удалены ${deleteImpact.affected} будущих записей. Проведённые и оплаченные (${deleteImpact.skipped}) защищены.`}
            />
          )}
          {!record?.seriesId && <Alert type="warning" showIcon message="Действие необратимо." />}
          {deleteError && <Alert type="error" showIcon message={deleteError} />}
          <div className={cn('RecordEditorPage__delete-actions')}>
            <Button onClick={() => setDeleteOpen(false)}>Отмена</Button>
            <Button
              danger
              type="primary"
              loading={deletingRecord || deletingSeries}
              onClick={removeRecord}
            >
              Удалить выбранное
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
