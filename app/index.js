import { registerRootComponent } from 'expo';
import React, { useEffect } from 'react';
import AppNavigator from '../src/navigation/AppNavigator';
import useAuthStore from '../src/context/AuthContext';

function App() {
  const { loadToken } = useAuthStore();

  useEffect(() => {
    loadToken();
  }, []);

  return <AppNavigator />;
}


registerRootComponent(App);

export default App;