import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions, SafeAreaView, ScrollView, Alert } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import useAuthStore from '../context/AuthContext';
import { useState, useEffect } from 'react'
import { mapDataApi } from '../api'

const { width, height } = Dimensions.get('window');
const ASPECT_RATIO = width / height;
const LATITUDE_DELTA = 0.0922;
const LONGITUDE_DELTA = LATITUDE_DELTA * ASPECT_RATIO;

const initialRegion = {
  latitude: 6.5244, // Lagos, Nigeria
  longitude: 3.3792,
  latitudeDelta: LATITUDE_DELTA,
  longitudeDelta: LONGITUDE_DELTA,
};



const darkMapStyle = [
  {
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#1d1d1d"
      }
    ]
  },
  {
    "elementType": "labels.text.stroke",
    "stylers": [
      {
        "color": "#1d1d1d"
      }
    ]
  },
  {
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#808080"
      }
    ]
  },
  {
    "featureType": "administrative.locality",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#e0e0e0"
      }
    ]
  },
  {
    "featureType": "poi",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#686868"
      }
    ]
  },
  {
    "featureType": "poi.park",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#263c18"
      }
    ]
  },
  {
    "featureType": "road",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#333333"
      }
    ]
  },
  {
    "featureType": "road",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#aaaaaa"
      }
    ]
  },
  {
    "featureType": "water",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#1c2e4a"
      }
    ]
  },
  {
    "featureType": "water",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#515c6d"
      }
    ]
  }
];


export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuthStore();
  const [ isLoading, setIsLoading ] = useState(true)
  const [error, setError] = useState('');
  const [mapData, setMapData] = useState([])
  

  useEffect(()=>{
    fetchMapData()

  }, [])


  const fetchMapData = async () => {
    setIsLoading(true); // Start loading
    try {
      setError('');
      const response = await mapDataApi.getMapData();
      const items = Array.isArray(response?.data?.data) ? response.data.data : [];
      const mapped = items.map((loc, i) => ({
        id: loc.id ?? `m${i}`,
        latitude: Number(loc.location_lat),
        longitude: Number(loc.location_lon),
        title: loc.type || 'Location',
        description: loc.description,
        // optional: color coding
        type: (loc.type || 'incident').toLowerCase().includes('incident') ? 'emergency' : 'alert',
      }));
      setMapData(mapped);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch map data');
      Alert.alert('Error', err.response?.data?.message || 'Failed to fetch map data. Please try again later.');
    } finally {
      setIsLoading(false); // End loading
    }
  };

  return (
    <SafeAreaView style={styles.fullScreenContainer}>
      {/* /* Top Header Section */} 
        <View style={styles.headerContainer}>
          <View style={styles.userInfo}>
            <Image
          source={{ uri: user?.avatar_url || 'https://placehold.co/50x50/1e293b/f8fafc?text=U' }}
          style={styles.avatar}
            />
            <Text style={styles.userNameText}>
          {user && user.username ? user.username : 'Guest'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.logoutIconContainer}
            onPress={async () => {
            await logout();
            navigation.navigate('Login');
          }}
        >
          <Ionicons name="log-out" size={24} color="#f8fafc" />
        </TouchableOpacity>
      </View>

      {/* Map View - Placed below header and before floating buttons */}
      <MapView
        style={styles.map}
        initialRegion={initialRegion}
        customMapStyle={darkMapStyle}
        provider="google"
      >
        {/* Current User Marker (Central Blue Dot) */}
        <Marker
          coordinate={{ latitude: initialRegion.latitude, longitude: initialRegion.longitude }}
          anchor={{ x: 0.5, y: 0.5 }}
        >
          <View style={styles.currentLocationMarker}>
            <View style={styles.currentLocationPulse} />
          </View>
        </Marker>

        {/* Security Risk Area Markers */}
        {mapData.map(risk => (
          <Marker
            key={risk.id}
            coordinate={{ latitude: risk.latitude, longitude: risk.longitude }}
            title={risk.title}
            description={risk.description}
          >
            <View style={[
              styles.riskMarkerContainer,
              risk.type === 'critical' ? styles.criticalRisk : styles.warningRisk
            ]}>
              <Ionicons
                name="alert-circle"
                size={24}
                color={risk.type === 'emergency' ? '#ef4444' : '#fbbf24'}
              />
            </View>
            <Callout>
              <View style={styles.calloutContainer}>
                <Text style={styles.calloutTitle}>{risk.title}</Text>
                <Text style={styles.calloutDescription}>{risk.description}</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      {/* Buttons Section - Now floating over the map and allowing horizontal overflow */}
      <View style={styles.floatingButtonSectionContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.floatingButtonSectionContent}
        >
          <TouchableOpacity
            style={[styles.actionButton, styles.reportButton]}
            onPress={() => navigation.navigate('IncidentReport')}
          >
            <Text style={styles.actionButtonText}>Report Incident</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.emergencyButton]}
            onPress={() => navigation.navigate('EmergencyReport')}
          >
            <Text style={styles.actionButtonText}>Report Emergency</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.alertsButton]}
            onPress={() => navigation.navigate('Alerts')}
          >
            <Text style={styles.actionButtonText}>View Alerts</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#121212',
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
    backgroundColor: '#1f2937',
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 2,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 2,
    borderColor: '#3b82f6',
  },
  userNameText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#f8fafc',
  },
  logoutIconContainer: {
    padding: 5,
  },
  floatingButtonSectionContainer: {
    position: 'absolute',
    top: 90,
    width: '100%',
    zIndex: 10,
    paddingLeft: 15,
  },
  floatingButtonSectionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
    marginRight: 10,
    minWidth: 150,
  },
  reportButton: {
    backgroundColor: '#2563eb',
  },
  alertsButton: {
    backgroundColor: '#059669',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  map: {
    flex: 1,
    width: '100%',
  },
  currentLocationMarker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#3b82f6',
    borderWidth: 3,
    borderColor: '#bfdbfe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentLocationPulse: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(59, 130, 246, 0.3)',
    position: 'absolute',
  },
  riskMarkerContainer: {
    padding: 5,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  warningRisk: {
    borderColor: '#fbbf24',
  },
  criticalRisk: {
    borderColor: '#ef4444',
  },
  calloutContainer: {
    width: 150,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calloutTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 5,
  },
  calloutDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  emergencyButton: {
    backgroundColor: '#ef4444',
  },
});
