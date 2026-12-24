import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Segmented,
  Select,
  Skeleton,
  Switch,
} from 'antd';
import classNames from 'classnames/bind';
import { useEffect, useMemo, useState } from 'react';

import { serviceApi, TService } from '@/entities/services';
import { subjectApi } from '@/entities/subjects';
import type { TSubjectResponse } from '@/entities/subjects/lib/types';
import { Role, useUser } from '@/entities/user';
import { useDeviceDetect } from '@/shared/hooks/useDeviceDetect';
import { ENDPOINT_URL } from '@/shared/lib';

import styles from './index.module.scss';
import { getServicesForView, TServiceView } from './service-view';

type TServiceForm = {
  title: string;
  category?: string;
  subjectId?: number | null;
  defaultPrice?: number | null;
  duration: number;
  isActive: boolean;
};

type TSubjectForm = { name: string };
type TMobileView = 'list' | 'service' | 'subject';

const durationOptions = [30, 45, 60, 90, 120].map((value) => ({
  value,
  label: `${value} минут`,
}));

const extendedSubjectApi = subjectApi.injectEndpoints({
  endpoints: (build) => ({
    updateSubject: build.mutation<void, { id: number; name: string }>({
      query: ({ id, name }) => ({
        url: `${ENDPOINT_URL}/subjects/${id}`,
        method: 'PATCH',
        body: { name },
      }),
      invalidatesTags: ['subjects'],
    }),
  }),
});

const cn = classNames.bind(styles);
const getServiceMeta = (service: TService) => service.subject?.name ?? service.category ?? '';
const getServiceTitle = (service: TService, isTeacher: boolean) => {
  const meta = getServiceMeta(service);
  return isTeacher && meta ? `${meta} · ${service.name}` : service.name;
};

