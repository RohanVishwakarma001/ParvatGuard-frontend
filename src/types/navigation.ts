import type { NavigationProp } from '@react-navigation/native';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  MainTabs: undefined;
  Settings: undefined;
  CheckLocation: undefined;
  EmergencyContacts: undefined;
};

export type TabParamList = {
  Home: undefined;
  OfflinePacks: undefined;
  Profile: undefined;
};

export type NavigationProps = NavigationProp<RootStackParamList>;

