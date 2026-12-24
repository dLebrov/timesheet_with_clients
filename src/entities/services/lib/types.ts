export type TService = {
  id: number;
  userId: number;
  name: string;
  defaultPrice?: number | null;
  duration: number;
  isActive: boolean;
  subjectId?: number | null;
  category?: string | null;
  subject?: { id: number; userId: number; name: string } | null;
  createdAt: string;
  updatedAt: string;
};

export type TCreateService = {
  name: string;
  defaultPrice?: number | null;
  duration?: number;
  isActive?: boolean;
  subjectId?: number | null;
  category?: string | null;
};

export type TUpdateService = { id: number; body: Partial<TCreateService> };
