import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { Text, Button, Card, useTheme, FAB, Dialog, TextInput } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { profileAPI } from '../../services/api';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

export function EmergencyContactsScreen() {
  const theme = useTheme();
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editingContact, setEditingContact] = useState<any>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);

  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['contacts'],
    queryFn: () => profileAPI.getContacts(),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => profileAPI.createContact(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      setDialogVisible(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => profileAPI.updateContact(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      setDialogVisible(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => profileAPI.deleteContact(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
    },
  });

  const contacts = data?.contacts || [];

  const resetForm = () => {
    setEditingContact(null);
    setName('');
    setPhone('');
    setRelationship('');
    setIsPrimary(false);
  };

  const handleAdd = () => {
    resetForm();
    setDialogVisible(true);
  };

  const handleEdit = (contact: any) => {
    setEditingContact(contact);
    setName(contact.name);
    setPhone(contact.phone);
    setRelationship(contact.relationship || '');
    setIsPrimary(contact.is_primary);
    setDialogVisible(true);
  };

  const handleDelete = (contact: any) => {
    Alert.alert('Delete Contact', `Are you sure you want to delete ${contact.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(contact.id),
      },
    ]);
  };

  const handleSave = () => {
    if (!name || !phone) {
      Alert.alert('Error', 'Name and phone are required');
      return;
    }

    const data = { name, phone, relationship, is_primary: isPrimary };

    if (editingContact) {
      updateMutation.mutate({ id: editingContact.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {contacts.length === 0 && !isLoading ? (
        <View style={styles.emptyContainer}>
          <Icon name="account-plus-outline" size={64} color={theme.colors.onSurfaceVariant} />
          <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
            No emergency contacts yet
          </Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.onSurfaceVariant }]}>
            Add a contact to receive SOS alerts
          </Text>
        </View>
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <Card.Content>
                <View style={styles.contactHeader}>
                  <View style={styles.contactInfo}>
                    <View style={styles.contactNameRow}>
                      <Text style={[styles.contactName, { color: theme.colors.onSurface }]}>
                        {item.name}
                      </Text>
                      {item.is_primary && (
                        <Text style={[styles.primaryBadge, { color: theme.colors.primary }]}>
                          PRIMARY
                        </Text>
                      )}
                    </View>
                    <Text style={[styles.contactPhone, { color: theme.colors.onSurfaceVariant }]}>
                      {item.phone}
                    </Text>
                    {item.relationship && (
                      <Text
                        style={[styles.contactRelationship, { color: theme.colors.onSurfaceVariant }]}
                      >
                        {item.relationship}
                      </Text>
                    )}
                  </View>
                  <View style={styles.contactActions}>
                    <Button mode="text" onPress={() => handleEdit(item)} compact>
                      Edit
                    </Button>
                    <Button
                      mode="text"
                      onPress={() => handleDelete(item)}
                      textColor={theme.colors.error}
                      compact
                    >
                      Delete
                    </Button>
                  </View>
                </View>
              </Card.Content>
            </Card>
          )}
          contentContainerStyle={styles.listContent}
        />
      )}

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={handleAdd}
        label="Add Contact"
      />

      <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
        <Dialog.Title>{editingContact ? 'Edit Contact' : 'Add Emergency Contact'}</Dialog.Title>
        <Dialog.Content>
          <TextInput
            label="Name"
            value={name}
            onChangeText={setName}
            mode="outlined"
            style={styles.dialogInput}
          />
          <TextInput
            label="Phone"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            mode="outlined"
            style={styles.dialogInput}
          />
          <TextInput
            label="Relationship (optional)"
            value={relationship}
            onChangeText={setRelationship}
            mode="outlined"
            style={styles.dialogInput}
          />
          <Button
            mode={isPrimary ? 'contained' : 'outlined'}
            onPress={() => setIsPrimary(!isPrimary)}
            style={styles.primaryButton}
          >
            {isPrimary ? 'Primary Contact' : 'Set as Primary'}
          </Button>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setDialogVisible(false)}>Cancel</Button>
          <Button onPress={handleSave} mode="contained" loading={createMutation.isPending || updateMutation.isPending}>
            Save
          </Button>
        </Dialog.Actions>
      </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
  },
  card: {
    marginBottom: 12,
  },
  contactHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  contactInfo: {
    flex: 1,
  },
  contactNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  contactName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  primaryBadge: {
    fontSize: 12,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  contactPhone: {
    fontSize: 14,
    marginBottom: 4,
  },
  contactRelationship: {
    fontSize: 12,
  },
  contactActions: {
    flexDirection: 'row',
    gap: 8,
  },
  fab: {
    position: 'absolute',
    bottom: 16,
    right: 16,
  },
  dialogInput: {
    marginBottom: 12,
  },
  primaryButton: {
    marginTop: 8,
  },
});

