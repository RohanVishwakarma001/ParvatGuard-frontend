# ParvatGuard Mobile App

React Native + Expo mobile app for personal safety during trekking.

## Tech Stack

- **Framework**: React Native (Expo managed workflow)
- **Language**: TypeScript
- **Navigation**: React Navigation (Stack + Tabs)
- **State Management**: React Context + React Query
- **UI**: React Native Paper
- **Offline Storage**: SQLite (expo-sqlite) + MMKV
- **Background Tasks**: expo-background-fetch, expo-task-manager
- **Location**: expo-location
- **Battery**: expo-battery
- **Testing**: Jest + React Native Testing Library

## Features

- **Authentication**: Register/Login with JWT tokens
- **Profile Management**: User profile and emergency contacts
- **Trek Packs**: Browse and download offline trek packs
- **Offline Packs**: Store map images, coordinates, and tips locally
- **SOS Button**: Global floating SOS button with SMS integration
- **Store-and-Forward Queue**: Offline alert queue with background retry
- **Battery Monitoring**: Low battery alerts with SMS
- **Location Tracking**: GPS location with path validation
- **On-Path Validation**: Check if user is on the correct trek path
- **Settings**: Configure battery threshold, background retry, location permissions

## Project Structure

```
frontend-expo/
├── src/
│   ├── components/      # Reusable components (SOS button, loading screen)
│   ├── config/          # Configuration (API, storage, database)
│   ├── context/         # React Context providers (Auth)
│   ├── navigation/      # Navigation setup
│   ├── screens/         # App screens
│   │   ├── auth/        # Login, Register
│   │   ├── home/        # Home screen
│   │   ├── treks/       # Treks list, Trek detail
│   │   ├── offline/     # Offline packs manager
│   │   ├── location/    # Location check screen
│   │   ├── profile/     # Profile, Emergency contacts
│   │   └── settings/    # Settings screen
│   ├── services/        # Business logic
│   │   ├── api.ts       # API client
│   │   ├── offlineQueue.ts  # Store-and-forward queue
│   │   ├── location.ts  # Location service
│   │   ├── sms.ts       # SMS composer
│   │   ├── battery.ts   # Battery monitoring
│   │   └── pathValidation.ts  # On-path validation algorithm
│   └── utils/           # Utilities (logger, etc.)
├── App.tsx              # App entry point
└── package.json
```

## Quick Start

### Prerequisites

- Node.js 20+
- npm or yarn
- Expo CLI: `npm install -g expo-cli`
- iOS Simulator (macOS) or Android Emulator

### Installation

```bash
cd frontend-expo
npm install
```

### Environment Setup

1. Create `.env` file (optional - defaults to localhost):

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api
```

### Running the App

#### Development

```bash
# Start Expo dev server
npm start

# Or run on specific platform
npm run ios      # iOS
npm run android  # Android
npm run web      # Web (limited functionality)
```

#### Testing

```bash
npm test              # Run tests
npm run test:watch    # Watch mode
```

#### Linting

```bash
npm run lint          # Lint code
npm run lint:fix      # Fix linting errors
npm run typecheck     # TypeScript type checking
```

## Key Implementation Details

### Offline Storage

**SQLite (expo-sqlite)**: Used for structured data
- Offline packs (downloaded trek data)
- Store-and-forward alert queue
- Location history (optional)

**MMKV (react-native-mmkv)**: Used for key-value storage
- Auth tokens (access + refresh)
- User profile cache
- App settings

**Note**: For production, consider encrypting sensitive data in SQLite. expo-sqlite does not support encryption by default.

### Store-and-Forward Queue

When the app is offline, alerts are stored in SQLite and retried when network returns via:
- **expo-background-fetch**: Allows retries even when app is closed
- **expo-task-manager**: Defines background tasks for queue processing

**Security Note**: Alert payloads contain location data. Consider encrypting the payload column before storing.

### Location Services

- **Foreground Location**: Required for SOS alerts and path validation
- **Background Location**: Optional, requires explicit user consent
- **Permission Handling**: App requests permissions with clear explanations

**Security Note**: Location data is sensitive. The app only requests background location if the user explicitly enables it in settings.

### Battery Monitoring

- Monitors battery level continuously
- Sends low battery alert when threshold is reached (default 20%)
- Opens SMS composer with location and battery level
- Queues alert for store-and-forward

### SMS Integration

- **Primary**: Opens device's SMS composer (user reviews before sending)
- **Fallback**: If SMS permission denied, shows message in modal with copy-to-clipboard
- **Server-side**: Optional Twilio integration (backend configurable)

**Security Note**: SMS contains location data. The app uses the device's SMS composer so users can review before sending.

### On-Path Validation Algorithm

1. Check if user is within bounding box of trek start/end coordinates
2. If yes, compute distance to nearest point on polyline (if available)
3. Use Haversine formula for distance calculation
4. Threshold: 100 meters (configurable)

## Testing

Example test:

```typescript
import { render, screen } from '@testing-library/react-native';
import { HomeScreen } from '../screens/home/HomeScreen';

test('renders home screen', () => {
  render(<HomeScreen />);
  expect(screen.getByText('ParvatGuard')).toBeTruthy();
});
```

## Environment Variables

See `.env.sample` for available options:

- `EXPO_PUBLIC_API_URL`: Backend API URL (default: `http://localhost:3000`)
- `EXPO_PUBLIC_API_BASE_URL`: Backend API base path (default: `http://localhost:3000/api`)

## Debug Screen (Development Only)

A debug screen is available in development mode (when `__DEV__ === true`):
- Simulate offline mode
- View pending queue
- Trigger low battery alert
- Test location services

## Permissions

The app requires:
- **Location**: For SOS alerts and path validation
- **SMS**: For emergency SMS alerts (opens SMS composer)
- **Battery**: For low battery monitoring (usually automatic)
- **Background Refresh**: For offline queue retry (optional)

## Security & Privacy

- **Minimal PII**: Only email, name, phone stored
- **Local Encryption**: Consider encrypting sensitive local data
- **GDPR**: User can delete account and all associated data
- **Location Data**: Only used for SOS and path validation
- **No Tracking**: No analytics or tracking by default

## Building for Production

### iOS

```bash
expo build:ios
```

### Android

```bash
expo build:android
```

Or use EAS Build:

```bash
eas build --platform ios
eas build --platform android
```

## Troubleshooting

### SQLite Issues

If you encounter SQLite errors, ensure:
- Database is initialized on app startup
- Tables are created before use
- Proper error handling for database operations

### Background Fetch Not Working

- Ensure background fetch is registered on app startup
- Check device settings for background app refresh permission
- Background fetch requires device to be idle (not actively charging)

### Location Not Working

- Check location permissions in app settings
- Ensure location services are enabled on device
- For background location, explicit user consent is required

## License

MIT

