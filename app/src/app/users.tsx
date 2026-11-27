import { useCallback, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { Redirect, Stack, useFocusEffect } from 'expo-router';
import { useApp } from '../auth/AppContext';
import { getRole, ROLES } from '../config/schema';
import type { User } from '../db/store';
import { Button, Card, Chip, Input, s } from '../components/ui';

export default function Users() {
  const { store, user } = useApp();
  const [users, setUsers] = useState<User[]>([]);
  const [editing, setEditing] = useState<User | 'new' | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState<string>('order');

  const load = useCallback(() => {
    store.listUsers().then(setUsers);
  }, [store]);
  useFocusEffect(load);

  if (user?.role !== 'admin') return <Redirect href="/home" />;

  const open = (u: User | 'new') => {
    setEditing(u);
    setName(u === 'new' ? '' : u.name);
    setUsername(u === 'new' ? '' : u.username);
    setRole(u === 'new' ? 'order' : u.role);
    setPin('');
  };

  const save = async () => {
    try {
      if (editing === 'new') {
        if (!name.trim() || !username.trim() || pin.length < 4) return Alert.alert('Name, username and a 4+ digit PIN are required');
        await store.addUser({ name, username, role, pin });
      } else if (editing) {
        if (pin && pin.length < 4) return Alert.alert('PIN must be at least 4 digits');
        await store.updateUser(editing.id, { name, role, pin: pin || undefined });
      }
      setEditing(null);
      load();
    } catch (e) {
      Alert.alert('Could not save', String(e).includes('UNIQUE') ? 'That username is taken.' : String(e));
    }
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Users & Roles' }} />
      {editing ? (
        <Card>
          <Text style={[s.h2, { marginBottom: 12 }]}>{editing === 'new' ? 'New user' : `Edit ${editing.username}`}</Text>
          <Input label="पूरा नाम (Full name)" value={name} onChangeText={setName} />
          <Text style={[s.muted, { marginTop: -8, marginBottom: 12, fontSize: 12 }]}>
            For delivery staff, use the same name as in Master Lists → Delivery Person.
          </Text>
          {editing === 'new' ? <Input label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" /> : null}
          <Input
            label={editing === 'new' ? 'PIN' : 'New PIN (leave empty to keep)'}
            value={pin}
            onChangeText={(t) => setPin(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={8}
          />
          <Text style={s.label}>भूमिका (Role)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
            {ROLES.map((r) => (
              <Chip key={r.id} label={r.label} selected={role === r.id} onPress={() => setRole(r.id)} />
            ))}
          </View>
          <Text style={[s.muted, { marginBottom: 12 }]}>{getRole(role).description}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Cancel" variant="secondary" style={{ flex: 1 }} onPress={() => setEditing(null)} />
            <Button title="Save" style={{ flex: 1 }} onPress={save} />
          </View>
        </Card>
      ) : (
        <Button title="+ Add user" onPress={() => open('new')} style={{ marginBottom: 12 }} />
      )}

      {users.map((u) => (
        <Card key={u.id} style={{ opacity: u.active ? 1 : 0.5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', fontSize: 16 }}>{u.name}</Text>
              <Text style={s.muted}>
                @{u.username} · {getRole(u.role).label}
                {u.active ? '' : ' · disabled'}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Button title="Edit" variant="secondary" style={{ flex: 1, minHeight: 40, paddingVertical: 8 }} onPress={() => open(u)} />
            {u.id !== user.id ? (
              <Button
                title={u.active ? 'Disable' : 'Enable'}
                variant={u.active ? 'danger' : 'secondary'}
                style={{ flex: 1, minHeight: 40, paddingVertical: 8 }}
                onPress={() => store.updateUser(u.id, { active: !u.active }).then(load)}
              />
            ) : null}
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
