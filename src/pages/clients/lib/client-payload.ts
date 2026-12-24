import { TCreateClientParams } from '@/entities/clients';
import { TClientForm } from '@/features/clients/client-form';

const optionalText = (value: string | undefined, clearEmpty: boolean) => {
  const normalized = value?.trim();
  if (normalized) return normalized;
  return clearEmpty ? null : undefined;
};

export const buildClientPayload = (
  values: TClientForm,
  isDoctor: boolean,
  isEditing: boolean,
): TCreateClientParams => ({
  name: values.name.trim(),
  surname: optionalText(values.surname, isEditing),
  birthDate: values.birthDate?.toISOString() ?? (isEditing ? null : undefined),
  description: optionalText(values.description, isEditing),
  group: isDoctor ? undefined : optionalText(values.group, isEditing),
  subjectIds: isDoctor ? undefined : values.subjects,
});
