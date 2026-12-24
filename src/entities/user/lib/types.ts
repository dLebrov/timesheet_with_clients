export enum Role {
  Teacher = 'teacher',
  Doctor = 'doctor',
}

export type TUser = {
  id: number;
  surname: string;
  name: string;
  username: string;
  email: string;
  role: Role;
  avatarUrl?: string | null;
  theme?: 'light' | 'dark';
  createdAt?: string;
  updatedAt?: string;
};

export type TAuthParams = {
  login: string;
  password: string;
};

export type TAuthResponse = {
  access_token: string;
  user: TUser;
};

export type TCreateUserParams = Pick<TUser, 'surname' | 'name' | 'email' | 'username' | 'role'> & {
  password: string;
};

export type TUpdateProfileParams = Pick<TUser, 'name' | 'surname'> & {
  avatarUrl?: string | null;
  theme?: 'light' | 'dark';
};

export type TUpdatePasswordParams = {
  currentPassword: string;
  newPassword: string;
};
