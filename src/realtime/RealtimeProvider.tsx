import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useSessionStore } from '@/store/session';
import { registerForPush } from '@/notifications/push';
import { disconnectRealtime, getRealtimeClient } from './client';

/**
 * Keeps realtime and push working for the signed-in account:
 * - subscribes to Reverb private channels for live order updates,
 * - registers the device for push and opens the order when a notification is tapped,
 * - refreshes data when the app returns to the foreground (covers missed socket events).
 * Events only prompt a refetch; Laravel's database stays the source of truth.
 */
export function RealtimeProvider() {
  const token = useSessionStore((s) => s.token);
  const user = useSessionStore((s) => s.user);
  const queryClient = useQueryClient();

  useEffect(() => {
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const orderNumber = response.notification.request.content.data?.order_number;
      if (typeof orderNumber === 'string') {
        router.push(`/orders/${orderNumber}`);
      }
    });

    return () => responseSub.remove();
  }, []);

  useEffect(() => {
    if (!token || !user) {
      disconnectRealtime();
      return;
    }

    void registerForPush();

    const pusher = getRealtimeClient(token);
    if (!pusher) {
      return;
    }

    const refreshOrders = () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['staff'] });
    };

    const subscribed: string[] = [];
    const account = pusher.subscribe(`private-App.Models.User.${user.id}`);
    account.bind('Illuminate\\Notifications\\Events\\BroadcastNotificationCreated', refreshOrders);
    subscribed.push(account.name);

    if (user.is_staff) {
      const staff = pusher.subscribe('private-staff.orders');
      staff.bind('order.placed', refreshOrders);
      staff.bind('order.status.changed', refreshOrders);
      staff.bind('order.payment.received', refreshOrders);
      subscribed.push(staff.name);
    }

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshOrders();
      }
    });

    return () => {
      appStateSub.remove();
      for (const name of subscribed) {
        pusher.channel(name)?.unbind_all();
        pusher.unsubscribe(name);
      }
    };
  }, [token, user, queryClient]);

  return null;
}
