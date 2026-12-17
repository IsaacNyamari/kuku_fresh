import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { useCart } from '@/features/cart/hooks';
import { useTranslation } from '@/i18n';
import { colors } from '@/theme/colors';

export default function TabsLayout() {
  const cart = useCart();
  const { t } = useTranslation();
  const cartLineCount = cart.data?.lines.length ?? 0;

  return (
    <Tabs
      screenOptions={{
        headerTintColor: colors.forest,
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: colors.muted,
        headerTitleStyle: { color: colors.charcoal },
        sceneStyle: { backgroundColor: colors.offWhite },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={typeof color === 'string' ? color : colors.muted} size={size} />,
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: t('tabs.shop'),
          tabBarIcon: ({ color, size }) => <Ionicons name="storefront-outline" color={typeof color === 'string' ? color : colors.muted} size={size} />,
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: t('tabs.cart'),
          tabBarBadge: cartLineCount > 0 ? cartLineCount : undefined,
          tabBarIcon: ({ color, size }) => <Ionicons name="cart-outline" color={typeof color === 'string' ? color : colors.muted} size={size} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t('tabs.account'),
          tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" color={typeof color === 'string' ? color : colors.muted} size={size} />,
        }}
      />
    </Tabs>
  );
}
