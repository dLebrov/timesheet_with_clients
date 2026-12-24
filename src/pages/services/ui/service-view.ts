import { TService } from '@/entities/services';

export type TServiceView = 'active' | 'inactive';

export const getServicesForView = (services: TService[], view: TServiceView) =>
  [...services]
    .filter(({ isActive }) => (view === 'active' ? isActive : !isActive))
    .sort((left, right) => left.name.localeCompare(right.name, 'ru-RU'));
