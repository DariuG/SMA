import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SensorService } from '../services/SensorService';
import { TripService } from '../services/TripService';
import { DrivingEvent, RoutePoint, Trip } from '../types';

interface TripSummary {
  duration: string;
  startTime: string;
  endTime: string;
  averageSpeed: number;
  drivingScore: number;
  distance: number;
}

export default function StartTrip() {
  const [isTracking, setIsTracking] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [tripEvents, setTripEvents] = useState<DrivingEvent[]>([]);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [tripSummary, setTripSummary] = useState<TripSummary | null>(null);

  // Timer for elapsed time
  useEffect(() => {
    let intervalId: number | undefined;
    if (isTracking) {
      intervalId = window.setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [isTracking]);

  // Format elapsed time as HH:MM:SS
  const formatTime = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startTrip = async () => {
    try {
      setIsTracking(true);
      setElapsedTime(0);
      setTripEvents([]);
      setRoutePoints([]);
      setTripSummary(null);

      // Start location tracking
      const stopLocationTracking = await SensorService.startLocationTracking(
        (location) => {
          const newRoutePoint: RoutePoint = {
            coordinates: location,
            speed: (location.speed || 0) * 3.6 // Convert m/s to km/h
          };
          setRoutePoints((prev) => [...prev, newRoutePoint]);
        }
      );

      // Start accelerometer tracking
      const stopAccelerometerTracking = SensorService.startAccelerometerTracking(
        (event) => {
          // Add the latest location to the event
          const eventWithLocation = {
            ...event,
            location: routePoints[routePoints.length - 1]?.coordinates || null,
          };
          setTripEvents((prev) => [...prev, eventWithLocation]);
        }
      );

      // Store cleanup functions
      return () => {
        stopLocationTracking();
        stopAccelerometerTracking();
      };
    } catch (error) {
      console.error('Error starting trip:', error);
      setIsTracking(false);
    }
  };

  const endTrip = useCallback(() => {
    setIsTracking(false);

    // Calculate trip statistics
    const routeStats = SensorService.calculateRouteStatistics(routePoints);
    const drivingScore = SensorService.calculateDrivingScore(
      tripEvents,
      elapsedTime
    );

    // Create trip summary
    const summary: TripSummary = {
      duration: formatTime(elapsedTime),
      startTime: new Date(routePoints[0]?.coordinates.timestamp || Date.now()).toLocaleTimeString(),
      endTime: new Date().toLocaleTimeString(),
      averageSpeed: routeStats.averageSpeed,
      drivingScore: drivingScore,
      distance: routeStats.distance,
    };

    setTripSummary(summary);
  }, [elapsedTime, routePoints, tripEvents]);

  const [isSaving, setIsSaving] = useState(false);

  const saveTrip = async () => {
    try {
      setIsSaving(true);
      
      const tripId = Date.now().toString();
      const tripData: Trip = {
        id: tripId,
        name: `Trip ${new Date().toLocaleDateString()}`,
        notes: '',
        startTime: new Date(routePoints[0]?.coordinates.timestamp || Date.now()).getTime(),
        endTime: new Date().getTime(),
        duration: elapsedTime,
        averageSpeed: tripSummary!.averageSpeed,
        drivingScore: tripSummary!.drivingScore,
        route: routePoints,
        events: tripEvents,
        distance: tripSummary!.distance
      };

      await TripService.createTrip(tripData);
      alert('Trip saved successfully!');
      setTripSummary(null); // Return to start screen
    } catch (error) {
      console.error('Error saving trip:', error);
      alert('Failed to save trip. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (tripSummary) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Trip Summary</Text>
        <View style={styles.summaryContainer}>
          <Text style={styles.summaryItem}>Duration: {tripSummary.duration}</Text>
          <Text style={styles.summaryItem}>Start Time: {tripSummary.startTime}</Text>
          <Text style={styles.summaryItem}>End Time: {tripSummary.endTime}</Text>
          <Text style={styles.summaryItem}>
            Average Speed: {tripSummary.averageSpeed.toFixed(1)} km/h
          </Text>
          <Text style={styles.summaryItem}>
            Distance: {tripSummary.distance.toFixed(2)} km
          </Text>
          <Text style={styles.summaryItem}>
            Driving Score: {tripSummary.drivingScore.toFixed(0)}/100
          </Text>
        </View>
        
        <View style={styles.buttonContainer}>
          <Pressable 
            style={[styles.button, styles.saveButton]} 
            onPress={saveTrip}
            disabled={isSaving}
          >
            <Text style={styles.buttonText}>
              {isSaving ? 'Saving...' : 'Save Trip'}
            </Text>
          </Pressable>

          <Pressable 
            style={styles.button} 
            onPress={() => setTripSummary(null)}
          >
            <Text style={styles.buttonText}>Start New Trip</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {isTracking ? 'Trip in Progress' : 'Start a New Trip'}
      </Text>
      
      {isTracking && (
        <View style={styles.timerContainer}>
          <Text style={styles.timer}>{formatTime(elapsedTime)}</Text>
          <Text style={styles.eventsCount}>
            Events recorded: {tripEvents.length}
          </Text>
        </View>
      )}

      <Pressable
        style={[styles.button, isTracking && styles.endButton]}
        onPress={isTracking ? endTrip : startTrip}
      >
        <Text style={styles.buttonText}>
          {isTracking ? 'End Trip' : 'Start Trip'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#1a2035',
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
  button: {
    backgroundColor: '#242b42',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    elevation: 4,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#2d365c',
  },
  buttonContainer: {
    flexDirection: 'column',
    gap: 16,
    marginTop: 20,
  },
  saveButton: {
    backgroundColor: 'rgba(40, 167, 69, 0.15)',
    borderColor: '#28a745',
  },
  endButton: {
    backgroundColor: 'rgba(220, 53, 69, 0.15)',
    borderColor: '#DC3545',
  },
  buttonText: {
    color: '#00c2ff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  timerContainer: {
    alignItems: 'center',
    marginVertical: 30,
    backgroundColor: '#242b42',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2d365c',
  },
  timer: {
    fontSize: 45,
    fontWeight: 'bold',
    color: '#00c2ff',
    marginBottom: 16,
    letterSpacing: 2,
  },
  eventsCount: {
    fontSize: 16,
    color: '#e0e0e0',
  },
  summaryContainer: {
    backgroundColor: '#242b42',
    padding: 24,
    borderRadius: 16,
    marginVertical: 20,
    borderWidth: 1,
    borderColor: '#2d365c',
  },
  summaryItem: {
    fontSize: 16,
    marginVertical: 8,
    color: '#e0e0e0',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(45, 54, 92, 0.3)',
    borderRadius: 8,
  },
});