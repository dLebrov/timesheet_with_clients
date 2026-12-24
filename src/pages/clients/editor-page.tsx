import { CloseOutlined, DeleteOutlined, LeftOutlined } from '@ant-design/icons';
import { Alert, Button, Empty, Form, message, Modal, Skeleton } from 'antd';
import classNames from 'classnames/bind';
import dayjs from 'dayjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useAppDispatch } from '@/app/store/hooks';
import { clientsApi } from '@/entities/clients';
import { recordsApi } from '@/entities/records';
import { subjectApi } from '@/entities/subjects';
import { Role, useUser } from '@/entities/user';
import { ClientForm, TClientForm } from '@/features/clients/client-form';

import styles from './editor-page.module.scss';
import {
  countClientRecords,
  getClientDeleteCopy,
  hasTrustedRecordCount,
} from './lib/client-delete';
import { buildClientPayload } from './lib/client-payload';

const cn = classNames.bind(styles);

export const ClientEditorPage = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { id } = useParams();
  const clientId = id ? Number(id) : null;
  const [form] = Form.useForm<TClientForm>();
  const { user } = useUser();
  const isDoctor = user?.role === Role.Doctor;
  const { data: client, isLoading: isClientLoading } = clientsApi.useGetClientQuery(clientId, {
    skip: !clientId,
  });
  const { data: subjects = [], isLoading: isSubjectsLoading } = subjectApi.useGetSubjectsQuery(
    undefined,
    { skip: isDoctor },
  );
  const [createClient, { isLoading: isCreating }] = clientsApi.useCreateClientMutation();
  const [updateClient, { isLoading: isUpdating }] = clientsApi.useUpdateClientMutation();
  const [deleteClient, { isLoading: isDeleting }] = clientsApi.useDeleteClientMutation();
  const {
    data: records,
    isLoading: isRecordsLoading,
    isFetching: isRecordsFetching,
    isError: isRecordsError,
    isSuccess: isRecordsSuccess,
    refetch: refetchRecords,
  } = recordsApi.useGetRecordsQuery(undefined, { skip: !clientId });
  const [saveError, setSaveError] = useState<string>();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const deleteLock = useRef(false);

  useEffect(() => {
    if (!client) return;
    form.setFieldsValue({
      name: client.name,
      surname: client.surname ?? '',
      birthDate: client.birthDate ? dayjs(client.birthDate) : null,
      group: client.group ?? client.grade ?? '',
      description: client.description ?? '',
      subjects: client.client_subjects.map(({ subjectId }) => subjectId),
    });
  }, [client, form]);

  const hasTrustedRecords = hasTrustedRecordCount({
    hasData: records !== undefined,
    isError: isRecordsError,
    isFetching: isRecordsFetching,
    isSuccess: isRecordsSuccess,
  });
  const attachedRecords = countClientRecords(records ?? [], clientId);
  const deleteCopy = getClientDeleteCopy({
    isDoctor,
    fullName: [client?.name, client?.surname].filter(Boolean).join(' '),
    recordCount: attachedRecords,
  });
  const subjectOptions = useMemo(
    () => subjects.map((subject) => ({ value: subject.id, label: subject.name })),
    [subjects],
  );
  const close = () => navigate('/clients');
  const closeDelete = () => {
    if (isDeleting) return;
    setDeleteOpen(false);
    setDeleteError(undefined);
  };
  const openDelete = () => {
    if (!hasTrustedRecords) return;
    setDeleteError(undefined);
    setDeleteOpen(true);
  };
  const removeClient = async () => {
    if (!clientId || isDeleting || deleteLock.current || !hasTrustedRecords) return;
    deleteLock.current = true;
    setDeleteError(undefined);
    try {
      await deleteClient(clientId).unwrap();
      dispatch(recordsApi.util.invalidateTags(['records']));
      message.success(isDoctor ? 'Пациент и его приёмы удалены' : 'Клиент и его записи удалены');
      navigate('/clients', { replace: true });
    } catch {
      setDeleteError(
        isDoctor
          ? 'Не удалось удалить пациента. Данные сохранены, попробуйте ещё раз.'
          : 'Не удалось удалить клиента. Данные сохранены, попробуйте ещё раз.',
      );
    } finally {
      deleteLock.current = false;
    }
  };
  const submit = async (values: TClientForm) => {
    setSaveError(undefined);
    const body = buildClientPayload(values, isDoctor, clientId !== null);
    try {
      if (clientId) await updateClient({ query: { id: clientId }, body }).unwrap();
      else await createClient(body).unwrap();
      message.success(
        clientId
          ? isDoctor
            ? 'Пациент сохранён'
            : 'Клиент сохранён'
          : isDoctor
            ? 'Пациент добавлен'
            : 'Клиент добавлен',
      );
      close();
    } catch {
      setSaveError(
        `${isDoctor ? 'Не удалось сохранить пациента' : 'Не удалось сохранить клиента'}. Все данные остались в форме.`,
      );
    }
  };

  const person = isDoctor ? 'пациент' : 'клиент';
  const title = clientId
    ? `Редактирование ${isDoctor ? 'пациента' : 'клиента'}`
    : `Новый ${person}`;
  if (clientId && isClientLoading) return <Skeleton active />;
  if (clientId && !client) return <Empty description="Профиль не найден" />;

  return (
    <div className={cn('ClientEditorPage')}>
      <header className={cn('ClientEditorPage__mobile-head')}>
        <Button type="text" icon={<LeftOutlined />} onClick={close} />
        <strong>{title}</strong>
        {clientId ? (
          <Button
            className={cn('ClientEditorPage__mobile-delete')}
            type="text"
            danger
            aria-label={deleteCopy.title}
            icon={<DeleteOutlined />}
            loading={isRecordsFetching}
            disabled={!hasTrustedRecords}
            onClick={openDelete}
          />
        ) : (
          <span />
        )}
      </header>
      <div className={cn('ClientEditorPage__head')}>
        <div>
          <small>
            {isDoctor ? 'Пациенты' : 'Клиенты'} / {title}
          </small>
          <h1>{title}</h1>
          <p>
            {isDoctor
              ? 'Укажите только общие данные. Сведения о приёмах хранятся отдельно.'
              : 'Добавьте основные данные ученика. Необязательные поля можно заполнить позже.'}
          </p>
        </div>
        <div className={cn('ClientEditorPage__head-actions')}>
          {clientId && (
            <Button
              danger
              icon={<DeleteOutlined />}
              loading={isRecordsFetching}
              disabled={!hasTrustedRecords}
              onClick={openDelete}
            >
              {isDoctor ? 'Удалить пациента' : 'Удалить клиента'}
            </Button>
          )}
          <Button aria-label="Закрыть" icon={<CloseOutlined />} onClick={close} />
        </div>
      </div>
      <div className={cn('ClientEditorPage__card')}>
        {clientId && isRecordsError && !isRecordsFetching && (
          <Alert
            showIcon
            type="error"
            message="Не удалось подготовить безопасное удаление: список связанных записей не загружен."
            action={<Button onClick={() => refetchRecords()}>Повторить</Button>}
          />
        )}
        {saveError && <Alert showIcon type="error" message={saveError} />}
        <ClientForm
          form={form}
          onSubmitForm={submit}
          isLoadingSubjects={isSubjectsLoading}
          isLoading={isCreating || isUpdating}
          subjectsOptions={subjectOptions}
          onClose={close}
          actionLabel={clientId ? 'Сохранить' : isDoctor ? 'Добавить пациента' : 'Добавить клиента'}
        />
      </div>
      <Modal
        className={cn('ClientEditorPage__delete-modal')}
        open={deleteOpen}
        title={deleteCopy.title}
        footer={null}
        closable={!isDeleting}
        maskClosable={!isDeleting}
        keyboard={!isDeleting}
        onCancel={closeDelete}
      >
        <div className={cn('ClientEditorPage__delete-dialog')}>
          {isRecordsLoading || isRecordsFetching ? (
            <Skeleton active paragraph={{ rows: 1 }} />
          ) : isRecordsError ? (
            <Alert
              showIcon
              type="error"
              message="Не удалось определить число связанных записей."
              action={<Button onClick={() => refetchRecords()}>Повторить</Button>}
            />
          ) : (
            <p>{deleteCopy.summary}</p>
          )}
          <Alert showIcon type="warning" message={deleteCopy.warning} />
          {deleteError && <Alert showIcon type="error" message={deleteError} />}
          <div className={cn('ClientEditorPage__delete-actions')}>
            <Button disabled={isDeleting} onClick={closeDelete}>
              Отмена
            </Button>
            <Button
              danger
              type="primary"
              loading={isDeleting}
              disabled={!hasTrustedRecords}
              onClick={removeClient}
            >
              {deleteCopy.confirm}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
