# Citizen Safety: Mobile App

The citizen-facing mobile app for **Citizen Safety**, a platform that lets members of the public in Nigeria report incidents and raise emergency alerts, with their location attached, to the emergency services who respond to them.

The project was developed as my MSc Cyber Security dissertation, *A Software for Citizen Safety*, at Nottingham Trent University (2025), supervised by Dr Richard Otuka. It was designed with security and privacy built in from the start.

## The Citizen Safety platform

The platform is made up of three repositories that work together:

| Repository | Role |
|---|---|
| **citizen-safety_mobile_app** (this repository) | React Native app used by citizens to report incidents and emergencies |
| [citizen-safety_backend](https://github.com/Ridwan-Ahmad-Alli/citizen-safety_backend) | FastAPI and PostgreSQL REST API that stores reports and enforces access control |
| [citizen-safety_admin_web](https://github.com/Ridwan-Ahmad-Alli/citizen-safety_admin_web) | Angular dashboard used by emergency services and administrators |

A demonstration of the responder dashboard is live at [citizen-safety.netlify.app](https://citizen-safety.netlify.app/auth/login).

## Features

- **Accounts:** registration, login and password reset. Sessions use a signed token held in the device's storage and sent with every request.
- **Home map:** a Google Map centred on the user's current position, showing reported incidents, alerts and emergencies nearby.
- **Incident reporting:** a short form that captures the type of incident (theft, assault, fire, medical emergency or other) and a description, attaches the device's GPS location automatically, and accepts optional photo, video or recorded audio evidence.
- **Emergency reporting:** a faster route for urgent situations that need an immediate response.
- **Alerts:** a screen listing current safety alerts.

## Tech stack

- [Expo](https://expo.dev) SDK 53 with React Native 0.79 and React 19
- React Navigation (native stack and bottom tabs)
- Axios for API calls, with an interceptor that adds the auth token
- `react-native-maps` with the Google Maps provider, and `expo-location` for GPS
- `expo-image-picker` and `expo-av` for photo, video and audio evidence
- NativeWind (Tailwind CSS) for styling
- EAS Build for Android builds

## Project structure

```
app/index.js                 App entry point
src/api/index.js             Axios client and API base URL
src/context/AuthContext.js   Login state and token handling
src/navigation/              App navigator
src/screens/                 Login, Registration, Home, IncidentReport,
                             EmergencyReport, Alerts, ForgotPassword, ResetPassword
src/components/              Shared UI components
app.json, eas.json           Expo and EAS build configuration
```

## Getting started

You will need Node.js 18 or later, and either the Expo Go app on an Android phone or an Android emulator.

```bash
git clone https://github.com/Ridwan-Ahmad-Alli/citizen-safety_mobile_app.git
cd citizen-safety_mobile_app
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `a` to open the Android emulator.

### Pointing the app at a backend

The API address is set in `src/api/index.js`:

```js
export const BASE_URL = 'https://citizen-safety-backend.onrender.com/api/';
```

To use a backend running on your own computer, replace it with your computer's local network address, for example `http://192.168.1.20:8000/api/`.

### Google Maps key

Android map tiles need a Google Maps API key, set under `android.config.googleMaps.apiKey` in `app.json`. Use your own key, restricted in Google Cloud Console to this app's package name and signing certificate.

### Building an APK

```bash
npm install -g eas-cli
eas build --platform android --profile preview
```

## Security and privacy

- Every request after login carries a signed token, and the backend checks the user's role before allowing any action.
- Location is only read when the user is making a report.
- All traffic to the hosted backend uses HTTPS.
- The design follows the principles of the Nigeria Data Protection Act 2023, collecting only the data needed to respond to a report.

## Testing

The system passed all 29 of its functional test cases during the dissertation evaluation. In user acceptance testing with 18 participants, all rated it reliable and 17 (94%) said it served its purpose.

## Author

**Ridwan-Ahmad Opeyemi Alli**, MSc Cyber Security, Nottingham Trent University
GitHub: [@Ridwan-Ahmad-Alli](https://github.com/Ridwan-Ahmad-Alli)
