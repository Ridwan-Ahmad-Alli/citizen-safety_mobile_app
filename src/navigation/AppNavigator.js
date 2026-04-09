import { createStackNavigator } from 'react-navigation-stack';
import { createAppContainer } from 'react-navigation';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegistrationScreen';
import HomeScreen from '../screens/HomeScreen';
import IncidentReportScreen from '../screens/IncidentReportScreen';
import AlertsScreen from '../screens/AlertScreen';
import EmergencyReportScreen from '../screens/EmergencyReportScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';

const AppNavigator = createStackNavigator({
  Login: LoginScreen,
  Register: RegisterScreen,
  ForgotPassword: ForgotPasswordScreen,
  ResetPassword: ResetPasswordScreen,
  Home: HomeScreen,
  IncidentReport: IncidentReportScreen,
  Alerts: AlertsScreen,
  EmergencyReport: EmergencyReportScreen,
}, {
  initialRouteName: 'Login',
  defaultNavigationOptions: {
    headerStyle: {
      backgroundColor: '#2563eb',
    },
    headerTintColor: '#fff',
    headerTitleStyle: {
      fontWeight: 'bold',
    },
  },
});

const AppContainer = createAppContainer(AppNavigator);

export default AppContainer;