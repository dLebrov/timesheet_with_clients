import { buildClientPayload } from '../client-payload';

describe('client edit payload', () => {
  it('sends explicit nulls when optional teacher fields are cleared', () => {
    const payload = buildClientPayload(
      {
        name: '  Анна  ',
        surname: ' ',
        birthDate: null,
        group: '',
        description: '',
        subjects: [],
      },
      false,
      true,
    );

    expect(payload).toEqual({
      name: 'Анна',
      surname: null,
      birthDate: null,
      group: null,
      description: null,
      subjectIds: [],
    });
  });

  it('does not send teacher-only fields for a doctor', () => {
    expect(
      buildClientPayload(
        {
          name: 'Иван',
          surname: '',
          birthDate: null,
          group: 'не отправлять',
          description: '',
          subjects: [3],
        },
        true,
        true,
      ),
    ).toEqual({
      name: 'Иван',
      surname: null,
      birthDate: null,
      description: null,
      group: undefined,
      subjectIds: undefined,
    });
  });
});
