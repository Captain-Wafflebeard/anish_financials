import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Redirect, router, Stack, useFocusEffect, type Href } from 'expo-router';
import { useApp } from '../auth/AppContext';
import { getRole, isBilled, isDelivered, isTrue, type ScreenId } from '../config/schema';
import { Button, Card, s } from '../components/ui';
import { syncToGoogleSheets } from '../sync/googleSheets';

const MENU: Record<ScreenId, { title: string; sub: string; icon: string; color: string; href: Href }> = {
  dashboard: { title: 'मालिक ड्यासबोर्ड', sub: 'Owner Dashboard', icon: '📊', color: '#0f766e', href: '/dashboard' },
  deliveries: { title: 'डेलिभरी इन्ट्री', sub: 'Delivery Entry', icon: '🚚', color: '#ea580c', href: '/deliveries' },
  billing: { title: 'बिलिङ जोन', sub: 'Billing Zone', icon: '💰', color: '#16a34a', href: '/billing' },
  masters: { title: 'मास्टर सूची', sub: 'Master Lists', icon: '📋', color: '#7c3aed', href: '/masters' },
  users: { title: 'प्रयोगकर्ता', sub: 'Users & Roles', icon: '👥', color: '#475569', href: '/users' },
};

export default function Home() {
  const { store, user, setUser } = useApp();
  const [todo, setTodo] = useState<{ label: string; n: number }[]>([]);
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      (async () => {
        const rows = (await store.listRecords('deliveries')).map((r) => r.data);
        const items: { label: string; n: number }[] = [];
        if (user.role === 'order' || user.role === 'admin')
          items.push({ label: 'डेलिभरीको लागि तयार नभएका (Not ready yet)', n: rows.filter((d) => !isTrue(d.ready_for_delivery) && !isDelivered(d)).length });
        if (user.role === 'delivery' || user.role === 'admin')
          items.push({ label: 'डेलिभरी गर्न बाँकी (Ready, not delivered)', n: rows.filter((d) => isTrue(d.ready_for_delivery) && !isDelivered(d)).length });
        if (user.role === 'accountant' || user.role === 'admin')
          items.push({ label: 'बिल बन्न बाँकी (Delivered, bill pending)', n: rows.filter((d) => isDelivered(d) && !isBilled(d)).length });
        setTodo(items);
        setPending(await store.pendingSyncCount());
      })();
    }, [store, user]),
  );

  if (!user) return <Redirect href="/" />;
  const role = getRole(user.role);

  const logout = () => {
    setUser(null);
    router.replace('/');
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen
        options={{ headerRight: () => <Text onPress={logout} style={{ color: '#fff', fontWeight: '600', padding: 4 }}>Log out</Text> }}
      />
      <Text style={s.h1}>नमस्ते, {user.name} 🙏</Text>
      <Text style={[s.muted, { marginBottom: 16 }]}>
        {role.label} — {role.description}
      </Text>

      {todo.length ? (
        <Card>
          <Text style={[s.h2, { marginBottom: 8 }]}>आजको काम (To do)</Text>
          {todo.map((t) => (
            <View key={t.label} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
              <Text style={{ flex: 1 }}>{t.label}</Text>
              <Text style={{ fontWeight: '800', fontSize: 16 }}>{t.n}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {role.screens.map((id) => {
          const m = MENU[id];
          return (
            <Pressable
              key={id}
              onPress={() => router.push(m.href)}
              style={({ pressed }) => [s.card, { width: '48.5%', borderTopWidth: 4, borderTopColor: m.color, opacity: pressed ? 0.8 : 1 }]}
            >
              <Text style={{ fontSize: 30 }}>{m.icon}</Text>
              <Text style={[s.h2, { fontSize: 16, marginTop: 6 }]}>{m.title}</Text>
              <Text style={s.muted}>{m.sub}</Text>
            </Pressable>
          );
        })}
      </View>

      {role.canCreate ? (
        <Button title="+ नयाँ डेलिभरी / अर्डर (New Delivery Entry)" onPress={() => router.push({ pathname: '/entry/[id]', params: { id: 'new' } })} style={{ marginBottom: 12 }} />
      ) : null}

      <Card>
        <Text style={s.h2}>Google Sheet Sync</Text>
        <Text style={[s.muted, { marginVertical: 8 }]}>
          {pending} entr{pending === 1 ? 'y' : 'ies'} saved on this phone, waiting to upload.
        </Text>
        <Button
          title="Sync now"
          variant="secondary"
          loading={syncing}
          onPress={async () => {
            setSyncing(true);
            const r = await syncToGoogleSheets(store);
            setSyncing(false);
            Alert.alert('Google Sheet', r.message);
          }}
        />
      </Card>
    </ScrollView>
  );
}
