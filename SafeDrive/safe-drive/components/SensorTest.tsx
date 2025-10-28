import * as Location from 'expo-location';
import { Accelerometer } from 'expo-sensors';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function SensorTest() {
    const [accelerometerData, setAccelerometerData] = useState({
        x: 0,
        y: 0,
        z: 0
    });

    const [location, setLocation] = useState<{
        latitude: number | null,
        longitude: number | null,
        speed: number | null,
        calculatedSpeed: number | null,
        timestamp: number | null
    }>({
        latitude: null,
        longitude: null,
        speed: null,
        calculatedSpeed: null,
        timestamp: null
    });

    // Function to calculate speed between two points
    const calculateSpeed = (
        lat1: number, 
        lon1: number, 
        lat2: number, 
        lon2: number, 
        time1: number, 
        time2: number
    ): number => {
        // Haversine formula to calculate distance
        const R = 6371e3; // Earth's radius in meters
        const φ1 = lat1 * Math.PI/180;
        const φ2 = lat2 * Math.PI/180;
        const Δφ = (lat2-lat1) * Math.PI/180;
        const Δλ = (lon2-lon1) * Math.PI/180;

        const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ/2) * Math.sin(Δλ/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

        const distance = R * c; // in meters
        const timeSeconds = (time2 - time1) / 1000; // convert ms to seconds
        return (distance / timeSeconds) * 3.6; // convert m/s to km/h
    };

    useEffect(() => {
        // Set up accelerometer
        const accelerometerSubscription = Accelerometer.addListener(data => {
            setAccelerometerData(data);
        });

        // Set up location tracking
        const setupLocation = async () => {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                console.log('Permission denied');
                return;
            }

            const locationSubscription = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.BestForNavigation,
                    timeInterval: 500,     // Update every 0.5 seconds
                    distanceInterval: 0,   // Update as frequently as possible
                    mayShowUserSettingsDialog: true  // Prompt user to enable high accuracy
                },
                (locationData) => {
                    setLocation(prevLocation => {
                        // Calculate speed if we have a previous location
                        const calculatedSpeed = prevLocation.latitude && prevLocation.timestamp ? 
                            calculateSpeed(
                                prevLocation.latitude,
                                prevLocation.longitude!,
                                locationData.coords.latitude,
                                locationData.coords.longitude,
                                prevLocation.timestamp,
                                locationData.timestamp
                            ) : null;

                        return {
                            latitude: locationData.coords.latitude,
                            longitude: locationData.coords.longitude,
                            speed: locationData.coords.speed,
                            calculatedSpeed: calculatedSpeed,
                            timestamp: locationData.timestamp
                        };
                    });
                }
            );

            return locationSubscription;
        };

        const locationSubscription = setupLocation();

        // Cleanup
        return () => {
            accelerometerSubscription.remove();
            locationSubscription.then(sub => sub?.remove());
        };
    }, []);

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Sensor Test</Text>
            
            <View style={styles.sensorBox}>
                <Text style={styles.subtitle}>Accelerometer:</Text>
                <Text>X: {accelerometerData.x.toFixed(2)} m/s²</Text>
                <Text>Y: {accelerometerData.y.toFixed(2)} m/s²</Text>
                <Text>Z: {accelerometerData.z.toFixed(2)} m/s²</Text>
            </View>

            <View style={styles.sensorBox}>
                <Text style={styles.subtitle}>Location:</Text>
                <Text>Latitude: {location.latitude?.toFixed(6) ?? 'N/A'}</Text>
                <Text>Longitude: {location.longitude?.toFixed(6) ?? 'N/A'}</Text>
                <Text>GPS Speed: {location.speed ? `${(location.speed * 3.6).toFixed(1)} km/h` : 'N/A'}</Text>
                <Text>Calculated Speed: {location.calculatedSpeed ? `${location.calculatedSpeed.toFixed(1)} km/h` : 'N/A'}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    subtitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    sensorBox: {
        padding: 15,
        backgroundColor: '#f5f5f5',
        borderRadius: 10,
        marginBottom: 15,
    },
});