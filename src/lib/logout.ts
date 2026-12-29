// Signing out removes everything that belonged to the user: the token, the query cache
// and its saved copy, and the user's slices of the store. Device settings stay.
// The caller then replaces the navigation stack with the signed-out screen: clearing the
// cache does not re-render a screen that is still mounted, so it would keep showing the
// previous user's data.
import { clearUserData } from '@/queries/query-client';
import { clearUserSlices } from '@/store/app-store';

import { setAuthToken } from './secure-store';

const logout = async () => {
  await setAuthToken(null);
  await clearUserData();
  clearUserSlices();
};

export { logout };
