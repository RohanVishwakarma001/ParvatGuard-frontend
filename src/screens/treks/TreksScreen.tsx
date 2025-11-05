import React from "react";
import { View, StyleSheet, FlatList, RefreshControl } from "react-native";
import { Card, Text, Button, useTheme, ActivityIndicator } from "react-native-paper";
import { useQuery } from "@tanstack/react-query";
import { tripsAPI } from "../../services/api";
import { useNavigation } from "@react-navigation/native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { downloadOfflinePack } from "../../services/offlinePacks";

export function TreksScreen() {
  const theme = useTheme();
  const navigation = useNavigation();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["trips-list"],
    queryFn: () => tripsAPI.list(),
  });

  const trips = data?.trips || [];

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.errorText, { color: theme.colors.error }]}>Error loading treks.</Text>
        <Button mode="contained" onPress={() => refetch()} style={styles.retryButton}>Retry</Button>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }] }>
      <FlatList
        data={trips}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.cardHeader}>
                <Icon name="map" size={24} color={theme.colors.primary} />
                <View style={styles.cardText}>
                  <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]}>{item.name}</Text>
                  {item.region && (
                    <Text style={[styles.cardSubtitle, { color: theme.colors.onSurfaceVariant }]}>{item.region}</Text>
                  )}
                </View>
              </View>

              {item.description && (
                <Text style={[styles.cardDescription, { color: theme.colors.onSurfaceVariant }]} numberOfLines={2}>
                  {item.description}
                </Text>
              )}

              <View style={styles.cardFooter}>
                {item.difficulty && (
                  <View style={styles.badge}>
                    <Text style={[styles.badgeText, { color: theme.colors.primary }]}>
                      {item.difficulty.toUpperCase()}
                    </Text>
                  </View>
                )}
                {item.estimated_duration_hours && (
                  <Text style={[styles.durationText, { color: theme.colors.onSurfaceVariant }]}>
                    ~{Math.round(item.estimated_duration_hours / 24)} days
                  </Text>
                )}
              </View>

              <View style={{ flexDirection: "row" }}>
                <Button
                  mode="contained"
                  onPress={() => (navigation as any).navigate("TrekDetail", { tripId: item.id })}
                  style={[styles.viewButton, { flex: 1 }]}
                >
                  View Details
                </Button>
                <Button
                  mode="outlined"
                  onPress={() => downloadOfflinePack(item.id)}
                  style={[styles.viewButton, { flex: 1, marginLeft: 8 }]}
                  icon="download"
                >
                  Download
                </Button>
              </View>
            </Card.Content>
          </Card>
        )}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={theme.colors.primary} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {},
  listPanel: {},
  center: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  listContent: {
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  cardText: {
    flex: 1,
    marginLeft: 12,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
  },
  cardDescription: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  badge: {
    backgroundColor: "rgba(0, 0, 0, 0.05)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  durationText: {
    fontSize: 14,
  },
  viewButton: {
    marginTop: 8,
  },
  errorText: {
    fontSize: 16,
    marginBottom: 16,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 8,
  },
  fab: {
    position: "absolute",
    right: 16,
  },
});
