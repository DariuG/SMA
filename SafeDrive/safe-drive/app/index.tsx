import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SafeDrive</Text>
      
      <View style={styles.buttonContainer}>
        <Pressable 
          style={styles.button}
          onPress={() => router.push('./start-trip')}
        >
          <Text style={styles.buttonText}>Start Trip</Text>
        </Pressable>

        <Pressable 
          style={styles.button}
          onPress={() => router.push('./my-trips')}
        >
          <Text style={styles.buttonText}>See My Trips</Text>
        </Pressable>

        <Pressable 
          style={styles.button}
          onPress={() => router.push('./statistics')}
        >
          <Text style={styles.buttonText}>Statistics</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a2035',
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 60,
    marginBottom: 40,
    color: '#fff',
    letterSpacing: 1,
  },
  buttonContainer: {
    padding: 20,
    gap: 20,
  },
  button: {
    backgroundColor: '#242b42',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#2d365c',
  },
  buttonText: {
    color: '#00c2ff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
});
