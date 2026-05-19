import React from 'react';
import { Provider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { store } from './src/store';
import RootNavigator from './src/navigation/RootNavigator';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import { COLORS } from './src/theme';
import ErrorBoundary from './src/components/ErrorBoundary';
import { AlertProvider } from './src/context/AlertContext';

const App = () => {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <SafeAreaProvider>
          <AlertProvider>
            <NavigationContainer>
              <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
              <RootNavigator />
            </NavigationContainer>
          </AlertProvider>
        </SafeAreaProvider>
      </Provider>
    </ErrorBoundary>
  );
};

export default App;
