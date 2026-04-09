import { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator, // Import ActivityIndicator for the loader
  Alert, // Import Alert for better error display
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import { authApi } from '../api';
import useAuthStore from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage'; // Assuming this component works well with dark theme or can be adjusted

export default function LoginScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false); // New state for loading indicator
  const { login } = useAuthStore();

  const handleLogin = async () => {
    if (!username || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setLoading(true); // Set loading to true when login process starts
    setError(''); // Clear previous errors
    try {
      const response = await authApi.login({ email_or_username: username, password });
      await login(response.data.data, response.data.data.token);
      navigation.navigate('Home');
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Login failed. Please try again.';
      setError(errorMessage);
      Alert.alert('Login Error', errorMessage); // Use Alert for a more prominent error
    } finally {
      setLoading(false); // Set loading to false once the API call is complete (success or failure)
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <Text style={styles.title}>Citizen Safety</Text>
          <Text style={styles.subtitle}>Login to your account</Text>

          {error ? <ErrorMessage message={error} /> : null}

          <TextInput
            style={styles.input}
            placeholder="Email or Username"
            placeholderTextColor="#9ca3af" // Dark theme placeholder color
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#9ca3af" // Dark theme placeholder color
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={styles.forgotPasswordButton}
            onPress={() => navigation.navigate('ForgotPassword')}
          >
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginButton}
            onPress={handleLogin}
            disabled={loading} // Disable button when loading
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" /> // Show loader when loading
            ) : (
              <Text style={styles.loginButtonText}>Login</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.registerText}>
              Don&apos;t have an account? <Text style={styles.registerLink}>Register</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a202c', // Dark background
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
    color: '#e2e8f0', // Light text for dark background
  },
  subtitle: {
    fontSize: 18,
    marginBottom: 30,
    textAlign: 'center',
    color: '#a0aec0', // Slightly dimmer text
  },
  input: {
    borderWidth: 1,
    borderColor: '#4a5568', // Darker border
    padding: 16,
    marginBottom: 20,
    borderRadius: 10,
    backgroundColor: '#2d3748', // Darker input background
    color: '#e2e8f0', // Light text color for input
    fontSize: 16,
  },
  loginButton: {
    backgroundColor: '#3b82f6', // A vibrant blue for the button
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  loginButtonText: {
    color: '#ffffff', // White text for the button
    fontSize: 18,
    fontWeight: 'bold',
  },
  registerText: {
    marginTop: 20,
    textAlign: 'center',
    color: '#cbd5e0', // Light text for the register prompt
    fontSize: 16,
  },
  registerLink: {
    color: '#3b82f6', // Blue link color
    fontWeight: 'bold',
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginBottom: 20,
  },
  forgotPasswordText: {
    color: '#14b8a6', // Teal color to match theme
    fontSize: 14,
  },
});