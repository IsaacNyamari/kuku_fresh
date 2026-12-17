import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

/** True unless the device has confirmed it is offline. Unknown counts as online so we never block wrongly. */
export function useOnline(): boolean {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOnline(state.isInternetReachable !== false && state.isConnected !== false);
    });
    return unsubscribe;
  }, []);

  return online;
}
