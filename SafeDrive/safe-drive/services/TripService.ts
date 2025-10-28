import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trip } from '../types';

const TRIPS_STORAGE_KEY = '@safe_drive_trips';

export class TripService {
    // Create a new trip
    static async createTrip(trip: Trip): Promise<void> {
        try {
            const existingTrips = await this.getAllTrips();
            const updatedTrips = [...existingTrips, trip];
            await AsyncStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(updatedTrips));
        } catch (error) {
            console.error('Error creating trip:', error);
            throw error;
        }
    }

    // Get all trips
    static async getAllTrips(): Promise<Trip[]> {
        try {
            const tripsJson = await AsyncStorage.getItem(TRIPS_STORAGE_KEY);
            return tripsJson ? JSON.parse(tripsJson) : [];
        } catch (error) {
            console.error('Error getting trips:', error);
            throw error;
        }
    }

    // Get a single trip by ID
    static async getTripById(id: string): Promise<Trip | null> {
        try {
            const trips = await this.getAllTrips();
            return trips.find(trip => trip.id === id) || null;
        } catch (error) {
            console.error('Error getting trip:', error);
            throw error;
        }
    }

    // Update a trip
    static async updateTrip(updatedTrip: Trip): Promise<void> {
        try {
            const trips = await this.getAllTrips();
            const index = trips.findIndex(trip => trip.id === updatedTrip.id);
            if (index !== -1) {
                trips[index] = updatedTrip;
                await AsyncStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(trips));
            }
        } catch (error) {
            console.error('Error updating trip:', error);
            throw error;
        }
    }

    // Delete a trip
    static async deleteTrip(id: string): Promise<void> {
        try {
            const trips = await this.getAllTrips();
            const filteredTrips = trips.filter(trip => trip.id !== id);
            await AsyncStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(filteredTrips));
        } catch (error) {
            console.error('Error deleting trip:', error);
            throw error;
        }
    }

    // Get statistics
    static async getStatistics() {
        try {
            const trips = await this.getAllTrips();
            return {
                totalTrips: trips.length,
                averageScore: trips.reduce((sum, trip) => sum + trip.drivingScore, 0) / trips.length,
                totalDistance: trips.reduce((sum, trip) => sum + trip.distance, 0),
                averageTripDuration: trips.reduce((sum, trip) => sum + trip.duration, 0) / trips.length,
                averageSpeed: trips.reduce((sum, trip) => sum + trip.averageSpeed, 0) / trips.length,
            };
        } catch (error) {
            console.error('Error getting statistics:', error);
            throw error;
        }
    }
}