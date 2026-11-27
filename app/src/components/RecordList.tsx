import { useCallback, useState } from 'react';
import { FlatList, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useApp } from '../auth/AppContext';
import type { SheetRecord } from '../db/store';
import { DeliveryCard } from './DeliveryCard';
import { Chip, Input, s } from './ui';

export interface ListFilter {
  id: string;
  label: string;
  test: (r: SheetRecord) => boolean;
}

export function RecordList({ filters, header, showAmount }: { filters: ListFilter[]; header?: React.ReactNode; showAmount?: boolean }) {
  const { store } = useApp();
  const [rows, setRows] = useState<SheetRecord[]>([]);
  const [filter, setFilter] = useState(filters[0].id);
  const [q, setQ] = useState('');

  useFocusEffect(
    useCallback(() => {
      store.listRecords('deliveries').then(setRows);
    }, [store]),
  );

  const f = filters.find((x) => x.id === filter) ?? filters[0];
  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) => f.test(r) && (!needle || JSON.stringify(r.data).toLowerCase().includes(needle)));

  return (
    <FlatList
      style={s.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
      data={shown}
      keyExtractor={(r) => r.id}
      ListHeaderComponent={
        <View>
          {header}
          <Input placeholder="खोज्नुहोस् — ID, chalani, office, item…" value={q} onChangeText={setQ} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            {filters.map((x) => (
              <Chip key={x.id} label={`${x.label} (${rows.filter(x.test).length})`} selected={x.id === filter} onPress={() => setFilter(x.id)} />
            ))}
          </ScrollView>
        </View>
      }
      ListEmptyComponent={<Text style={[s.muted, { textAlign: 'center', marginTop: 30 }]}>कुनै रेकर्ड छैन (No entries)</Text>}
      renderItem={({ item }) => (
        <DeliveryCard r={item} showAmount={showAmount} onPress={() => router.push({ pathname: '/entry/[id]', params: { id: item.id } })} />
      )}
    />
  );
}
