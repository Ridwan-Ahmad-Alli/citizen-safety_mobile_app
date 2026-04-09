import React from 'react';
import { Text } from 'react-native';

const ErrorMessage = ({ message }) => {
  if (!message) return null;
    return <Text style={{ color: 'red', marginBottom: 8, textAlign: 'center' }}>{message}</Text>;};


export default ErrorMessage;