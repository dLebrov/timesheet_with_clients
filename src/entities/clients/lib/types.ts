import { TSubjectResponse } from '@/entities/subjects';

export type TClientSubjects = {
  id: number;
  clientId: number;
  subjectId: number;
  subjects: TSubjectResponse;
  createdAt: Date;
};

export type TClientResponse = {
  id: number;
  userId: number;
  // users: Omit<usersDto, 'clients' | 'services' | 'password'>;
  surname: string | null;
  name: string;
  birthDate: Date | null;
  // только для преподавателя
  group?: string | null;
  grade?: string | null;
  description: string | null;
  // только для преподавателя
  client_subjects: Array<TClientSubjects>;
  // records: Omit<recordsDto, 'clients' | 'services'>[];
  createdAt: Date;
};

export type TCreateClientParams = {
  surname: string | null | undefined;
  name: string;
  birthDate: string | null | undefined;
  group: string | null | undefined;
  description: string | null | undefined;
  subjectIds?: number[];
};

export type TUpdateClientParams = {
  query: {
    id: number;
  };
  body: Partial<TCreateClientParams>;
};

export type TCreateClientSubjectParams = {
  clientId: number;
  subjectId: number;
};
