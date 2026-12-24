import { TService } from '@/entities/services';

import { getServicesForView } from './service-view';

describe('service activity views', () => {
  const services = [
    { id: 1, name: 'Физика', isActive: false },
    { id: 2, name: 'Алгебра', isActive: true },
    { id: 3, name: 'Математика', isActive: false },
  ] as TService[];

  it('keeps inactive services visible for management', () => {
    expect(getServicesForView(services, 'inactive').map(({ id }) => id)).toEqual([3, 1]);
  });

  it('keeps active services in the creation catalogue', () => {
    expect(getServicesForView(services, 'active').map(({ id }) => id)).toEqual([2]);
  });
});
