import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { TripService } from '../../services/TripService';
import { Trip } from '../../types';

export default function TripDetails() {
  const { tripId } = useLocalSearchParams();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedNotes, setEditedNotes] = useState('');

  useEffect(() => {
    loadTrip();
  }, [tripId]);

  const loadTrip = async () => {
    if (!tripId) return;
    const loadedTrip = await TripService.getTripById(tripId as string);
    setTrip(loadedTrip);
    setEditedNotes(loadedTrip?.notes || '');
  };

  const handleSaveNotes = async () => {
    if (!trip) return;

    try {
      const updatedTrip = { ...trip, notes: editedNotes };
      await TripService.updateTrip(updatedTrip);
      setTrip(updatedTrip);
      setIsEditing(false);
      Alert.alert('Success', 'Notes saved successfully');
    } catch (error) {
      console.error('Error saving notes:', error);
      Alert.alert('Error', 'Failed to save notes');
    }
  };

  if (!trip) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading trip details...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{trip.name}</Text>
        <View style={styles.notesCard}>
          <View style={styles.notesHeader}>
            <Text style={styles.notesLabel}>Notes</Text>
            {!isEditing ? (
              <Pressable 
                style={styles.editButton}
                onPress={() => setIsEditing(true)}
              >
                <MaterialIcons name="edit" size={20} color="#00c2ff" />
              </Pressable>
            ) : (
              <View style={styles.editActions}>
                <Pressable 
                  style={[styles.actionButton, styles.saveButton]}
                  onPress={handleSaveNotes}
                >
                  <MaterialIcons name="check" size={20} color="#28a745" />
                </Pressable>
                <Pressable 
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={() => {
                    setIsEditing(false);
                    setEditedNotes(trip.notes || '');
                  }}
                >
                  <MaterialIcons name="close" size={20} color="#dc3545" />
                </Pressable>
              </View>
            )}
          </View>
          {isEditing ? (
            <TextInput
              style={styles.notesInput}
              multiline
              value={editedNotes}
              onChangeText={setEditedNotes}
              placeholder="Add your notes here..."
              placeholderTextColor="#666"
            />
          ) : (
            <Text style={styles.notes}>
              {trip.notes || 'No notes added yet.'}
            </Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a2035',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  notesCard: {
    backgroundColor: '#242b42',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#2d365c',
  },
  notesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  notesLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00c2ff',
  },
  notes: {
    fontSize: 16,
    color: '#e0e0e0',
    lineHeight: 24,
  },
  notesInput: {
    fontSize: 16,
    color: '#e0e0e0',
    lineHeight: 24,
    backgroundColor: 'rgba(45, 54, 92, 0.3)',
    borderRadius: 8,
    padding: 12,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  editButton: {
    padding: 8,
  },
  editActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  saveButton: {
    backgroundColor: 'rgba(40, 167, 69, 0.15)',
    borderColor: '#28a745',
  },
  cancelButton: {
    backgroundColor: 'rgba(220, 53, 69, 0.15)',
    borderColor: '#dc3545',
  },
  loadingText: {
    color: '#e0e0e0',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
  },
});