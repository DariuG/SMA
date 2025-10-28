import * as Location from 'expo-location';
import { DeviceMotion } from 'expo-sensors';
import {
    Coordinates,
    DrivingEvent,
    RoutePoint
} from '../types';

export class SensorService {
    // Thresholds in m/s² (9.81 m/s² = 1g)
    private static ACCELERATION_THRESHOLD = 2.94; // 0.3g - moderate acceleration
    private static BRAKING_THRESHOLD = -2.94;    // -0.3g - moderate braking
    private static NOISE_THRESHOLD = 1.0;        // 0.1g - minimum threshold to filter noise
    private static SAMPLE_SIZE = 10;             // Number of samples to average
    
    private static accelerationBuffer: number[] = [];

    // Start location tracking
    static async startLocationTracking(
        onLocationUpdate: (location: Coordinates) => void
    ): Promise<() => void> {
        const { status } = await Location.requestForegroundPermissionsAsync();
        
        if (status !== 'granted') {
            throw new Error('Location permission denied');
        }

        const subscription = await Location.watchPositionAsync(
            {
                // Use highest possible accuracy for navigation
                accuracy: Location.Accuracy.BestForNavigation,
                // Get updates every 500ms
                timeInterval: 500,
                // Update as soon as any movement is detected
                distanceInterval: 0,
                // Prompt user to enable high accuracy mode if needed
                mayShowUserSettingsDialog: true
            },
            (location) => {
                onLocationUpdate({
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                    timestamp: location.timestamp,
                    speed: location.coords.speed || 0, // Get speed from location data
                });
            }
        );

        return () => subscription.remove();
    }

    // Start accelerometer tracking
    static startAccelerometerTracking(
        onAccelerationEvent: (event: DrivingEvent) => void
    ): () => void {
        // Clear the buffer when starting new tracking
        this.accelerationBuffer = [];
        
        DeviceMotion.setUpdateInterval(100); // 10 times per second

        const subscription = DeviceMotion.addListener((deviceMotion) => {
            if (!deviceMotion.acceleration) return;
            const { x, y, z } = deviceMotion.acceleration; // Already gravity-compensated
            const timestamp = Date.now();

            // Calculate the magnitude of acceleration in the horizontal plane
            // This works regardless of phone orientation because userAcceleration
            // is already in the device's coordinate system
            const acceleration = Math.sqrt(x * x + y * y);
            const direction = y > Math.abs(x) ? 1 : -1; // Determine forward/backward
            const signedAcceleration = acceleration * direction;
            
            // Add to buffer for smoothing
            this.accelerationBuffer.push(signedAcceleration);

            // Only process when we have enough samples
            if (this.accelerationBuffer.length >= this.SAMPLE_SIZE) {
                // Calculate average acceleration from buffer
                const avgAcceleration = this.accelerationBuffer.reduce((a, b) => a + b) / this.SAMPLE_SIZE;
                this.accelerationBuffer = []; // Clear buffer after processing

                // Only trigger if average acceleration is above noise threshold
                if (Math.abs(avgAcceleration) > this.NOISE_THRESHOLD) {
                    if (avgAcceleration > this.ACCELERATION_THRESHOLD) {
                        onAccelerationEvent({
                            type: 'sudden_acceleration',
                            severity: this.calculateSeverity(avgAcceleration),
                            timestamp,
                            location: null as any,
                        });
                    } else if (avgAcceleration < this.BRAKING_THRESHOLD) {
                        onAccelerationEvent({
                            type: 'sudden_brake',
                            severity: this.calculateSeverity(Math.abs(avgAcceleration)),
                            timestamp,
                            location: null as any,
                        });
                    }
                }
            }
        });

        return () => subscription.remove();
    }

    // Calculate driving score based on events
    static calculateDrivingScore(events: DrivingEvent[], duration: number): number {
        if (events.length === 0) return 100;

        // Base score starts at 100
        let score = 100;

        // Calculate weight based on trip duration (longer trips are more forgiving)
        const durationHours = duration / 3600;
        const durationWeight = Math.min(1, 1 / Math.sqrt(durationHours));

        // Calculate impact of each event based on its severity
        const eventImpacts = events.map(event => {
            // Exponential penalty based on severity (harsher on severe events)
            const severityImpact = Math.pow(event.severity, 1.5);
            return severityImpact;
        });

        // Sum all impacts
        const totalImpact = eventImpacts.reduce((sum, impact) => sum + impact, 0);

        // Apply duration weight to the total impact
        const weightedImpact = totalImpact * durationWeight;

        // Subtract from base score with diminishing returns
        score -= Math.min(100, weightedImpact);

        // Ensure score is between 0 and 100
        return Math.max(0, Math.min(100, score));
    }

    // Calculate route statistics
    static calculateRouteStatistics(routePoints: RoutePoint[]) {
        if (routePoints.length < 2) {
            return {
                distance: 0,
                averageSpeed: 0,
            };
        }

        let totalDistance = 0;
        const MIN_DISTANCE_THRESHOLD = 0.001; // 1 meter in kilometers

        // Calculate total elapsed time from first to last point
        const totalTime = (routePoints[routePoints.length - 1].coordinates.timestamp - 
                          routePoints[0].coordinates.timestamp) / 1000; // Convert to seconds

        for (let i = 1; i < routePoints.length; i++) {
            const distance = this.calculateDistance(
                routePoints[i-1].coordinates,
                routePoints[i].coordinates
            );

            // Only add to distance if it's above the minimum threshold
            if (distance > MIN_DISTANCE_THRESHOLD) {
                totalDistance += distance;
            }
        }

        // Calculate average speed in km/h using total elapsed time
        const averageSpeed = totalTime > 0 ? (totalDistance / totalTime) * 3600 : 0;

        return {
            distance: totalDistance,
            averageSpeed: averageSpeed,
        };
    }

    private static calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
        // Haversine formula to calculate distance between two points
        const R = 6371; // Earth's radius in km
        const dLat = this.toRad(coord2.latitude - coord1.latitude);
        const dLon = this.toRad(coord2.longitude - coord1.longitude);
        const lat1 = this.toRad(coord1.latitude);
        const lat2 = this.toRad(coord2.latitude);

        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.sin(dLon/2) * Math.sin(dLon/2) * Math.cos(lat1) * Math.cos(lat2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c;
    }

    private static toRad(value: number): number {
        return value * Math.PI / 180;
    }

    private static calculateSeverity(acceleration: number): number {
        // Convert acceleration to g force
        const gForce = acceleration / 9.81;
        
        // Scale severity based on g-force ranges:
        // 0.3g (threshold) = severity 1
        // 0.5g = severity 5
        // 0.8g or more = severity 10
        const severity = Math.floor((gForce - 0.3) * 20);
        
        return Math.max(1, Math.min(10, severity));
    }
}