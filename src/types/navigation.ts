import type { NavigationProp } from '@react-navigation/native';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  MainTabs: undefined;
  TrekDetail: { tripId: string };
  Settings: undefined;
  CheckLocation: undefined;
  EmergencyContacts: undefined;
};

export type TabParamList = {
  Home: undefined;
  Treks: undefined;
  OfflinePacks: undefined;
  Profile: undefined;
};

export type NavigationProps = NavigationProp<RootStackParamList>;

