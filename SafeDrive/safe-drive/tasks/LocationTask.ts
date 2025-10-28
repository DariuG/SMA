import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

export const LOCATION_TRACKING = 'LOCATION_TRACKING';

// Define the background task
TaskManager.defineTask(LOCATION_TRACKING, async ({ data, error }) => {
    if (error) {
        console.error(error);
        return;
    }
    if (data) {
        const { locations } = data as { locations: Location.LocationObject[] };
        // Process the locations here
        // You'll need to implement a way to store or send this data
        console.log('Location in background: ', locations);
    }
});