// Development only. Expo Router registers every file under src/app, so the route exists
// in a production build too; there it sends a stray deep link home. Metro replaces
// everything under .rnstorybook with a stub in production (see metro.config.js).
import { Redirect } from 'expo-router';

import StorybookUIRoot from '../../.rnstorybook';

const StorybookRoute = () => {
  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  return <StorybookUIRoot />;
};

export default StorybookRoute;
