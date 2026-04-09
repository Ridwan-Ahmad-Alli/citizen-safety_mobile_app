import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient'; // For button gradients
import { Ionicons } from '@expo/vector-icons'; // For password visibility icon

import { authApi } from '../api'; // Assuming correct path
import ErrorMessage from '../components/ErrorMessage'; // Assuming correct path

export default function RegisterScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // State for password visibility
  const [showConfirmPassword, setShowConfirmPassword] = useState(false); // State for confirm password visibility

  // Animation for input focus
  const emailFocusAnim = useRef(new Animated.Value(0)).current;
  const usernameFocusAnim = useRef(new Animated.Value(0)).current;
  const passwordFocusAnim = useRef(new Animated.Value(0)).current;
  const confirmPasswordFocusAnim = useRef(new Animated.Value(0)).current;

  const handleFocus = (animValue) => {
    Animated.timing(animValue, {
      toValue: 1,
      duration: 200,
      easing: Easing.ease,
      useNativeDriver: false,
    }).start();
  };

  const handleBlur = (animValue) => {
    Animated.timing(animValue, {
      toValue: 0,
      duration: 200,
      easing: Easing.ease,
      useNativeDriver: false,
    }).start();
  };

  const getBorderColor = (animValue) => animValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['#334155', '#3b82f6'], // slate-700 to blue-500
  });

  // Basic password strength validation (client-side hint)
  const isPasswordValid = (pwd) => pwd.length >= 8; // Example: Minimum 8 characters

  const handleRegister = async () => {
    if (loading) return;

    setError(''); // Clear previous errors
    if (!email.trim() || !username.trim() || !password.trim() || !confirmPassword.trim()) {
      setError('All fields are required.');
      return;
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!isPasswordValid(password)) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);

    try {
      const response = await authApi.register({ email, username, password, role: 'citizen' });

      if (response){
        Alert.alert('Success', 'Registration successful! Please log in.', [
          { text: 'OK', onPress: () => navigation.navigate('Login') }
        ]);
      }

      
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Registration failed. Please try again.';
      setError(errorMessage);
      console.error('Registration error:', err);
      Alert.alert('Registration Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoidingContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.container}>
        <Text style={styles.title}>
          Citizen Safety
        </Text>
        <Text style={styles.subtitle}>
          Create your account
        </Text>

        <ErrorMessage message={error} style={styles.errorMessage} />

        <Animated.View style={[styles.inputWrapper, { borderColor: getBorderColor(emailFocusAnim) }]}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#94a3b8"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            onFocus={() => handleFocus(emailFocusAnim)}
            onBlur={() => handleBlur(emailFocusAnim)}
            keyboardAppearance="dark"
            editable={!loading}
            textContentType="emailAddress"
          />
        </Animated.View>

        <Animated.View style={[styles.inputWrapper, { borderColor: getBorderColor(usernameFocusAnim) }]}>
          <TextInput
            style={styles.input}
            placeholder="Username"
            placeholderTextColor="#94a3b8"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none" // This disables automatic capitalization
            autoCorrect={false} // Also disables autocorrect, which can sometimes change input
            onFocus={() => handleFocus(usernameFocusAnim)}
            onBlur={() => handleBlur(usernameFocusAnim)}
            keyboardAppearance="dark"
            editable={!loading}
            textContentType="username" // Optional: helps on iOS
          />
        </Animated.View>

        <Animated.View style={[styles.inputWrapper, { borderColor: getBorderColor(passwordFocusAnim) }]}>
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#94a3b8"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            onFocus={() => handleFocus(passwordFocusAnim)}
            onBlur={() => handleBlur(passwordFocusAnim)}
            keyboardAppearance="dark"
            editable={!loading}
          />
          <TouchableOpacity
            style={styles.passwordToggle}
            onPress={() => setShowPassword(!showPassword)}
            disabled={loading}
          >
            <Ionicons
              name={showPassword ? 'eye-off' : 'eye'}
              size={24}
              color="#a0aec0"
            />
          </TouchableOpacity>
        </Animated.View>
        {password.length > 0 && (
            <Text style={[
                styles.passwordHint,
                isPasswordValid(password) ? styles.passwordHintValid : styles.passwordHintInvalid
            ]}>
                {isPasswordValid(password) ? 'Password is strong enough' : 'Password must be at least 8 characters.'}
            </Text>
        )}

        <Animated.View style={[styles.inputWrapper, { borderColor: getBorderColor(confirmPasswordFocusAnim) }]}>
          <TextInput
            style={styles.input}
            placeholder="Confirm Password"
            placeholderTextColor="#94a3b8"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirmPassword}
            onFocus={() => handleFocus(confirmPasswordFocusAnim)}
            onBlur={() => handleBlur(confirmPasswordFocusAnim)}
            keyboardAppearance="dark"
            editable={!loading}
          />
          <TouchableOpacity
            style={styles.passwordToggle}
            onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            disabled={loading}
          >
            <Ionicons
              name={showConfirmPassword ? 'eye-off' : 'eye'}
              size={24}
              color="#a0aec0"
            />
          </TouchableOpacity>
        </Animated.View>

        <TouchableOpacity
          style={styles.registerButton}
          onPress={handleRegister}
          disabled={loading}
          activeOpacity={0.7}
        >
          <LinearGradient
            colors={loading ? ['#60a5fa', '#3b82f6'] : ['#3b82f6', '#2563eb']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.registerButtonGradient}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.registerButtonText}>Register</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')} disabled={loading}>
          <Text style={styles.loginText}>
            Already have an account?{' '}
            <Text style={styles.loginLink}>Login</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoidingContainer: {
    flex: 1,
    backgroundColor: '#121212',
  },
  container: {
    flex: 1,
    padding: 30,
    justifyContent: 'center',
    backgroundColor: '#1a202c',
    borderRadius: 20,
    marginHorizontal: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
    color: '#e2e8f0',
  },
  subtitle: {
    fontSize: 18,
    marginBottom: 30,
    textAlign: 'center',
    color: '#a0aec0',
  },
  errorMessage: {
    marginBottom: 15,
    textAlign: 'center',
  },
  inputWrapper: {
    borderWidth: 2,
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    backgroundColor: '#2d3748',
    flexDirection: 'row', // For password toggle
    alignItems: 'center', // For password toggle
    paddingRight: 15, // Space for the eye icon
  },
  input: {
    flex: 1, // Allow input to take up available space
    paddingVertical: 14,
    paddingHorizontal: 18,
    fontSize: 16,
    color: '#e2e8f0',
  },
  passwordToggle: {
    paddingLeft: 10, // Space between input text and icon
  },
  passwordHint: {
      fontSize: 13,
      marginTop: -10, // Pull it up closer to the password field
      marginBottom: 15,
      paddingLeft: 5,
  },
  passwordHintValid: {
      color: '#34d399', // Green-400
  },
  passwordHintInvalid: {
      color: '#f87171', // Red-400
  },
  registerButton: { // Renamed from loginButton for clarity
    width: '100%',
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  registerButtonGradient: { // Renamed from loginButtonGradient
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    overflow: 'hidden',
  },
  registerButtonText: { // Renamed from loginButtonText
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loginText: { // Renamed from registerText for clarity
    marginTop: 10,
    textAlign: 'center',
    color: '#a0aec0',
    fontSize: 15,
  },
  loginLink: { // Renamed from registerLink for clarity
    color: '#3b82f6',
    fontWeight: 'bold',
  },
});
