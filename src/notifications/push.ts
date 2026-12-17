import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { api } from '@/api/client';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let registeredToken: string | null = null;

/**
 * Asks for permission, gets the Expo push token and stores it on the account.
 * Returns null when push is unavailable (simulator, permission refused, no EAS project id yet).
 */
export async function registerForPush(): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== 'granted') {
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('orders', {
      name: 'Orders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    return null;
  }

  const { data: expoToken } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api.post('/devices', { token: expoToken, platform: Platform.OS === 'ios' ? 'ios' : 'android' });
  registeredToken = expoToken;

  return expoToken;
}

/** Called before sign-out, while the bearer token is still valid. */
export async function unregisterPush(): Promise<void> {
  if (!registeredToken) {
    return;
  }

  try {
    await api.delete('/devices', { data: { token: registeredToken } });
  } finally {
    registeredToken = null;
  }
}
