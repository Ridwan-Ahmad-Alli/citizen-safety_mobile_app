import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import { emergencyApi } from '../api';
import ErrorMessage from '../components/ErrorMessage';

const EMERGENCY_TYPES = [
  { label: 'Medical Emergency', value: 'medical_emergency' },
  { label: 'Fire Emergency', value: 'fire_emergency' },
  { label: 'Crime Emergency', value: 'crime_emergency' },
  { label: 'Disaster Emergency', value: 'disaster_emergency' },
];

const SEVERITY_LEVELS = [
  { label: 'Low', value: 'LOW' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'High', value: 'HIGH' },
  { label: 'Critical', value: 'CRITICAL' },
];

export default function EmergencyReportScreen({ navigation }) {
  const [emergency, setEmergency] = useState({
    type: EMERGENCY_TYPES[0].value,
    description: '',
    location_lat: '',
    location_lon: '',
    severity: SEVERITY_LEVELS[1].value,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const longitudeInputRef = useRef(null);

  // Picked media state
  const [imageAsset, setImageAsset] = useState(null);
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState(null);
  const [videoAsset, setVideoAsset] = useState(null);

  const getCurrentLocation = async () => {
    setLocationLoading(true);
    setError('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationLoading(false);
        setError('Location permission denied. Please enable location services in your device settings.');
        Alert.alert('Permission Denied', 'Location permission is required to auto-detect your location.');
        return;
      }
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeout: 15000,
        maximumAge: 10000,
      });
      const { latitude, longitude } = location.coords;
      setEmergency({
        ...emergency,
        location_lat: latitude.toString(),
        location_lon: longitude.toString(),
      });
      setLocationLoading(false);
      Alert.alert('Success', 'Current location detected and added to the form.');
    } catch (error) {
      setLocationLoading(false);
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
    if (!emergency.type) {
      setError('Please select an emergency type.');
      return;
    }
    if (!emergency.description.trim()) {
      setError('Please provide a description.');
      return;
    }
    if (!emergency.location_lat || !emergency.location_lon) {
      setError('Location is required. Please auto-detect or enter coordinates.');
      return;
    }
    if (!emergency.severity) {
      setError('Please select a severity level.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const hasFiles = !!(imageAsset || recordedAudio || videoAsset);
      if (hasFiles) {
        const form = new FormData();
        form.append('type', emergency.type);
        form.append('description', emergency.description);
        form.append('location_lat', String(parseFloat(emergency.location_lat)));
        form.append('location_lon', String(parseFloat(emergency.location_lon)));
        form.append('severity', emergency.severity);
        if (imageAsset) form.append('image', { uri: imageAsset.uri, name: imageAsset.name, type: imageAsset.type });
        if (recordedAudio) form.append('voice_note', { uri: recordedAudio.uri, name: recordedAudio.name, type: recordedAudio.type });
        if (videoAsset) form.append('video', { uri: videoAsset.uri, name: videoAsset.name, type: videoAsset.type });
        await emergencyApi.submit(form);
      } else {
        await emergencyApi.submit({
          ...emergency,
          location_lat: parseFloat(emergency.location_lat),
          location_lon: parseFloat(emergency.location_lon),
        });
      }
      Alert.alert('Success', 'Emergency reported successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to submit emergency. Please try again.';
      setError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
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
        <Text style={styles.title}>Report Emergency</Text>
        {error ? <ErrorMessage message={error} /> : null}
        <Text style={styles.label}>Emergency Type</Text>
        <View style={styles.pickerRow}>
          {EMERGENCY_TYPES.map((item) => (
            <TouchableOpacity
              key={item.value}
              style={[styles.pickerButton, emergency.type === item.value && styles.pickerButtonSelected]}
              onPress={() => setEmergency({ ...emergency, type: item.value })}
            >
              <Text style={[styles.pickerButtonText, emergency.type === item.value && styles.pickerButtonTextSelected]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Enter emergency description"
          placeholderTextColor="#9ca3af"
          value={emergency.description}
          onChangeText={(text) => setEmergency({ ...emergency, description: text })}
          multiline
          numberOfLines={4}
          maxLength={500}
        />
        <Text style={styles.label}>Location</Text>
        <TouchableOpacity style={styles.autoLocateButton} onPress={getCurrentLocation} disabled={locationLoading || loading}>
          {locationLoading ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Ionicons name="location" size={20} color="#ffffff" />
          )}
          <Text style={styles.autoLocateButtonText}>{locationLoading ? 'Getting Location...' : 'Auto-detect Current Location'}</Text>
        </TouchableOpacity>
        <Text style={styles.subLabel}>Or enter coordinates manually:</Text>
        <TextInput
          style={styles.input}
          placeholder="Latitude"
          placeholderTextColor="#9ca3af"
          value={emergency.location_lat}
          onChangeText={(text) => setEmergency({ ...emergency, location_lat: text })}
          keyboardType="numeric"
          onSubmitEditing={() => longitudeInputRef.current && longitudeInputRef.current.focus()}
        />
        <TextInput
          style={styles.input}
          placeholder="Longitude"
          placeholderTextColor="#9ca3af"
          value={emergency.location_lon}
          onChangeText={(text) => setEmergency({ ...emergency, location_lon: text })}
          keyboardType="numeric"
          ref={longitudeInputRef}
          returnKeyType="done"
        />
        <Text style={styles.label}>Severity</Text>
        <View style={styles.pickerRow}>
          {SEVERITY_LEVELS.map((item) => (
            <TouchableOpacity
              key={item.value}
              style={[styles.pickerButton, emergency.severity === item.value && styles.pickerButtonSelected]}
              onPress={() => setEmergency({ ...emergency, severity: item.value })}
            >
              <Text style={[styles.pickerButtonText, emergency.severity === item.value && styles.pickerButtonTextSelected]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {/* Media upload */}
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
        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.buttonText}>Submit Emergency</Text>}
        </TouchableOpacity>
          {/* Spacer to ensure last fields remain visible above keyboard */}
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
    backgroundColor: '#1a202c',
  },
  scrollViewContent: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  container: {},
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
  pickerRow: {
    flexDirection: 'row',
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  pickerButton: {
    backgroundColor: '#2d3748',
    borderWidth: 1,
    borderColor: '#4a5568',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 10,
    marginBottom: 8,
  },
  pickerButtonSelected: {
    backgroundColor: '#3b82f6',
    borderColor: '#2563eb',
  },
  pickerButtonText: {
    color: '#e2e8f0',
    fontSize: 15,
  },
  pickerButtonTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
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
  autoLocateButton: {
    backgroundColor: '#10b981',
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
  submitButton: {
    backgroundColor: '#ef4444',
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
    marginBottom: 10,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
}); 