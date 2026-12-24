import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Checkbox,
  DatePicker,
  Drawer,
  Form,
  Input,
  InputNumber,
  List,
  message,
  Select,
  TimePicker,
  Typography,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useEffect } from 'react';

import { clientsApi, getClientName } from '@/entities/clients';
import {
  normalizeSeriesSlots,
  recordsApi,
  RecordStatus,
  TCreateRecord,
  TCreateRecordSeries,
  toUtcSeriesDate,
  TRecord,
} from '@/entities/records';
import { serviceApi } from '@/entities/services';
import { Role, useUser } from '@/entities/user';
import { useDeviceDetect } from '@/shared/hooks';

import { isTimeConflict } from '../../lib/record-view';
import styles from './index.module.scss';

type TSeriesSlotForm = { weekday: number; time: Dayjs; endTime?: Dayjs };

type TRecordForm = {
  clientId: number;
  serviceId: number;
  date?: Dayjs;
  startTime?: Dayjs;
  endTime?: Dayjs;
  seriesRange?: [Dayjs, Dayjs];
  slots?: TSeriesSlotForm[];
  price?: number | null;
  description?: string;
  status: RecordStatus;
  isPaid: boolean;
  recurring?: boolean;
};

type TRecordModalProps = {
  open: boolean;
  record?: TRecord | null;
  onClose: () => void;
};

const getIsoWeekday = (date: Dayjs) => (date.day() === 0 ? 7 : date.day());
const getInitialValues = (): Partial<TRecordForm> => ({
  status: RecordStatus.Pending,
  isPaid: false,
  recurring: false,
  date: dayjs().startOf('day'),
  startTime: dayjs().add(1, 'hour').startOf('hour'),
  endTime: dayjs().add(2, 'hour').startOf('hour'),
  seriesRange: [dayjs().startOf('day'), dayjs().add(1, 'month').startOf('day')],
  slots: [
    {
      weekday: getIsoWeekday(dayjs()),
      time: dayjs().add(1, 'hour').startOf('hour'),
      endTime: dayjs().add(2, 'hour').startOf('hour'),
    },
  ],
});

const weekdayOptions = [
  { value: 1, label: 'Понедельник' },
  { value: 2, label: 'Вторник' },
  { value: 3, label: 'Среда' },
  { value: 4, label: 'Четверг' },
  { value: 5, label: 'Пятница' },
  { value: 6, label: 'Суббота' },
  { value: 7, label: 'Воскресенье' },
];

