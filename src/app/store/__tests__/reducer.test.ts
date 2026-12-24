import { sessionExpired } from '@/shared/lib/session';

import { mainReducer } from '../reducer';

describe('mainReducer session isolation', () => {
  it('clears every RTK Query cache on session reset', () => {
    const initial = mainReducer(undefined, { type: '@@INIT' });
    const dirtyState = { ...initial } as Record<string, any>;
    const apiKeys = Object.keys(dirtyState).filter((key) => key.startsWith('@'));

    apiKeys.forEach((key) => {
      dirtyState[key] = {
        ...dirtyState[key],
        queries: { leakedFromPreviousAccount: { status: 'fulfilled' } },
      };
    });

    const reset = mainReducer(dirtyState as never, sessionExpired());
    const resetState = reset as Record<string, any>;

    apiKeys.forEach((key) => expect(resetState[key].queries).toEqual({}));
    expect(reset.user.user).toBeNull();
  });
});
