export interface Coordinates {
    latitude: number;
    longitude: number;
    timestamp: number;
    speed?: number; // Speed in meters per second
}

export interface AccelerometerData {
    x: number;
    y: number;
    z: number;
    timestamp: number;
}

export interface DrivingEvent {
    type: 'sudden_acceleration' | 'sudden_brake';
    severity: number; // 1-10 scale
    timestamp: number;
    location: Coordinates;
}

export interface RoutePoint {
    coordinates: Coordinates;
    speed: number; // speed in km/h
}

export interface Trip {
    id: string;
    name: string;
    notes: string;
    startTime: number; // Unix timestamp
    endTime: number | null; // null when trip is ongoing
    duration: number; // in seconds
    averageSpeed: number; // in km/h
    drivingScore: number; // 0-100 scale
    route: RoutePoint[];
    events: DrivingEvent[];
    distance: number; // in kilometers
}

// Current trip state for the active trip
export interface ActiveTrip {
    isRunning: boolean;
    startTime: number | null;
    elapsedTime: number;
    currentLocation: Coordinates | null;
    currentSpeed: number;
    routePoints: RoutePoint[];
    events: DrivingEvent[];
}