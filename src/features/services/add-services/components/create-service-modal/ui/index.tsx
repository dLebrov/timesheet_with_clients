import { Button, Drawer, Form, Input, InputNumber, message, Select, Switch } from 'antd';
import classNames from 'classnames/bind';
import { useEffect } from 'react';

import { serviceApi } from '@/entities/services/api/servicesApi';
import { TService } from '@/entities/services/lib/types';
import { subjectApi } from '@/entities/subjects';
import { Role, useUser } from '@/entities/user';
import { useDeviceDetect } from '@/shared/hooks/useDeviceDetect';

import { TCreateServiceForm } from '../lib/types';
import styles from './index.module.scss';

const BLOCK_NAME = 'CreateSubjectModal';
const cn = classNames.bind(styles);

type TCreateServiceModalProps = {
  isModalVisible: boolean;
  onClose: () => void;
  service?: TService | null;
};

export const CreateServiceModal = ({
  isModalVisible,
  onClose,
  service,
}: TCreateServiceModalProps) => {
  const [form] = Form.useForm<TCreateServiceForm>();
  const { isMobile } = useDeviceDetect();
  const { user } = useUser();
  const isDoctor = user?.role === Role.Doctor;
  const { data: subjects = [] } = subjectApi.useGetSubjectsQuery(undefined, { skip: isDoctor });
  const [createService, { isLoading: isCreating }] = serviceApi.useCreateServiceMutation();
  const [updateService, { isLoading: isUpdating }] = serviceApi.useUpdateServiceMutation();

  useEffect(() => {
    if (!isModalVisible) return;
    form.setFieldsValue(
      service
        ? {
            name: service.name,
            defaultPrice: service.defaultPrice,
            duration: service.duration,
            isActive: service.isActive,
            subjectId: service.subjectId,
            category: service.category,
          }
        : { duration: 60, isActive: true },
    );
  }, [form, isModalVisible, service]);

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  const handleSubmitForm = async (formData: TCreateServiceForm) => {
    try {
      if (service) {
        await updateService({ id: service.id, body: formData }).unwrap();
      } else {
        await createService(formData).unwrap();
      }

      handleClose();
      message.success(service ? 'Услуга обновлена' : 'Услуга успешно добавлена');
    } catch (err) {
      console.error('Error creating service:', err);
      message.error('Не удалось добавить услугу');
    }
  };

  return (
    <>
      <Drawer
        className="ServiceEditor"
        open={isModalVisible}
        title={service ? 'Редактирование услуги' : 'Новая услуга'}
        onClose={handleClose}
        width={isMobile ? '100%' : 520}
      >
        <Form<TCreateServiceForm>
          form={form}
          scrollToFirstError
          layout="vertical"
          onFinish={handleSubmitForm}
          initialValues={{ duration: 60, isActive: true }}
        >
          <Form.Item
            name="name"
            label="Название"
            rules={[{ required: true, message: 'Обязательное поле' }]}
          >
            <Input
              placeholder={
                isDoctor ? 'Например, Первичная консультация' : 'Например, Подготовка к ЕГЭ'
              }
            />
          </Form.Item>
          {isDoctor ? (
            <Form.Item name="category" label="Категория">
              <Input placeholder="Консультация" />
            </Form.Item>
          ) : (
            <Form.Item name="subjectId" label="Предмет">
              <Select
                allowClear
                placeholder="Выберите предмет"
                options={subjects.map((subject) => ({ value: subject.id, label: subject.name }))}
              />
            </Form.Item>
          )}
          <div className={cn(`${BLOCK_NAME}__grid`)}>
            <Form.Item name="defaultPrice" label={isDoctor ? 'Цена, ₽' : 'Цена по умолчанию, ₽'}>
              <InputNumber min={0} precision={0} addonAfter="₽" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="duration" label="Длительность" rules={[{ required: true }]}>
              <Select
                options={[30, 40, 45, 60, 90, 120].map((value) => ({
                  value,
                  label: `${value} минут`,
                }))}
              />
            </Form.Item>
          </div>
          <Form.Item
            className={cn(`${BLOCK_NAME}__switch`)}
            name="isActive"
            valuePropName="checked"
          >
            <Switch /> <span>Услуга активна</span>
          </Form.Item>

          <div className={cn(`${BLOCK_NAME}__buttons`)}>
            <Form.Item noStyle>
              <Button type="default" onClick={handleClose}>
                Отмена
              </Button>
            </Form.Item>
            <Form.Item noStyle>
              <Button
                type="primary"
                htmlType="submit"
                disabled={isCreating || isUpdating}
                loading={isCreating || isUpdating}
              >
                {service ? 'Сохранить' : 'Добавить услугу'}
              </Button>
            </Form.Item>
          </div>
        </Form>
      </Drawer>
    </>
  );
};
