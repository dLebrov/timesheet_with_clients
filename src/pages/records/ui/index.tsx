import {
  Alert,
  Button,
  Card,
  Empty,
  List,
  message,
  Popconfirm,
  Segmented,
  Skeleton,
  Space,
  Tag,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { recordsApi, RecordStatus, TRecord } from '@/entities/records';
import { Role, useUser } from '@/entities/user';

import { RecordModal } from '../components/record-modal';

const statusMeta = {
  [RecordStatus.Pending]: { color: 'blue', label: 'Ожидает' },
  [RecordStatus.Processed]: { color: 'green', label: 'Проведено' },
  [RecordStatus.Canceled]: { color: 'red', label: 'Отменена' },
};

export const Records = () => {
  const { data, isLoading, isError, refetch } = recordsApi.useGetRecordsQuery();
  const [deleteRecord] = recordsApi.useDeleteRecordMutation();
  const [filter, setFilter] = useState<string>('upcoming');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TRecord | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useUser();
  const isDoctor = user?.role === Role.Doctor;

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingRecord(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const records = useMemo(() => {
    const sorted = [...(data ?? [])].sort(
      (a, b) => dayjs(a.startsAt).valueOf() - dayjs(b.startsAt).valueOf(),
    );
    if (filter === 'upcoming') return sorted.filter(({ endsAt }) => dayjs(endsAt).isAfter(dayjs()));
    if (filter === 'done') return sorted.filter(({ status }) => status === RecordStatus.Processed);
    return sorted;
  }, [data, filter]);

  const openCreate = () => {
    setEditingRecord(null);
    setModalOpen(true);
  };
  const openEdit = (record: TRecord) => {
    setEditingRecord(record);
    setModalOpen(true);
  };
  const handleDelete = async (id: number) => {
    try {
      await deleteRecord(id).unwrap();
      message.success(isDoctor ? 'Приём удалён' : 'Запись удалена');
    } catch {
      message.error(isDoctor ? 'Не удалось удалить приём' : 'Не удалось удалить запись');
    }
  };

  return (
    <Space className="PageShell" direction="vertical" size="middle" style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Typography.Title className="PageShell__title" level={1} style={{ margin: 0 }}>
          {isDoctor ? 'Приёмы' : 'Записи'}
        </Typography.Title>
        <Button type="primary" onClick={openCreate}>
          {isDoctor ? 'Новый приём' : 'Новая запись'}
        </Button>
      </div>
      <Segmented
        block
        options={[
          { value: 'upcoming', label: 'Предстоящие' },
          { value: 'all', label: 'Все' },
          { value: 'done', label: 'Проведённые' },
        ]}
        value={filter}
        onChange={(value) => setFilter(String(value))}
      />
      {isError && (
        <Alert
          type="error"
          showIcon
          message={`Не удалось загрузить ${isDoctor ? 'приёмы' : 'записи'}`}
          action={<Button onClick={() => refetch()}>Повторить</Button>}
        />
      )}
      {isLoading ? (
        <Skeleton active />
      ) : (
        <List
          dataSource={records}
          locale={{
            emptyText: <Empty description={isDoctor ? 'Приёмов пока нет' : 'Записей пока нет'} />,
          }}
          renderItem={(record) => {
            const meta = statusMeta[record.status];
            return (
              <List.Item>
                <Card
                  className="RecordCard"
                  style={{ width: '100%' }}
                  onClick={() => openEdit(record)}
                  hoverable
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <Typography.Text strong>
                        {record.clients?.surname} {record.clients?.name}
                      </Typography.Text>
                      <br />
                      <Typography.Text type="secondary">
                        {record.services?.name} ·{' '}
                        {dayjs(record.startsAt).format('DD.MM.YYYY HH:mm')}–
                        {dayjs(record.endsAt).format('HH:mm')}
                      </Typography.Text>
                    </div>
                    <Space wrap>
                      <Tag color={meta.color}>{meta.label}</Tag>
                      <Tag color={record.isPaid ? 'green' : 'default'}>
                        {record.isPaid ? 'Оплата получена' : 'Ожидает оплаты'}
                      </Tag>
                      <Popconfirm
                        title={isDoctor ? 'Удалить приём?' : 'Удалить запись?'}
                        onConfirm={(event) => {
                          event?.stopPropagation();
                          void handleDelete(record.id);
                        }}
                        onCancel={(event) => event?.stopPropagation()}
                      >
                        <Button danger onClick={(event) => event.stopPropagation()}>
                          Удалить
                        </Button>
                      </Popconfirm>
                    </Space>
                  </div>
                </Card>
              </List.Item>
            );
          }}
        />
      )}
      <RecordModal open={modalOpen} record={editingRecord} onClose={() => setModalOpen(false)} />
    </Space>
  );
};
