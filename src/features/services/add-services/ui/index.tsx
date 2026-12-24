import { Alert, Button, Card, Empty, message, Space, Spin, Switch, Typography } from 'antd';
import classNames from 'classnames/bind';
import { useState } from 'react';

import { serviceApi } from '@/entities/services/api/servicesApi';
import { TService } from '@/entities/services/lib/types';

import { CreateServiceModal } from '../components/create-service-modal';
import styles from './index.module.scss';

const BLOCK_NAME = 'AddServices';
const cn = classNames.bind(styles);

export const AddServices = () => {
  const [isOpenAddServices, setIsOpenAddServices] = useState(false);
  const [editingService, setEditingService] = useState<TService | null>(null);
  const { data, isLoading, isError, refetch } = serviceApi.useGetServicesQuery();
  const [deleteService, { isLoading: isDeleting }] = serviceApi.useDeleteServiceMutation();
  const [updateService, { isLoading: isUpdating }] = serviceApi.useUpdateServiceMutation();

  const handleClickAddServices = () => {
    setEditingService(null);
    setIsOpenAddServices(true);
  };

  const handleCloseAddServices = () => {
    setIsOpenAddServices(false);
    setEditingService(null);
  };

  const handleDeleteServices = async (id: number) => {
    try {
      await deleteService(id).unwrap();
      message.success('Услуга успешно удалена');
    } catch (error) {
      console.error(error);
      message.error('Не удалось удалить услугу');
    }
  };

  if (isLoading) return <Spin size="large" />;
  if (isError) {
    return (
      <Alert
        type="error"
        showIcon
        message="Не удалось загрузить услуги"
        action={<Button onClick={() => refetch()}>Повторить</Button>}
      />
    );
  }

  return (
    <div className={cn(BLOCK_NAME)}>
      <CreateServiceModal
        isModalVisible={isOpenAddServices}
        onClose={handleCloseAddServices}
        service={editingService}
      />
      <div className={cn(`${BLOCK_NAME}__header`)}>
        <Button type="primary" onClick={handleClickAddServices}>
          Добавить Услугу
        </Button>
      </div>
      <div className={cn(`${BLOCK_NAME}__cards-container`)}>
        {!data?.length && <Empty description="Услуг пока нет" />}
        {data?.map((service) => {
          const { id, name, defaultPrice, duration, isActive } = service;

          return (
            <Card
              key={id}
              title={name}
              extra={
                <Space>
                  <Switch
                    checked={isActive}
                    loading={isUpdating}
                    onChange={(checked) => updateService({ id, body: { isActive: checked } })}
                  />
                  <Button
                    onClick={() => {
                      setEditingService(service);
                      setIsOpenAddServices(true);
                    }}
                  >
                    Изменить
                  </Button>
                  <Button danger onClick={() => handleDeleteServices(id)} disabled={isDeleting}>
                    Удалить
                  </Button>
                </Space>
              }
            >
              <Typography.Text type="secondary">
                {duration} мин · {defaultPrice != null ? `${defaultPrice} ₽` : 'цена не указана'}
              </Typography.Text>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
