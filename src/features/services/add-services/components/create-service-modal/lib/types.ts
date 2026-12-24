export type TCreateServiceForm = {
  name: string;
  defaultPrice?: number | null;
  duration: number;
  isActive: boolean;
  subjectId?: number | null;
  category?: string | null;
};
