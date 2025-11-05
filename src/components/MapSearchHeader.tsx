import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { TextInput, List } from 'react-native-paper';
import { API_ENDPOINTS } from '../config/api';

type Props = {
  onPlaceSelected: (lat: number, lng: number, description?: string) => void;
  placeholder?: string;
};

export default function MapSearchHeader({ onPlaceSelected, placeholder = 'Search places or treks' }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query || query.trim().length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        setIsSearching(true);
        const endpoint = API_ENDPOINTS.map.search(query, 8);
        const res = await fetch(endpoint);
        const json = await res.json();
        if (Array.isArray(json)) {
          setResults(json as Array<{ display_name: string; lat: string; lon: string }>);
        } else {
          setResults([]);
        }
      } catch (e) {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);
  }, [query]);

  return (
    <View style={styles.container}>
      <View style={styles.textInputContainer}>
        <TextInput
          placeholder={placeholder}
          value={query}
          onChangeText={setQuery}
          style={styles.textInput}
          dense
          right={isSearching ? undefined : undefined}
        />
      </View>
      {results.length > 0 && (
        <View style={styles.listView}>
          <FlatList
            keyboardShouldPersistTaps="handled"
            data={results}
            keyExtractor={(item, index) => `${item.lat},${item.lon}:${index}`}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => {
                  const latNum = parseFloat(item.lat);
                  const lonNum = parseFloat(item.lon);
                  if (!Number.isNaN(latNum) && !Number.isNaN(lonNum)) {
                    onPlaceSelected(latNum, lonNum, item.display_name);
                    setResults([]);
                  }
                }}
              >
                <List.Item title={item.display_name} left={(props) => <List.Icon {...props} icon="map-search" />} />
              </TouchableOpacity>
            )}
          />
        </View>
      )}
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


