import { TRecord } from '@/entities/records';

import { countClientRecords, getClientDeleteCopy, hasTrustedRecordCount } from '../client-delete';

describe('client cascade delete presentation', () => {
  it('counts only records attached to the edited client', () => {
    const records = [
      { id: 1, clientId: 7 },
      { id: 2, clientId: 8 },
      { id: 3, clientId: 7 },
    ] as TRecord[];

    expect(countClientRecords(records, 7)).toBe(2);
    expect(countClientRecords(records, null)).toBe(0);
  });

  it('builds role-aware irreversible cascade copy', () => {
    expect(
      getClientDeleteCopy({ isDoctor: false, fullName: 'София Волкова', recordCount: 13 }),
    ).toEqual(
      expect.objectContaining({
        title: 'Удалить клиента?',
        summary: 'София Волкова и 13 прикреплённых записей будут удалены.',
      }),
    );
    expect(
      getClientDeleteCopy({ isDoctor: true, fullName: 'Наталья Орлова', recordCount: 4 }),
    ).toEqual(
      expect.objectContaining({
        title: 'Удалить пациента?',
        summary: 'Наталья Орлова и 4 прикреплённых приёма будут удалены.',
      }),
    );
  });

  it('withholds delete permission through failed and pending retry states', () => {
    expect(
      hasTrustedRecordCount({ hasData: true, isError: true, isFetching: false, isSuccess: false }),
    ).toBe(false);
    expect(
      hasTrustedRecordCount({ hasData: true, isError: false, isFetching: true, isSuccess: true }),
    ).toBe(false);
    expect(
      hasTrustedRecordCount({ hasData: true, isError: false, isFetching: false, isSuccess: true }),
    ).toBe(true);
  });
});
