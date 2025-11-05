import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button, TextInput, Card, useTheme, Divider } from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { profileAPI } from '../../services/api';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

export function ProfileScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const { user, updateProfile, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [sosMessage, setSosMessage] = useState(user?.default_sos_message || '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      await updateProfile({ name, phone, default_sos_message: sosMessage });
      setEditing(false);
    } catch (error: any) {
      console.error('Error updating profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setSosMessage(user?.default_sos_message || '');
    setEditing(false);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.header}>
            <Icon name="account-circle" size={64} color={theme.colors.primary} />
            <Text style={[styles.email, { color: theme.colors.onSurfaceVariant }]}>
              {user?.email}
            </Text>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Profile Information
          </Text>
          <Divider style={styles.divider} />

          <TextInput
            label="Name"
            value={name}
            onChangeText={setName}
            mode="outlined"
            editable={editing}
            style={styles.input}
          />

          <TextInput
            label="Phone"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            mode="outlined"
            editable={editing}
            style={styles.input}
          />

          <TextInput
            label="Default SOS Message"
            value={sosMessage}
            onChangeText={setSosMessage}
            mode="outlined"
            multiline
            numberOfLines={3}
            editable={editing}
            style={styles.input}
            placeholder="Message to send with SOS alerts"
          />

          {editing ? (
            <View style={styles.buttonRow}>
              <Button mode="contained" onPress={handleSave} loading={loading} style={styles.button}>
                Save
              </Button>
              <Button mode="outlined" onPress={handleCancel} disabled={loading} style={styles.button}>
                Cancel
              </Button>
            </View>
          ) : (
            <Button mode="contained" onPress={() => setEditing(true)} style={styles.button}>
              Edit Profile
            </Button>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Emergency Contacts
          </Text>
          <Divider style={styles.divider} />
          <Text style={[styles.sectionText, { color: theme.colors.onSurfaceVariant }]}>
            Manage your emergency contacts who will receive SOS alerts
          </Text>
          <Button
            mode="outlined"
            onPress={() => (navigation as any).navigate('EmergencyContacts')}
            style={styles.button}
            icon="account-plus"
          >
            Manage Contacts
          </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Button
            mode="outlined"
            onPress={() => logout()}
            style={[styles.button, { borderColor: theme.colors.error }]}
            textColor={theme.colors.error}
            icon="logout"
          >
            Logout
          </Button>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  email: {
    fontSize: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  divider: {
    marginBottom: 16,
  },
  input: {
    marginBottom: 16,
  },
  sectionText: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  button: {
    marginTop: 8,
  },
});

