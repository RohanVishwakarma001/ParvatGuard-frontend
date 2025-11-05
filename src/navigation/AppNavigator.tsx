import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import type { RootStackParamList, TabParamList } from '../types/navigation';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { TreksScreen } from '../screens/treks/TreksScreen';
import { TrekDetailScreen } from '../screens/treks/TrekDetailScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { OfflinePacksScreen } from '../screens/offline/OfflinePacksScreen';
import OfflineNavigationScreen from '../screens/offline/OfflineNavigationScreen';
import { CheckLocationScreen } from '../screens/location/CheckLocationScreen';
import { EmergencyContactsScreen } from '../screens/profile/EmergencyContactsScreen';
import { SOSButton } from '../components/SOSButton';
import { AppLoadingScreen } from '../components/AppLoadingScreen';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function AuthNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

function MainTabs() {
  return (
    <>
      <Tab.Navigator
        screenOptions={{
          headerShown: true,
          tabBarActiveTintColor: '#e91e63',
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarIcon: ({ color, size }) => <Icon name="home" size={size} color={color} />,
            title: 'ParvatGuard',
          }}
        />
        <Tab.Screen
          name="Treks"
          component={TreksScreen}
          options={{
            tabBarIcon: ({ color, size }) => <Icon name="map" size={size} color={color} />,
            title: 'Treks',
          }}
        />
        <Tab.Screen
          name="OfflinePacks"
          component={OfflinePacksScreen}
          options={{
            tabBarIcon: ({ color, size }) => <Icon name="download" size={size} color={color} />,
            title: 'Offline Packs',
          }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            tabBarIcon: ({ color, size }) => <Icon name="account" size={size} color={color} />,
            title: 'Profile',
          }}
        />
      </Tab.Navigator>
      <SOSButton />
    </>
  );
}

function AppStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="TrekDetail"
        component={TrekDetailScreen}
        options={{ title: 'Trek Details' }}
      />
      <Stack.Screen
        name="OfflineNavigation"
        component={OfflineNavigationScreen}
        options={{ title: 'Offline Navigation' }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
      <Stack.Screen
        name="CheckLocation"
        component={CheckLocationScreen}
        options={{ title: 'Check My Location' }}
      />
      <Stack.Screen
        name="EmergencyContacts"
        component={EmergencyContactsScreen}
        options={{ title: 'Emergency Contacts' }}
      />
    </Stack.Navigator>
  );
}

export function AppNavigator() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <AppLoadingScreen />;
  }

  return isAuthenticated ? <AppStack /> : <AuthNavigator />;
}

