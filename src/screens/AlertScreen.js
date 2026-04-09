import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity, // Use TouchableOpacity for custom buttons
  StyleSheet,
  ActivityIndicator, // For loading state
  Alert, // For better error/success messages
  LayoutAnimation, // For smooth layout changes
  Platform, // For platform-specific LayoutAnimation
  UIManager, // For LayoutAnimation on Android
} from 'react-native';
import Animated, { FadeIn, SlideInRight, ZoomIn } from 'react-native-reanimated'; // For item animations
import Ionicons from 'react-native-vector-icons/Ionicons'; // For icons
import { alertApi } from '../api';
import useAuthStore from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';


// Enable LayoutAnimation for Android
if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Helper to get icon name based on alert type
const getAlertTypeIcon = (type) => {
  switch (type.toLowerCase()) {
    case 'theft': return 'briefcase';
    case 'assault': return 'hand-right';
    case 'fire': return 'flame';
    case 'medical': return 'medical';
    case 'missing person': return 'person';
    case 'other': return 'alert-circle';
    default: return 'warning';
  }
};

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true); // New loading state for initial fetch
  const [isTriggering, setIsTriggering] = useState(false); // Loading state for trigger button
  const { user } = useAuthStore();

  useEffect(() => {
    fetchAlerts();
    // Optional: Set up an interval to refresh alerts periodically
    // const interval = setInterval(fetchAlerts, 30000); // Refresh every 30 seconds
    // return () => clearInterval(interval);
  }, []);

  const fetchAlerts = async () => {
    setIsLoading(true); // Start loading
    try {
      setError('');
      const response = await alertApi.getAll();
      // Apply LayoutAnimation when new data is set
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setAlerts(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch alerts');
      Alert.alert('Error', err.response?.data?.message || 'Failed to fetch alerts. Please try again later.');
    } finally {
      setIsLoading(false); // End loading
    }
  };

  const handleTriggerAlert = async () => {
    if (isTriggering) return; // Prevent double submission

    setIsTriggering(true); // Start triggering loading
    setError(''); // Clear previous errors

    try {
      await alertApi.trigger({
        trigger_source: 'manual',
        type: 'missing person', // Example type, can be dynamic
        message: 'Mock alert: Missing person reported in a 5km radius.',
        location_lat: 0, // Placeholder
        location_lon: 0, // Placeholder
        radius_km: 5,
      });
      Alert.alert('Success', 'Mock Alert Triggered Successfully!');
      fetchAlerts(); // Refresh the list to show the new alert
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to trigger alert. Please try again.';
      setError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setIsTriggering(false); // End triggering loading
    }
  };

  const renderAlert = ({ item }) => (
    // Use Animated.View for individual item animations
    <Animated.View
      entering={FadeIn.delay(100).duration(500).springify().damping(10)} // Apply a springy fade-in animation
      style={styles.alertCard}
    >
      <View style={styles.alertHeader}>
        <Ionicons name={getAlertTypeIcon(item.type)} size={28} color="#fcd34d" style={styles.alertIcon} />
        <View>
          <Text style={styles.alertType}>{item.type.toUpperCase().replace('_', ' ')}</Text>
          <Text style={styles.alertSource}>Source: {item.trigger_source}</Text>
        </View>
      </View>
      <Text style={styles.alertMessage}>{item.message}</Text>
      <Text style={styles.alertTimestamp}>
        <Ionicons name="time-outline" size={14} color="#a0aec0" />{' '}
        {new Date(item.created_at).toLocaleString()}
      </Text>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Active Alerts</Text>

      {error ? <ErrorMessage message={error} /> : null}

      {user?.role === 'emergency_service' && (
        <TouchableOpacity
          style={styles.triggerButton}
          onPress={handleTriggerAlert}
          disabled={isTriggering}
        >
          {isTriggering ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.triggerButtonText}>Trigger Mock Alert</Text>
          )}
        </TouchableOpacity>
      )}

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.loadingText}>Fetching alerts...</Text>
        </View>
      ) : alerts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="checkmark-circle-outline" size={60} color="#60a5fa" />
          <Text style={styles.emptyText}>No active alerts at the moment.</Text>
          <Text style={styles.emptySubText}>
            Stay safe! New alerts will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={alerts}
          renderItem={renderAlert}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={styles.listContentContainer}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a202c', // Dark background
    padding: 24, // Consistent padding
  },
  header: {
    fontSize: 32, // Larger header
    fontWeight: 'bold',
    color: '#e2e8f0', // Light text
    marginBottom: 25, // More space
    textAlign: 'center',
  },
  triggerButton: {
    backgroundColor: '#ef4444', // Red for alert trigger
    padding: 16,
    borderRadius: 12, // More rounded
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    minHeight: 55, // Ensure consistent height for button with loader
    shadowColor: '#ef4444', // Subtle shadow for pop
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8, // Android shadow
  },
  triggerButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  loadingText: {
    color: '#cbd5e0',
    marginTop: 10,
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
    paddingHorizontal: 20,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 18,
    fontWeight: 'bold',
    color: '#a0aec0',
    marginTop: 15,
  },
  emptySubText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#718096',
    marginTop: 8,
  },
  list: {
    flex: 1,
  },
  listContentContainer: {
    paddingBottom: 20, // Add some padding at the bottom of the list
  },
  alertCard: {
    backgroundColor: '#2d3748', // Dark card background
    borderRadius: 15, // More rounded corners
    padding: 20,
    marginBottom: 15, // Space between cards
    borderWidth: 1,
    borderColor: '#4a5568', // Subtle border
    shadowColor: '#000', // Card shadow for depth
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6, // Android shadow
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  alertIcon: {
    marginRight: 15,
  },
  alertType: {
    fontSize: 20, // Larger alert type
    fontWeight: 'bold',
    color: '#fcd34d', // Amber color for type
  },
  alertSource: {
    fontSize: 14,
    color: '#a0aec0', // Lighter gray for source
    marginTop: 2,
  },
  alertMessage: {
    fontSize: 16,
    color: '#e2e8f0', // Light text for message
    lineHeight: 24, // Better readability
    marginBottom: 12,
  },
  alertTimestamp: {
    fontSize: 13,
    color: '#a0aec0', // Lighter gray for timestamp
    fontStyle: 'italic',
    flexDirection: 'row',
    alignItems: 'center',
  },
});