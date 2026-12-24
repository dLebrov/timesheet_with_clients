import { Drawer, Form, message } from 'antd';
import { useMemo } from 'react';

import { clientsApi, useClientSubject } from '@/entities/clients';
import { subjectApi } from '@/entities/subjects';
import { Role, useUser } from '@/entities/user';
import { useDeviceDetect } from '@/shared/hooks/useDeviceDetect';

import { ClientForm, TClientForm } from '../../client-form';

type TCreateClientModal = {
  isModalVisible: boolean;
  onCloseCreateClient: () => void;
};

export const CreateClientModal = ({ isModalVisible, onCloseCreateClient }: TCreateClientModal) => {
  const { isMobile } = useDeviceDetect();
  const [form] = Form.useForm<TClientForm>();
  const { user } = useUser();
  const isDoctor = user?.role === Role.Doctor;
  const { createClientSubjectsRequest, isLoading: isLoadingClientSubject } = useClientSubject();
  const { data: subjects, isLoading: isLoadingSubjects } = subjectApi.useGetSubjectsQuery(
    undefined,
    { skip: isDoctor },
  );
  const [createClient, { isLoading: isLoadingCreateClient }] = clientsApi.useCreateClientMutation();

  const isLoading = isLoadingCreateClient || isLoadingClientSubject || isLoadingSubjects;

  const options = useMemo(() => {
    return (
      subjects?.map((subject) => ({
        label: subject.name,
        value: subject.id,
      })) ?? []
    );
  }, [subjects]);

  const handleClose = () => {
    form.resetFields();
    onCloseCreateClient();
  };

  const handleSubmitForm = async (formData: TClientForm) => {
    try {
      const birthDateISO = formData.birthDate ? formData.birthDate.toISOString() : undefined;
      const { subjects: subjectForm = [], ...otherData } = formData;

      const data = { ...otherData, birthDate: birthDateISO };

      const result = await createClient(data).unwrap();

      if (!isDoctor) {
        await createClientSubjectsRequest({
          clientId: result?.id,
          subjects: subjectForm,
        });
      }

      handleClose();
      message.success(isDoctor ? 'Пациент успешно создан' : 'Клиент успешно создан');
    } catch (err) {
      console.error('Error creating client:', err);
      message.error(isDoctor ? 'Не удалось создать пациента' : 'Не удалось создать клиента');
    }
  };

  return (
    <>
      <Drawer
        className="ClientEditor"
        open={isModalVisible}
        title={isDoctor ? 'Новый пациент' : 'Новый клиент'}
        onClose={handleClose}
        width={isMobile ? '100%' : 760}
      >
        <ClientForm
          form={form}
          onSubmitForm={handleSubmitForm}
          isLoadingSubjects={isLoadingSubjects}
          isLoading={isLoading}
          subjectsOptions={options}
          onClose={handleClose}
          actionLabel={isDoctor ? 'Добавить пациента' : 'Добавить клиента'}
        />
      </Drawer>
    </>
  );
};
