import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Image,
  Modal, // Import Modal for custom dropdown
  FlatList, // For rendering dropdown options
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
// Removed Picker as we'll build a custom one
import Ionicons from 'react-native-vector-icons/Ionicons'; // Assuming you have react-native-vector-icons installed
import * as Location from 'expo-location'; // Import Expo Location for location detection

import { incidentApi } from '../api';
import ErrorMessage from '../components/ErrorMessage';

// Define incident types for the custom dropdown
const INCIDENT_TYPES = [
  { label: 'Theft', value: 'theft' },
  { label: 'Assault', value: 'assault' },
  { label: 'Fire', value: 'fire' },
  { label: 'Medical Emergency', value: 'medical' },
  { label: 'Other', value: 'other' }, // Added 'Other' for flexibility
];

export default function IncidentReportScreen({ navigation }) {
  const [incident, setIncident] = useState({
    type: INCIDENT_TYPES[0].value, // Default to the first type
    description: '',
    location_lat: '',
    location_lon: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isPickerVisible, setPickerVisible] = useState(false); // State for custom dropdown visibility
  const [locationLoading, setLocationLoading] = useState(false); // State for location detection loading
  // Media state
  const [imageAsset, setImageAsset] = useState(null);
  const [videoAsset, setVideoAsset] = useState(null);
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState(null);

  const longitudeInputRef = useRef(null);

  // Function to get current location using Expo Location
  const getCurrentLocation = async () => {
    setLocationLoading(true);
    setError('');

    try {
      // Request location permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        setLocationLoading(false);
        setError('Location permission denied. Please enable location services in your device settings.');
        Alert.alert('Permission Denied', 'Location permission is required to auto-detect your location.');
        return;
      }

      // Get current position
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeout: 15000,
        maximumAge: 10000,
      });

      const { latitude, longitude } = location.coords;
      
      setIncident({
        ...incident,
        location_lat: latitude.toString(),
        location_lon: longitude.toString(),
      });
      
      setLocationLoading(false);
      Alert.alert('Success', 'Current location detected and added to the form.');
      
    } catch (error) {
      setLocationLoading(false);
      console.error('Location error:', error);
      
      let errorMessage = 'Failed to get current location.';
      
      if (error.code === 'LOCATION_UNAVAILABLE') {
        errorMessage = 'Location information unavailable. Please check your GPS settings.';
      } else if (error.code === 'TIMEOUT') {
        errorMessage = 'Location request timed out. Please try again.';
      } else if (error.code === 'PERMISSION_DENIED') {
        errorMessage = 'Location permission denied. Please enable location services.';
      }
      
      setError(errorMessage);
      Alert.alert('Location Error', errorMessage);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need media library permissions to select an image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      setImageAsset({ uri: asset.uri, name: asset.fileName || 'image.jpg', type: asset.mimeType || 'image/jpeg' });
    }
  };

  const pickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need media library permissions to select a video.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos, quality: 0.8 });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      setVideoAsset({ uri: asset.uri, name: asset.fileName || 'video.mp4', type: asset.mimeType || 'video/mp4' });
    }
  };

  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Microphone permission is required to record a voice note.');
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      setRecording(recording);
      setIsRecording(true);
    } catch (e) {
      console.log('startRecording error', e);
      Alert.alert('Error', 'Could not start recording.');
    }
  };

  const stopRecording = async () => {
    try {
      if (!recording) return;
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      setIsRecording(false);
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      if (uri) {
        setRecordedAudio({ uri, name: `voice_${Date.now()}.m4a`, type: 'audio/x-m4a' });
      }
    } catch (e) {
      console.log('stopRecording error', e);
      Alert.alert('Error', 'Could not stop recording.');
    }
  };
  const handleSubmit = async () => {
    if (loading) return;

    if (!incident.type) {
      setError('Please select an incident type.');
      return;
    }
    if (!incident.description.trim()) {
      setError('Please provide a description.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const hasFiles = !!(imageAsset || videoAsset || recordedAudio);
      if (hasFiles) {
        const form = new FormData();
        form.append('type', incident.type);
        form.append('description', incident.description);
        if (incident.location_lat) form.append('location_lat', String(parseFloat(incident.location_lat)));
        if (incident.location_lon) form.append('location_lon', String(parseFloat(incident.location_lon)));
        if (imageAsset) form.append('image', { uri: imageAsset.uri, name: imageAsset.name, type: imageAsset.type });
        if (recordedAudio) form.append('voice_note', { uri: recordedAudio.uri, name: recordedAudio.name, type: recordedAudio.type });
        if (videoAsset) form.append('video', { uri: videoAsset.uri, name: videoAsset.name, type: videoAsset.type });
        await incidentApi.submit(form);
      } else {
        await incidentApi.submit({
          ...incident,
          location_lat: incident.location_lat ? parseFloat(incident.location_lat) : null,
          location_lon: incident.location_lon ? parseFloat(incident.location_lon) : null,
        });
      }
      Alert.alert('Success', 'Incident reported successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to submit report. Please try again.';
      setError(errorMessage);
      console.error('Submission error:', err);
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Helper to get the label for the currently selected incident type
  const getSelectedIncidentTypeLabel = () => {
    const selected = INCIDENT_TYPES.find(item => item.value === incident.type);
    return selected ? selected.label : 'Select Type';
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <ScrollView
        style={styles.scrollViewContainer}
        contentContainerStyle={styles.scrollViewContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
      >
      <View style={styles.container}>
        <Text style={styles.title}>Report Incident</Text>
        {error ? <ErrorMessage message={error} /> : null}

        <Text style={styles.label}>Incident Type</Text>
        {/* Custom Dropdown Trigger */}
        <TouchableOpacity
          style={styles.dropdownTrigger}
          onPress={() => setPickerVisible(true)}
        >
          <Text style={styles.dropdownTriggerText}>
            {getSelectedIncidentTypeLabel()}
          </Text>
          <Ionicons name="chevron-down" size={20} color="#a0aec0" />
        </TouchableOpacity>

        {/* Custom Dropdown Modal */}
        <Modal
          visible={isPickerVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setPickerVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPressOut={() => setPickerVisible(false)} // Close modal when tapping outside
          >
            <View style={styles.dropdownModalContent}>
              <FlatList
                data={INCIDENT_TYPES}
                keyExtractor={(item) => item.value}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => {
                      setIncident({ ...incident, type: item.value });
                      setPickerVisible(false);
                    }}
                  >
                    <Text style={[
                      styles.dropdownItemText,
                      incident.type === item.value && styles.dropdownSelectedItemText
                    ]}>
                      {item.label}
                    </Text>
                    {incident.type === item.value && (
                      <Ionicons name="checkmark-circle" size={20} color="#3b82f6" />
                    )}
                  </TouchableOpacity>
                )}
                ItemSeparatorComponent={() => <View style={styles.dropdownItemSeparator} />}
              />
            </View>
          </TouchableOpacity>
        </Modal>

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Enter incident description"
          placeholderTextColor="#9ca3af"
          value={incident.description}
          onChangeText={(text) => setIncident({ ...incident, description: text })}
          multiline
          numberOfLines={4}
          maxLength={500}
        />

        <Text style={styles.label}>Location</Text>
        
        {/* Auto-locate button */}
        <TouchableOpacity
          style={styles.autoLocateButton}
          onPress={getCurrentLocation}
          disabled={locationLoading || loading}
        >
          {locationLoading ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Ionicons name="location" size={20} color="#ffffff" />
          )}
          <Text style={styles.autoLocateButtonText}>
            {locationLoading ? 'Getting Location...' : 'Auto-detect Current Location'}
          </Text>
        </TouchableOpacity>

        {/* Manual location inputs */}
        <Text style={styles.subLabel}>Or enter coordinates manually:</Text>
        <TextInput
          style={styles.input}
          placeholder="Latitude"
          placeholderTextColor="#9ca3af"
          value={incident.location_lat}
          onChangeText={(text) => setIncident({ ...incident, location_lat: text })}
          keyboardType="numeric"
          onSubmitEditing={() => longitudeInputRef.current && longitudeInputRef.current.focus()}
        />
        <TextInput
          style={styles.input}
          placeholder="Longitude"
          placeholderTextColor="#9ca3af"
          value={incident.location_lon}
          onChangeText={(text) => setIncident({ ...incident, location_lon: text })}
          keyboardType="numeric"
          ref={longitudeInputRef}
          returnKeyType="done"
        />

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>Submit Report</Text>
          )}
        </TouchableOpacity>

        {/* Media upload controls */}
        <Text style={styles.label}>Media (Optional)</Text>
        <View style={{ gap: 10 }}>
          <TouchableOpacity style={styles.mediaButton} onPress={pickImage} disabled={loading}>
            <Text style={styles.buttonText}>{imageAsset ? 'Change Image' : 'Add Image'}</Text>
          </TouchableOpacity>
          {imageAsset && (
            <Image source={{ uri: imageAsset.uri }} style={{ width: 100, height: 60, borderRadius: 8, marginBottom: 6 }} />
          )}

          <TouchableOpacity style={styles.mediaButton} onPress={isRecording ? stopRecording : startRecording} disabled={loading}>
            <Text style={styles.buttonText}>{isRecording ? 'Stop Recording' : (recordedAudio ? 'Re-record Voice Note' : 'Record Voice Note')}</Text>
          </TouchableOpacity>
          {recordedAudio && (
            <Text style={{ color: '#cbd5e0' }}>{recordedAudio.name}</Text>
          )}

          <TouchableOpacity style={styles.mediaButton} onPress={pickVideo} disabled={loading}>
            <Text style={styles.buttonText}>{videoAsset ? 'Change Video' : 'Add Video'}</Text>
          </TouchableOpacity>
          {videoAsset && (
            <Text style={{ color: '#cbd5e0' }}>{videoAsset.name}</Text>
          )}
        </View>

        {/* Spacer to keep content above keyboard */}
        <View style={{ height: 40 }} />
      </View>
      </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollViewContainer: {
    flex: 1,
    backgroundColor: '#1a202c', // Dark background for the whole scroll view
  },
  scrollViewContent: {
    flexGrow: 1, // Allows content to grow and scroll
    padding: 24, // Consistent padding for content
    paddingBottom: 40, // Extra padding at the bottom to ensure last elements are not hidden by tabs etc.
    justifyContent: 'center', // Center content if it's not enough to fill screen
  },
  container: {
    // No flex: 1 here, as scrollViewContent handles flexGrow
    // padding is moved to scrollViewContent
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 25,
    color: '#e2e8f0',
    textAlign: 'center',
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    color: '#cbd5e0',
    fontWeight: '500',
  },
  subLabel: {
    fontSize: 14,
    marginBottom: 8,
    color: '#a0aec0',
    fontStyle: 'italic',
  },
  // Auto-locate button styles
  autoLocateButton: {
    backgroundColor: '#10b981', // Green color for location button
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 15,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  autoLocateButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  // Custom Dropdown Styles
  dropdownTrigger: {
    borderWidth: 1,
    borderColor: '#4a5568',
    padding: 16,
    marginBottom: 20,
    borderRadius: 10,
    backgroundColor: '#2d3748',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownTriggerText: {
    color: '#e2e8f0',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)', // Semi-transparent overlay
  },
  dropdownModalContent: {
    backgroundColor: '#2d3748', // Dark background for modal content
    borderRadius: 10,
    width: '80%', // Adjust width as needed
    maxHeight: '60%', // Limit height for scrollability
    overflow: 'hidden', // Ensure border radius applies
    borderWidth: 1,
    borderColor: '#4a5568',
  },
  dropdownItem: {
    padding: 18, // More padding for touchability
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownItemText: {
    color: '#e2e8f0', // Default text color for items
    fontSize: 16,
  },
  dropdownSelectedItemText: {
    fontWeight: 'bold',
    color: '#3b82f6', // Highlight selected item
  },
  dropdownItemSeparator: {
    height: 1,
    backgroundColor: '#4a5568', // Separator line
    marginHorizontal: 10, // Indent separator
  },
  // End Custom Dropdown Styles
  input: {
    borderWidth: 1,
    borderColor: '#4a5568',
    padding: 16,
    marginBottom: 20,
    borderRadius: 10,
    backgroundColor: '#2d3748',
    color: '#e2e8f0',
    fontSize: 16,
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  submitButton: {
    backgroundColor: '#3b82f6',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 15,
  },
  mediaButton: {
    backgroundColor: '#4a5568',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});