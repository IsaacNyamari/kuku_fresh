import Pusher from 'pusher-js/react-native';

import { API_URL, REVERB } from '@/config/env';

let client: Pusher | null = null;
let clientToken: string | null = null;

/**
 * One Reverb connection per signed-in session. Private channels are authorized by Laravel
 * at /api/v1/broadcasting/auth using the same bearer token as the REST API.
 */
export function getRealtimeClient(token: string): Pusher | null {
  if (!REVERB.key) {
    return null;
  }

  if (client && clientToken === token) {
    return client;
  }

  client?.disconnect();

  const secure = REVERB.scheme === 'https';
  client = new Pusher(REVERB.key, {
    wsHost: REVERB.host,
    wsPort: REVERB.port,
    wssPort: REVERB.port,
    forceTLS: secure,
    enabledTransports: ['ws', 'wss'],
    cluster: 'mt1',
    disableStats: true,
    authEndpoint: `${API_URL}/broadcasting/auth`,
    auth: { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } },
  });
  clientToken = token;

  return client;
}

export function disconnectRealtime(): void {
  client?.disconnect();
  client = null;
  clientToken = null;
}
