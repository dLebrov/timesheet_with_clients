import { TCreateUserParams } from '@/entities/user';

export type TRegistrationForm = TCreateUserParams & {
  confirm: string;
};
