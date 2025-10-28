import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

export default function Layout() {
  return (
    <View style={{ flex: 1, backgroundColor: '#1a2035' }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#1a2035',
          },
          headerTintColor: '#00c2ff',
          headerTitleStyle: {
            fontWeight: 'bold',
            fontSize: 10,
            color: '#fff',
          },
          headerBackTitle: 'Back',
          contentStyle: {
            backgroundColor: '#1a2035',
          },
          animation: 'slide_from_right',
        }}
      />
    </View>
  );
}
