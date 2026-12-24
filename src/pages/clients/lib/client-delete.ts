import { TRecord } from '@/entities/records';

type TClientDeleteCopyParams = {
  isDoctor: boolean;
  fullName: string;
  recordCount: number;
};

type TRecordCountState = {
  hasData: boolean;
  isError: boolean;
  isFetching: boolean;
  isSuccess: boolean;
};

const pluralize = (count: number, forms: [string, string, string]) => {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return forms[2];
  if (mod10 === 1) return forms[0];
  if (mod10 >= 2 && mod10 <= 4) return forms[1];
  return forms[2];
};

export const countClientRecords = (records: TRecord[], clientId: number | null) =>
  clientId === null ? 0 : records.filter((record) => record.clientId === clientId).length;

export const hasTrustedRecordCount = ({
  hasData,
  isError,
  isFetching,
  isSuccess,
}: TRecordCountState) => hasData && isSuccess && !isFetching && !isError;

export const getClientDeleteCopy = ({
  isDoctor,
  fullName,
  recordCount,
}: TClientDeleteCopyParams) => {
  const recordWord = pluralize(
    recordCount,
    isDoctor ? ['приём', 'приёма', 'приёмов'] : ['запись', 'записи', 'записей'],
  );

  return {
    title: isDoctor ? 'Удалить пациента?' : 'Удалить клиента?',
    summary: `${fullName} и ${recordCount} прикреплённых ${recordWord} будут удалены.`,
    warning: isDoctor
      ? 'Действие необратимо. Не используйте удаление как медицинское архивирование.'
      : 'Действие необратимо. Финансовая история этих записей также исчезнет.',
    confirm: isDoctor ? 'Удалить пациента и приёмы' : 'Удалить клиента и записи',
  };
};
