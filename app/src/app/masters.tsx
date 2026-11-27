import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Redirect, Stack, useFocusEffect } from 'expo-router';
import { useApp } from '../auth/AppContext';
import { MASTER_LISTS, splitLabel, type MasterListId } from '../config/schema';
import type { MasterItem } from '../db/store';
import { Button, Card, Chip, colors, Input, s } from '../components/ui';

export default function Masters() {
  const { store, user } = useApp();
  const [list, setList] = useState<MasterListId>('offices');
  const [items, setItems] = useState<MasterItem[]>([]);
  const [value, setValue] = useState('');
  const [extra, setExtra] = useState('');

  const load = useCallback(() => {
    store.listMaster(list).then(setItems);
  }, [store, list]);
  useFocusEffect(load);

  if (user?.role !== 'admin') return <Redirect href="/home" />;
  const meta = MASTER_LISTS[list];

  const add = async () => {
    if (!value.trim()) return;
    await store.addMaster(list, value, extra);
    setValue('');
    setExtra('');
    load();
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Master Lists' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
        {(Object.keys(MASTER_LISTS) as MasterListId[]).map((id) => (
          <Chip key={id} label={splitLabel(MASTER_LISTS[id].label).en} selected={id === list} onPress={() => setList(id)} />
        ))}
      </View>

      <Card>
        <Text style={[s.h2, { marginBottom: 10 }]}>{meta.label}</Text>
        <Input placeholder="नयाँ नाम (New value)" value={value} onChangeText={setValue} />
        {meta.extraLabel ? <Input placeholder={meta.extraLabel} value={extra} onChangeText={setExtra} /> : null}
        <Button title="+ थप्नुहोस् (Add)" onPress={add} disabled={!value.trim()} />
      </Card>

      {items.map((m) => (
        <View key={m.id} style={[s.card, { flexDirection: 'row', alignItems: 'center', padding: 12, marginBottom: 8 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16 }}>{m.value}</Text>
            {m.extra ? <Text style={s.muted}>{m.extra}</Text> : null}
          </View>
          <Pressable
            hitSlop={10}
            onPress={() =>
              Alert.alert('Remove?', m.value, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => store.deleteMaster(m.id).then(load) },
              ])
            }
          >
            <Text style={{ color: colors.danger, fontWeight: '700' }}>Remove</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