export const RecordModal = ({ open, record, onClose }: TRecordModalProps) => {
  const { isMobile } = useDeviceDetect();
  const [form] = Form.useForm<TRecordForm>();
  const { data: clients, isLoading: isClientsLoading } = clientsApi.useGetClientsQuery();
  const { data: services, isLoading: isServicesLoading } = serviceApi.useGetServicesQuery();
  const [createRecord, { isLoading: isCreating }] = recordsApi.useCreateRecordMutation();
  const [updateRecord, { isLoading: isUpdating }] = recordsApi.useUpdateRecordMutation();
  const [createSeries, { isLoading: isSeriesCreating }] =
    recordsApi.useCreateRecordSeriesMutation();
  const [previewSeries, { data: preview, isLoading: isPreviewLoading, reset: resetPreview }] =
    recordsApi.usePreviewRecordSeriesMutation();
  const recurring = Form.useWatch('recurring', form);
  const watchedClientId = Form.useWatch('clientId', form);
  const watchedServiceId = Form.useWatch('serviceId', form);
  const watchedDate = Form.useWatch('date', form);
  const watchedStartTime = Form.useWatch('startTime', form);
  const watchedEndTime = Form.useWatch('endTime', form);
  const watchedSeriesRange = Form.useWatch('seriesRange', form);
  const watchedPrice = Form.useWatch('price', form);
  const { user } = useUser();
  const isDoctor = user?.role === Role.Doctor;

  useEffect(() => {
    if (!open) return;

    if (record) {
      form.setFieldsValue({
        clientId: record.clientId,
        serviceId: record.serviceId,
        date: dayjs(record.startsAt),
        startTime: dayjs(record.startsAt),
        endTime: dayjs(record.endsAt),
        price: record.price,
        description: record.description ?? undefined,
        status: record.status,
        isPaid: record.isPaid,
        recurring: false,
      });
    } else {
      form.setFieldsValue(getInitialValues());
    }
  }, [form, open, record]);

  const handleClose = () => {
    form.resetFields();
    resetPreview();
    onClose();
  };

  const handleServiceChange = (serviceId: number) => {
    const service = services?.find(({ id }) => id === serviceId);
    const start = form.getFieldValue('startTime') ?? dayjs().add(1, 'hour').startOf('hour');

    if (service) {
      form.setFieldsValue({
        price: service.defaultPrice,
        startTime: start,
        endTime: start.add(service.duration, 'minute'),
      });
    }
    resetPreview();
  };

  const getSeriesBody = (values: TRecordForm): TCreateRecordSeries => {
    const [startDate, until] = values.seriesRange!;

    return {
      clientId: values.clientId,
      serviceId: values.serviceId,
      startDate: toUtcSeriesDate(startDate.year(), startDate.month(), startDate.date()),
      until: toUtcSeriesDate(until.year(), until.month(), until.date()),
      slots: normalizeSeriesSlots(
        (values.slots ?? []).map(({ weekday, time, endTime }) => ({
          weekday,
          time: time.format('HH:mm'),
          endTime: endTime?.format('HH:mm'),
        })),
      ),
      price: values.price ?? null,
      description: values.description?.trim() || null,
    };
  };

  const handlePreview = async () => {
    try {
      await form.validateFields(['clientId', 'serviceId', 'seriesRange', 'slots']);
      await previewSeries(getSeriesBody(form.getFieldsValue())).unwrap();
    } catch {
      message.error('Проверьте параметры серии');
    }
  };

  const handleSubmit = async (values: TRecordForm) => {
    try {
      if (!record && values.recurring) {
        const occurrences = await previewSeries(getSeriesBody(values)).unwrap();
        if (!occurrences.length) {
          message.error(`В выбранном диапазоне нет ${isDoctor ? 'приёмов' : 'записей'}`);
          return;
        }
        await createSeries(getSeriesBody(values)).unwrap();
        message.success(`Серия создана: ${occurrences.length} ${isDoctor ? 'приёмов' : 'записей'}`);
      } else {
        const date = values.date!;
        const start = values.startTime!;
        const end = values.endTime!;
        const startsAt = date.hour(start.hour()).minute(start.minute()).second(0);
        const endsAt = date.hour(end.hour()).minute(end.minute()).second(0);
        const body: TCreateRecord = {
          clientId: values.clientId,
          serviceId: values.serviceId,
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
          price: values.price ?? null,
          description: values.description?.trim() || null,
          status: values.status,
          isPaid: values.isPaid,
        };

        if (record) {
          await updateRecord({ id: record.id, body }).unwrap();
          message.success(isDoctor ? 'Приём обновлён' : 'Запись обновлена');
        } else {
          await createRecord(body).unwrap();
          message.success(isDoctor ? 'Приём создан' : 'Запись создана');
        }
      }

      handleClose();
    } catch (error) {
      if (isTimeConflict(error)) {
        message.error('На выбранную дату и время уже есть запись');
        return;
      }
      message.error(isDoctor ? 'Не удалось сохранить приём' : 'Не удалось сохранить запись');
    }
  };

  const activeServices = services?.filter(({ isActive }) => isActive) ?? [];
  const isSaving = isCreating || isUpdating || isSeriesCreating;
  const selectedClient = clients?.find(({ id }) => id === watchedClientId);
  const selectedService = activeServices.find(({ id }) => id === watchedServiceId);

  return (
    <Drawer
      width={isMobile ? '100%' : 980}
      open={open}
      title={
        record
          ? `Редактирование ${isDoctor ? 'приёма' : 'записи'}`
          : isDoctor
            ? 'Новый приём'
            : 'Новая запись'
      }
      onClose={handleClose}
      destroyOnHidden
      footer={
        <div className={styles.actions}>
          <Button onClick={handleClose}>Отмена</Button>
          <Button type="primary" onClick={() => form.submit()} loading={isSaving}>
            {record
              ? 'Сохранить'
              : recurring
                ? 'Создать серию'
                : isDoctor
                  ? 'Создать приём'
                  : 'Создать запись'}
          </Button>
        </div>
      }
    >
      <div className={styles.layout}>
        <Form<TRecordForm>
          className={styles.form}
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={getInitialValues()}
          onValuesChange={(_, values) => values.recurring && resetPreview()}
        >
          <section className={styles.section}>
            <h3>{isDoctor ? 'Пациент и услуга' : 'Клиент и услуга'}</h3>
            <div className={styles.fields}>
              <Form.Item
                name="clientId"
                label={isDoctor ? 'Пациент' : 'Клиент'}
                rules={[
                  { required: true, message: `Выберите ${isDoctor ? 'пациента' : 'клиента'}` },
                ]}
              >
                <Select
                  loading={isClientsLoading}
                  showSearch
                  optionFilterProp="label"
                  options={clients?.map((client) => ({
                    value: client.id,
                    label: getClientName(client),
                  }))}
                />
              </Form.Item>
              <Form.Item
                name="serviceId"
                label="Услуга"
                rules={[{ required: true, message: 'Выберите услугу' }]}
              >
                <Select
                  loading={isServicesLoading}
                  onChange={handleServiceChange}
                  options={activeServices.map((service) => ({
                    value: service.id,
                    label: service.name,
                  }))}
                />
              </Form.Item>
            </div>
          </section>
          <section className={styles.section}>
            <h3>Расписание</h3>
            {!record && (
              <>
                <Form.Item name="recurring" hidden valuePropName="checked">
                  <Checkbox />
                </Form.Item>
                <div className={styles.modes}>
                  <Button
                    aria-pressed={!recurring}
                    onClick={() => {
                      form.setFieldValue('recurring', false);
                      resetPreview();
                    }}
                  >
                    {isDoctor ? 'Разовый приём' : 'Разовое занятие'}
                  </Button>
                  <Button
                    aria-pressed={!!recurring}
                    onClick={() => {
                      form.setFieldValue('recurring', true);
                      resetPreview();
                    }}
                  >
                    {isDoctor ? 'Повторяющиеся приёмы' : 'Серия занятий'}
                  </Button>
                </div>
              </>
            )}
            {recurring && !record ? (
              <>
                <Form.Item
                  name="seriesRange"
                  label="Период серии"
                  rules={[{ required: true, message: 'Укажите период' }]}
                >
                  <DatePicker.RangePicker format="DD.MM.YYYY" style={{ width: '100%' }} />
                </Form.Item>
                <Form.List
                  name="slots"
                  rules={[
                    {
                      validator: async (_, slots) =>
                        slots?.length
                          ? Promise.resolve()
                          : Promise.reject(new Error('Добавьте хотя бы одно время')),
                    },
                  ]}
                >
                  {(fields, { add, remove }, { errors }) => (
                    <Form.Item label="Дни и время">
                      {fields.map((field) => (
                        <div key={field.key} className={styles.slot}>
                          <Form.Item
                            {...field}
                            name={[field.name, 'weekday']}
                            rules={[{ required: true }]}
                          >
                            <Select options={weekdayOptions} />
                          </Form.Item>
                          <Form.Item
                            {...field}
                            name={[field.name, 'time']}
                            rules={[{ required: true }]}
                          >
                            <TimePicker format="HH:mm" minuteStep={5} />
                          </Form.Item>
                          <span>—</span>
                          <Form.Item {...field} name={[field.name, 'endTime']}>
                            <TimePicker format="HH:mm" minuteStep={5} />
                          </Form.Item>
                          <Button
                            aria-label="Удалить время"
                            icon={<DeleteOutlined />}
                            onClick={() => remove(field.name)}
                            disabled={fields.length === 1}
                          />
                        </div>
                      ))}
                      <Button type="dashed" icon={<PlusOutlined />} onClick={() => add()} block>
                        Добавить время
                      </Button>
                      <Form.ErrorList errors={errors} />
                    </Form.Item>
                  )}
                </Form.List>
              </>
            ) : (
              <>
                <Form.Item name="date" label="Дата" rules={[{ required: true }]}>
                  <DatePicker format="DD.MM.YYYY" style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item name="startTime" label="Начало" rules={[{ required: true }]}>
                  <TimePicker format="HH:mm" style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item name="endTime" label="Окончание" rules={[{ required: true }]}>
                  <TimePicker format="HH:mm" style={{ width: '100%' }} />
                </Form.Item>
              </>
            )}
          </section>
          <section className={styles.section}>
            <h3>Стоимость и детали</h3>
            <Form.Item name="price" label="Стоимость">
              <InputNumber min={0} precision={0} style={{ width: '100%' }} addonAfter="₽" />
            </Form.Item>
            {!recurring && (
              <>
                <Form.Item name="status" label="Статус" rules={[{ required: true }]}>
                  <Select
                    options={[
                      { value: RecordStatus.Pending, label: 'Ожидает' },
                      { value: RecordStatus.Processed, label: 'Проведено' },
                      { value: RecordStatus.Canceled, label: 'Отменена' },
                    ]}
                  />
                </Form.Item>
                <Form.Item name="isPaid" valuePropName="checked">
                  <Checkbox>Оплата получена</Checkbox>
                </Form.Item>
              </>
            )}
            <Form.Item name="description" label="Комментарий">
              <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} maxLength={500} />
            </Form.Item>
          </section>
          {recurring && !record && (
            <>
              <Button onClick={handlePreview} loading={isPreviewLoading} block>
                Предпросмотр серии
              </Button>
              {preview && (
                <div style={{ marginTop: 12 }}>
                  <Typography.Text strong>
                    Будет создано {isDoctor ? 'приёмов' : 'записей'}: {preview.length}
                  </Typography.Text>
                  <List
                    size="small"
                    dataSource={preview.slice(0, 5)}
                    renderItem={(item) => (
                      <List.Item>
                        {dayjs(item.startsAt).format('DD.MM.YYYY HH:mm')}–
                        {dayjs(item.endsAt).format('HH:mm')}
                      </List.Item>
                    )}
                  />
                  {preview.length > 5 && (
                    <Typography.Text type="secondary">И ещё {preview.length - 5}</Typography.Text>
                  )}
                </div>
              )}
            </>
          )}
        </Form>
        <aside className={styles.summary}>
          <span>{recurring ? 'Будет создано' : isDoctor ? 'Новый приём' : 'Новая запись'}</span>
          {preview && recurring && (
            <strong>
              {preview.length} {isDoctor ? 'приёмов' : 'занятий'}
            </strong>
          )}
          <h3>
            {selectedClient
              ? getClientName(selectedClient)
              : `Выберите ${isDoctor ? 'пациента' : 'клиента'}`}
          </h3>
          <p>{selectedService?.name ?? 'Выберите услугу'}</p>
          <hr />
          <p>
            {recurring
              ? watchedSeriesRange?.map((date) => date.format('D MMM')).join(' — ')
              : watchedDate && watchedStartTime && watchedEndTime
                ? `${watchedDate.format('D MMMM')} · ${watchedStartTime.format('HH:mm')}–${watchedEndTime.format('HH:mm')}`
                : 'Укажите дату и время'}
          </p>
          <p>
            {watchedPrice == null
              ? 'Стоимость не указана'
              : `${watchedPrice.toLocaleString('ru-RU')} ₽`}
          </p>
          <small>Запись можно будет изменить после создания.</small>
        </aside>
      </div>
    </Drawer>
  );
};