export const ServicesPage = () => {
  const [serviceForm] = Form.useForm<TServiceForm>();
  const serviceSubjectId = Form.useWatch('subjectId', serviceForm);
  const [subjectForm] = Form.useForm<TSubjectForm>();
  const { user } = useUser();
  const { isMobile } = useDeviceDetect();
  const isTeacher = user?.role === Role.Teacher;

  const { data: services, isLoading, isError, refetch } = serviceApi.useGetServicesQuery();
  const { data: subjects, isLoading: isSubjectsLoading } = subjectApi.useGetSubjectsQuery(
    undefined,
    { skip: !isTeacher },
  );
  const [createService, { isLoading: isCreating }] = serviceApi.useCreateServiceMutation();
  const [updateService, { isLoading: isUpdating }] = serviceApi.useUpdateServiceMutation();
  const [deleteService, { isLoading: isDeleting }] = serviceApi.useDeleteServiceMutation();
  const [createSubject, { isLoading: isCreatingSubject }] = subjectApi.useCreateSubjectMutation();
  const [updateSubject, { isLoading: isUpdatingSubject }] =
    extendedSubjectApi.useUpdateSubjectMutation();
  const [deleteSubject, { isLoading: isDeletingSubject }] = subjectApi.useDeleteSubjectMutation();

  const [selectedService, setSelectedService] = useState<TService | null>();
  const [selectedSubject, setSelectedSubject] = useState<TSubjectResponse | null>(null);
  const [subjectOpen, setSubjectOpen] = useState(false);
  const [mobileView, setMobileView] = useState<TMobileView>('list');
  const [subjectReturnView, setSubjectReturnView] = useState<TMobileView>('list');
  const [serviceView, setServiceView] = useState<TServiceView>('active');
  const [serviceError, setServiceError] = useState<string>();

  const activeServices = useMemo(() => getServicesForView(services ?? [], 'active'), [services]);
  const inactiveServices = useMemo(
    () => getServicesForView(services ?? [], 'inactive'),
    [services],
  );
  const visibleServices = useMemo(
    () => (serviceView === 'active' ? activeServices : inactiveServices),
    [activeServices, inactiveServices, serviceView],
  );

  useEffect(() => {
    if (isMobile || selectedService !== undefined || !visibleServices.length) return;
    const first = visibleServices[0];
    setSelectedService(first);
    serviceForm.setFieldsValue({
      title: first.name,
      category: first.category ?? undefined,
      subjectId: first.subjectId,
      defaultPrice: first.defaultPrice,
      duration: first.duration,
      isActive: first.isActive,
    });
  }, [isMobile, selectedService, serviceForm, visibleServices]);

  const fillServiceForm = (service: TService | null) => {
    serviceForm.resetFields();
    if (service) {
      serviceForm.setFieldsValue({
        title: service.name,
        category: service.category ?? undefined,
        subjectId: service.subjectId,
        defaultPrice: service.defaultPrice,
        duration: service.duration,
        isActive: service.isActive,
      });
      return;
    }
    serviceForm.setFieldsValue({
      subjectId: isTeacher ? subjects?.[0]?.id : undefined,
      duration: 60,
      isActive: true,
    });
  };

  const selectService = (service: TService) => {
    setSelectedService(service);
    fillServiceForm(service);
  };

  const openNewService = () => {
    setSelectedService(null);
    fillServiceForm(null);
    if (isMobile) setMobileView('service');
  };

  const openService = (service: TService) => {
    selectService(service);
    if (isMobile) setMobileView('service');
  };

  const closeService = () => {
    if (isMobile) {
      setMobileView('list');
      return;
    }
    if (visibleServices.length) selectService(visibleServices[0]);
  };

  const saveService = async (values: TServiceForm) => {
    setServiceError(undefined);
    const body = {
      name: values.title.trim(),
      category: isTeacher ? null : values.category?.trim() || null,
      subjectId: isTeacher ? (values.subjectId ?? null) : null,
      defaultPrice: values.defaultPrice ?? null,
      duration: values.duration,
      isActive: values.isActive,
    };

    try {
      if (selectedService) {
        await updateService({ id: selectedService.id, body }).unwrap();
        message.success('Услуга сохранена');
      } else {
        await createService(body).unwrap();
        message.success('Услуга добавлена');
      }
      if (isMobile) setMobileView('list');
    } catch {
      setServiceError('Не удалось сохранить услугу. Проверьте соединение и повторите.');
    }
  };

  const removeService = async () => {
    if (!selectedService) return;
    try {
      await deleteService(selectedService.id).unwrap();
      setSelectedService(undefined);
      serviceForm.resetFields();
      if (isMobile) setMobileView('list');
      setServiceView('inactive');
      message.success('Услуга выключена. Старые записи сохранены.');
    } catch {
      setServiceError('Не удалось выключить услугу. Попробуйте ещё раз.');
    }
  };
  const reactivateService = async () => {
    if (!selectedService) return;
    setServiceError(undefined);
    try {
      await updateService({ id: selectedService.id, body: { isActive: true } }).unwrap();
      setSelectedService(undefined);
      setServiceView('active');
      if (isMobile) setMobileView('list');
      message.success('Услуга снова активна');
    } catch {
      setServiceError('Не удалось включить услугу. Попробуйте ещё раз.');
    }
  };

  const openSubject = (subject: TSubjectResponse | null, returnView: TMobileView = 'list') => {
    setSelectedSubject(subject);
    subjectForm.setFieldsValue({ name: subject?.name ?? '' });
    setSubjectReturnView(returnView);
    if (isMobile) setMobileView('subject');
    else setSubjectOpen(true);
  };

  const closeSubject = () => {
    subjectForm.resetFields();
    setSelectedSubject(null);
    if (isMobile) setMobileView(subjectReturnView);
    else setSubjectOpen(false);
  };

  const saveSubject = async ({ name }: TSubjectForm) => {
    try {
      if (selectedSubject) {
        await updateSubject({ id: selectedSubject.id, name: name.trim() }).unwrap();
        message.success('Предмет сохранён');
      } else {
        await createSubject({ name: name.trim() }).unwrap();
        message.success('Предмет добавлен');
      }
      closeSubject();
    } catch {
      message.error('Не удалось сохранить предмет');
    }
  };

  const removeSubject = async () => {
    if (!selectedSubject) return;
    try {
      await deleteSubject(selectedSubject.id).unwrap();
      message.success('Предмет удалён');
      closeSubject();
    } catch {
      message.error('Не удалось удалить предмет. Возможно, он используется.');
    }
  };

  const serviceEditor = (
    <Form<TServiceForm>
      className={cn('ServicesPage__form')}
      form={serviceForm}
      layout="vertical"
      onFinish={saveService}
    >
      <div className={cn('ServicesPage__formHeading')}>
        <h2>
          {isMobile
            ? isTeacher
              ? 'Услуга для занятий'
              : 'Медицинская услуга'
            : selectedService
              ? 'Редактирование услуги'
              : 'Новая услуга'}
        </h2>
        <p>
          {isTeacher
            ? isMobile
              ? 'Будет доступна в форме новой записи.'
              : 'Значения подставляются автоматически, но меняются в конкретном занятии.'
            : isMobile
              ? 'Будет доступна при создании приёма.'
              : 'Изменения не затронут уже завершённые приёмы.'}
        </p>
      </div>
      {serviceError && <Alert showIcon type="error" message={serviceError} />}
      <Form.Item
        name="title"
        label="Название"
        rules={[{ required: true, whitespace: true, message: 'Введите название' }]}
      >
        <Input
          placeholder={
            isTeacher ? 'Например, Подготовка к ЕГЭ' : 'Например, Первичная консультация'
          }
        />
      </Form.Item>
      {isTeacher ? (
        <>
          <Form.Item
            name="subjectId"
            label="Предмет"
            rules={[{ required: true, message: 'Выберите предмет' }]}
          >
            <Select
              loading={isSubjectsLoading}
              placeholder="Выберите предмет"
              options={(subjects ?? []).map(({ id, name }) => ({ value: id, label: name }))}
            />
          </Form.Item>
          <div className={cn('ServicesPage__subjectActions')}>
            <Button
              type="link"
              icon={<PlusOutlined />}
              onClick={() => openSubject(null, 'service')}
            >
              Новый предмет
            </Button>
            <Button
              type="link"
              icon={<EditOutlined />}
              disabled={!serviceSubjectId}
              onClick={() => {
                const subject = subjects?.find(({ id }) => id === serviceSubjectId);
                if (subject) openSubject(subject, 'service');
              }}
            >
              Изменить предмет
            </Button>
          </div>
        </>
      ) : (
        <Form.Item name="category" label="Категория">
          <Input placeholder="Консультация" />
        </Form.Item>
      )}
      <div className={cn('ServicesPage__grid')}>
        <Form.Item
          name="defaultPrice"
          label={isMobile && isTeacher ? 'Цена по умолчанию, ₽' : 'Цена, ₽'}
        >
          <InputNumber min={0} precision={0} placeholder="0" />
        </Form.Item>
        <Form.Item
          name="duration"
          label="Длительность"
          rules={[{ required: true, message: 'Укажите длительность' }]}
        >
          <Select options={durationOptions} />
        </Form.Item>
      </div>
      <div className={cn('ServicesPage__switch')}>
        <Form.Item name="isActive" valuePropName="checked" noStyle>
          <Switch aria-label="Услуга активна" />
        </Form.Item>
        <span>Услуга активна</span>
      </div>
      <div className={cn('ServicesPage__actions')}>
        {selectedService && selectedService.isActive && (
          <Popconfirm
            title="Выключить услугу?"
            description="Она останется в старых записях."
            onConfirm={removeService}
          >
            <Button
              className={cn('ServicesPage__destructive')}
              danger
              icon={<DeleteOutlined />}
              loading={isDeleting}
            >
              Выключить
            </Button>
          </Popconfirm>
        )}
        {selectedService && !selectedService.isActive && (
          <Button
            className={cn('ServicesPage__reactivate')}
            type="primary"
            loading={isUpdating}
            onClick={reactivateService}
          >
            Включить услугу
          </Button>
        )}
        <span className={cn('ServicesPage__actionSpacer')} />
        <Button className={cn('ServicesPage__cancel')} onClick={closeService}>
          Отмена
        </Button>
        <Button
          className={cn('ServicesPage__submit')}
          type="primary"
          htmlType="submit"
          loading={isCreating || isUpdating}
        >
          {selectedService ? 'Сохранить' : 'Добавить услугу'}
        </Button>
      </div>
    </Form>
  );

  const subjectEditor = (
    <Form<TSubjectForm>
      className={cn('ServicesPage__subjectForm')}
      form={subjectForm}
      layout="vertical"
      onFinish={saveSubject}
    >
      <div>
        {!isMobile && <h2>{selectedSubject ? 'Редактирование предмета' : 'Новый предмет'}</h2>}
        <p>
          {isMobile
            ? 'Предмет будет доступен в карточках учеников и услугах.'
            : 'Предмет используется в карточках учеников и услугах.'}
        </p>
      </div>
      <Form.Item
        name="name"
        label="Название предмета"
        rules={[{ required: true, whitespace: true, message: 'Введите название' }]}
      >
        <Input placeholder="Например, Математика" />
      </Form.Item>
      <div className={cn('ServicesPage__actions')}>
        {selectedSubject && (
          <Popconfirm title="Удалить предмет?" onConfirm={removeSubject}>
            <Button className={cn('ServicesPage__destructive')} danger loading={isDeletingSubject}>
              Удалить
            </Button>
          </Popconfirm>
        )}
        <span className={cn('ServicesPage__actionSpacer')} />
        <Button className={cn('ServicesPage__cancel')} onClick={closeSubject}>
          Отмена
        </Button>
        <Button
          className={cn('ServicesPage__submit')}
          type="primary"
          htmlType="submit"
          loading={isCreatingSubject || isUpdatingSubject}
        >
          {selectedSubject ? 'Сохранить' : 'Добавить предмет'}
        </Button>
      </div>
    </Form>
  );

  if (isMobile && mobileView === 'service') {
    return (
      <div className={cn('ServicesPage', 'ServicesPage--mobileEditor')}>
        <div className={cn('ServicesPage__mobileHead')}>
          <button type="button" aria-label="Назад" onClick={closeService}>
            ‹
          </button>
          <strong>{selectedService ? 'Редактирование услуги' : 'Новая услуга'}</strong>
          <span />
        </div>
        {serviceEditor}
      </div>
    );
  }

  if (isMobile && mobileView === 'subject') {
    return (
      <div className={cn('ServicesPage', 'ServicesPage--mobileEditor')}>
        <div className={cn('ServicesPage__mobileHead')}>
          <button type="button" aria-label="Назад" onClick={closeSubject}>
            ‹
          </button>
          <strong>{selectedSubject ? 'Редактирование предмета' : 'Новый предмет'}</strong>
          <span />
        </div>
        {subjectEditor}
      </div>
    );
  }

  return (
    <div className={cn('ServicesPage')}>
      <div className={cn('ServicesPage__heading')}>
        <div>
          <h1>{isTeacher ? 'Предметы и услуги' : 'Медицинские услуги'}</h1>
          <p>
            {isTeacher ? 'Используются при создании занятий' : 'Используются при создании приёмов'}
          </p>
        </div>
        <Button
          className={cn('ServicesPage__add-service')}
          type="primary"
          aria-label="Добавить услугу"
          icon={<PlusOutlined />}
          onClick={openNewService}
        >
          <span className={cn('ServicesPage__add-service-label')}>Добавить услугу</span>
        </Button>
      </div>
      <Segmented
        className={cn('ServicesPage__segments')}
        value={serviceView}
        onChange={(value) => {
          setServiceView(value as TServiceView);
          setSelectedService(undefined);
          serviceForm.resetFields();
        }}
        options={[
          { value: 'active', label: `Активные · ${activeServices.length}` },
          { value: 'inactive', label: `Неактивные · ${inactiveServices.length}` },
        ]}
      />

      {isError && (
        <Alert
          showIcon
          type="error"
          message="Не удалось загрузить услуги"
          action={<Button onClick={() => refetch()}>Повторить</Button>}
        />
      )}

      {isLoading ? (
        <Skeleton active />
      ) : visibleServices.length ? (
        <div className={cn('ServicesPage__workspace')}>
          <div className={cn('ServicesPage__list')}>
            <div className={cn('ServicesPage__listHead')}>
              {serviceView === 'active' ? 'Активные' : 'Неактивные'} · {visibleServices.length}
            </div>
            {visibleServices.map((service) => (
              <button
                key={service.id}
                type="button"
                className={cn('ServicesPage__service', {
                  'ServicesPage__service--selected': selectedService?.id === service.id,
                })}
                onClick={() => openService(service)}
              >
                <span className={cn('ServicesPage__serviceName')}>
                  <strong>{getServiceTitle(service, isTeacher)}</strong>
                  <small>{getServiceMeta(service) || 'Без категории'}</small>
                </span>
                <span>
                  {service.defaultPrice == null
                    ? '—'
                    : `${service.defaultPrice.toLocaleString('ru-RU')} ₽`}
                </span>
                <span>{service.duration} минут</span>
                {!service.isActive && (
                  <span className={cn('ServicesPage__inactive')}>Выключена</span>
                )}
              </button>
            ))}
          </div>
          {!isMobile && serviceEditor}
        </div>
      ) : (
        <div className={cn('ServicesPage__empty')}>
          <div>
            <Empty
              description={
                serviceView === 'active' ? 'Активных услуг пока нет' : 'Неактивных услуг нет'
              }
            >
              {serviceView === 'active' && (
                <Button type="primary" onClick={openNewService}>
                  Добавить услугу
                </Button>
              )}
            </Empty>
          </div>
          {!isMobile && serviceEditor}
        </div>
      )}

      <Modal
        className="SubjectEditor"
        open={!isMobile && subjectOpen}
        width={480}
        footer={null}
        onCancel={closeSubject}
        destroyOnHidden
      >
        {subjectEditor}
      </Modal>
    </div>
  );
};
