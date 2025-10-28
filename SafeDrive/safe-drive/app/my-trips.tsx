import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { TripService } from '../services/TripService';
import { Trip } from '../types';

export default function MyTrips() {
  const router = useRouter();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTrips();
  }, []);

  const loadTrips = async () => {
    try {
      const loadedTrips = await TripService.getAllTrips();
      setTrips(loadedTrips);
    } catch (error) {
      console.error('Error loading trips:', error);
      alert('Failed to load trips');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  };

  const handleEdit = (tripId: string) => {
    const trip = trips.find(t => t.id === tripId);
    if (!trip) return;

    Alert.prompt(
      "Edit Trip Name",
      "Enter a new name for this trip:",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Save",
          onPress: async (newName?: string) => {
            if (newName) {
              try {
                const updatedTrip = { ...trip, name: newName };
                await TripService.updateTrip(updatedTrip);
                setTrips(trips.map(t => t.id === tripId ? updatedTrip : t));
              } catch (error) {
                console.error('Error updating trip:', error);
                Alert.alert('Error', 'Failed to update trip');
              }
            }
          }
        }
      ],
      "plain-text",
      trip.name
    );
  };

  const handleDelete = async (tripId: string) => {
    Alert.alert(
      "Delete Trip",
      "Are you sure you want to delete this trip?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await TripService.deleteTrip(tripId);
              setTrips(trips.filter(trip => trip.id !== tripId));
            } catch (error) {
              console.error('Error deleting trip:', error);
              Alert.alert('Error', 'Failed to delete trip');
            }
          }
        }
      ]
    );
  };

  const getDrivingScoreColor = (score: number) => {
    if (score >= 80) return '#4CAF50';
    if (score >= 50) return '#FFC107';
    return '#F44336';
  };

  const renderTripItem = ({ item }: { item: Trip }) => (
    <View style={styles.tripCard}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.tripName}>{item.name || `Trip ${item.id}`}</Text>
          <View style={styles.dateContainer}>
            <MaterialIcons name="access-time" size={20} color="#00c2ff" />
            <Text style={styles.tripDate}>
              {formatDate(item.startTime)}
            </Text>
          </View>
        </View>
        <View style={styles.actionButtons}>
          <Pressable 
            style={[styles.actionButton, styles.editButton]}
            onPress={() => handleEdit(item.id)}
          >
            <MaterialIcons name="edit" size={18} color="#fff" />
          </Pressable>
          <Pressable 
            style={[styles.actionButton, styles.detailsButton]}
            onPress={() => router.push({ pathname: '/(screens)/trip-details', params: { tripId: item.id } })}
          >
            <MaterialIcons name="info-outline" size={18} color="#fff" />
          </Pressable>
          <Pressable 
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleDelete(item.id)}
          >
            <MaterialIcons name="delete-outline" size={18} color="#fff" />
          </Pressable>
        </View>
      </View>
      <View style={styles.tripDetails}>
        <View style={styles.detailRow}>
          <MaterialCommunityIcons name="timer-outline" size={24} color="#00c2ff" />
          <Text style={styles.tripItem}>
            {formatDuration(item.duration)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <MaterialIcons name="directions-car" size={24} color="#00c2ff" />
          <Text style={styles.tripItem}>
            {item.distance.toFixed(2)} km
          </Text>
        </View>
        <View style={styles.detailRow}>
          <MaterialIcons name="speed" size={24} color="#00c2ff" />
          <Text style={styles.tripItem}>
            {item.averageSpeed.toFixed(1)} km/h
          </Text>
        </View>
        <View style={styles.detailRow}>
          <MaterialIcons name="stars" size={24} color={getDrivingScoreColor(item.drivingScore)} />
          <Text style={[styles.tripItem, styles.scoreText, { color: getDrivingScoreColor(item.drivingScore) }]}>
            {item.drivingScore.toFixed(0)}/100
          </Text>
        </View>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text>Loading trips...</Text>
      </View>
    );
  }

  if (trips.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>No trips recorded yet</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Trips</Text>
      <FlatList
        data={trips.sort((a, b) => b.startTime - a.startTime)}
        renderItem={renderTripItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
      />
    </View>
  );
}

// Add trip name to the card header
const renderTripName = (name: string | undefined) => {
  return (
    <Text style={styles.tripName}>
      {name || "Unnamed Trip"}
    </Text>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a2035', // Dark navy blue background
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  editButton: {
    backgroundColor: 'rgba(0, 194, 255, 0.15)',
    borderColor: '#00c2ff',
  },
  detailsButton: {
    backgroundColor: 'rgba(255, 193, 7, 0.15)',
    borderColor: '#ffc107',
  },
  // deleteButton: {
  //   backgroundColor: 'rgba(255, 68, 68, 0.15)',
  //   borderColor: '#ff4444',
  // },
  tripName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 40,
    marginBottom: 20,
    color: '#fff',
    letterSpacing: 0.5,
  },
  listContainer: {
    padding: 16,
  },
  tripCard: {
    backgroundColor: '#242b42', // Lighter blue-grey for cards
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#2d365c',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2d365c',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tripDate: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00c2ff', // Bright cyan for dates
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 68, 68, 0.15)', // Semi-transparent red
    borderWidth: 1,
    borderColor: '#ff4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tripDetails: {
    gap: 14,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(45, 54, 92, 0.3)', // Semi-transparent highlight
    padding: 10,
    borderRadius: 10,
  },
  tripItem: {
    fontSize: 15,
    color: '#e0e0e0', // Light grey for better readability
    flex: 1,
  },
  scoreText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#8c8c8c',
    textAlign: 'center',
    marginTop: 20,
  },
});
