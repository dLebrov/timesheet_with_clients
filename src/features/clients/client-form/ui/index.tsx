import { Button, DatePicker, Form, FormInstance, Input, Select, SelectProps } from 'antd';
import classNames from 'classnames/bind';
import dayjs from 'dayjs';

import { Role, useUser } from '@/entities/user';

import { TClientForm } from '../lib/types';
import styles from './index.module.scss';

const BLOCK_NAME = 'ClientForm';
const cn = classNames.bind(styles);

type TClientFormProps = {
  form: FormInstance<TClientForm>;
  onSubmitForm: (values: TClientForm) => void;
  isLoadingSubjects: boolean;
  isLoading: boolean;
  subjectsOptions: SelectProps['options'];
  onClose: () => void;
  actionLabel: string;
};

export const ClientForm = ({
  form,
  onSubmitForm,
  isLoadingSubjects,
  isLoading,
  subjectsOptions,
  onClose,
  actionLabel,
}: TClientFormProps) => {
  const { user } = useUser();
  const isTeacher = user?.role === Role.Teacher;
  const birthDate = Form.useWatch('birthDate', form);
  const age = birthDate ? dayjs().diff(dayjs(birthDate), 'year') : null;

  return (
    <Form<TClientForm> form={form} scrollToFirstError layout="vertical" onFinish={onSubmitForm}>
      <section className={cn(`${BLOCK_NAME}__section`)}>
        <h2>Личные данные</h2>
        <div className={cn('ClientForm__fields')}>
          <Form.Item
            name="name"
            label="Имя"
            rules={[{ required: true, message: 'Обязательное поле' }]}
          >
            <Input placeholder="Введите имя" />
          </Form.Item>
          <Form.Item name="surname" label="Фамилия">
            <Input placeholder="Введите фамилию" />
          </Form.Item>
          <Form.Item name="birthDate" label="Дата рождения">
            <DatePicker format="DD.MM.YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item className={cn(`${BLOCK_NAME}__age-field`)} label="Возраст">
            <Input value={age == null ? '' : `${age} лет`} disabled />
          </Form.Item>
          {age != null && <p className={cn(`${BLOCK_NAME}__age-note`)}>Возраст: {age} лет</p>}
        </div>
      </section>
      {isTeacher && (
        <section className={cn(`${BLOCK_NAME}__section`)}>
          <h2>Обучение</h2>
          <Form.Item name="group" label="Класс / группа">
            <Input placeholder="Например, 9 класс или группа ЕГЭ" />
          </Form.Item>
          <Form.Item
            name="subjects"
            label="Предметы"
            tooltip="Новые предметы добавляются в разделе «Услуги и предметы»"
          >
            <Select
              loading={isLoadingSubjects}
              disabled={isLoadingSubjects}
              options={subjectsOptions}
              showSearch
              optionFilterProp="label"
              mode="multiple"
              allowClear
              placeholder="Выберите предметы"
            />
          </Form.Item>
        </section>
      )}
      <Form.Item name="description" label="Описание">
        <Input.TextArea
          autoSize={{ minRows: 3, maxRows: 5 }}
          placeholder={
            isTeacher ? 'Дополнительная информация о клиенте' : 'Необязательная общая заметка'
          }
        />
      </Form.Item>
      {!isTeacher && (
        <p className={cn(`${BLOCK_NAME}__hint`)}>
          Только общая информация, без медицинских данных.
        </p>
      )}

      <div className={cn(`${BLOCK_NAME}__buttons`)}>
        <Form.Item noStyle>
          <Button type="default" onClick={onClose}>
            Отмена
          </Button>
        </Form.Item>
        <Form.Item noStyle>
          <Button type="primary" htmlType="submit" disabled={isLoading} loading={isLoading}>
            {actionLabel}
          </Button>
        </Form.Item>
      </div>
    </Form>
  );
};
