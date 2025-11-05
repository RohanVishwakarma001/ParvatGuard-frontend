import React from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput } from 'react-native-paper';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import Constants from 'expo-constants';

type Props = {
  onPlaceSelected: (lat: number, lng: number, description?: string) => void;
  placeholder?: string;
};

export default function MapSearchHeader({ onPlaceSelected, placeholder = 'Search places or treks' }: Props) {
  const apiKey = (Constants.expoConfig as any)?.extra?.googleMapsApiKey || process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

  return (
    <View style={styles.container}>
      <GooglePlacesAutocomplete
        placeholder={placeholder}
        minLength={2}
        fetchDetails
        onPress={(data, details: any = null) => {
          const lat = details?.geometry?.location?.lat;
          const lng = details?.geometry?.location?.lng;
          if (typeof lat === 'number' && typeof lng === 'number') {
            onPlaceSelected(lat, lng, data.description);
          }
        }}
        query={{ key: apiKey, language: 'en' }}
        enablePoweredByContainer={false}
        nearbyPlacesAPI="GooglePlacesSearch"
        debounce={200}
        styles={{
          textInputContainer: styles.textInputContainer as any,
          textInput: styles.textInput as any,
          listView: styles.listView as any,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    zIndex: 10,
  },
  textInputContainer: {
    elevation: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  textInput: {
    height: 44,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  listView: {
    backgroundColor: '#fff',
    elevation: 3,
    borderRadius: 8,
    marginTop: 8,
  },
});


