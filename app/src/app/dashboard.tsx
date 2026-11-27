import { useCallback, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { Redirect, router, Stack, useFocusEffect } from 'expo-router';
import { useApp } from '../auth/AppContext';
import { isBilled, isDelivered, num } from '../config/schema';
import type { SheetRecord } from '../db/store';
import { DeliveryCard } from '../components/DeliveryCard';
import { Button, Card, Chip, fmtMoney, s } from '../components/ui';
import { exportCsv } from '../sync/exportCsv';

const ALL = 'सबै अफिस (All Offices)';

function Kpi({ icon, label, value, sub, color }: { icon: string; label: string; value: string; sub: string; color: string }) {
  return (
    <View style={[s.card, { width: '48.5%', borderLeftWidth: 5, borderLeftColor: color }]}>
      <Text style={{ fontSize: 13, fontWeight: '600' }}>
        {icon} {label}
      </Text>
      <Text style={{ fontSize: 24, fontWeight: '800', marginTop: 6, color }}>{value}</Text>
      <Text style={[s.muted, { fontSize: 11 }]}>{sub}</Text>
    </View>
  );
}

export default function Dashboard() {
  const { store, user } = useApp();
  const [rows, setRows] = useState<SheetRecord[]>([]);
  const [offices, setOffices] = useState<string[]>([]);
  const [office, setOffice] = useState(ALL);

  useFocusEffect(
    useCallback(() => {
      store.listRecords('deliveries').then(setRows);
      store.listMaster('offices').then((m) => setOffices(m.map((x) => x.value)));
    }, [store]),
  );

  if (!user) return <Redirect href="/" />;

  const shown = office === ALL ? rows : rows.filter((r) => (r.data.office_name || r.data.order_office) === office);
  const delivered = shown.filter((r) => isDelivered(r.data));
  const billed = shown.filter((r) => isBilled(r.data));
  const pendingBills = delivered.filter((r) => !isBilled(r.data));
  const billedAmount = billed.reduce((a, r) => a + num(r.data.total_amount), 0);
  const pendingAmount = pendingBills.reduce((a, r) => a + num(r.data.total_amount), 0);

  const doExport = async (tab: 'delivery_entry' | 'billing_zone') => {
    try {
      await exportCsv(store, tab);
    } catch (e) {
      Alert.alert('Export failed', String(e));
    }
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ title: 'Owner Dashboard' }} />
      <Text style={[s.label, { marginBottom: 8 }]}>🏢 अफिस छान्नुहोस् (Filter Office)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {[ALL, ...offices].map((o) => (
          <Chip key={o} label={o} selected={o === office} onPress={() => setOffice(o)} />
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Kpi icon="📦" label="जम्मा डेलिभरी (Total Deliveries)" value={String(shown.length)} sub="कुल दर्ता भएका डेलिभरी चालानी संख्या" color="#2563eb" />
        <Kpi icon="⏳" label="बिल बन्न बाँकी (Pending Bills)" value={String(pendingBills.length)} sub="बिलिङ गर्न बाँकी डेलिभरीहरू" color="#ca8a04" />
        <Kpi icon="✅" label="बिल बनिसकेको (Completed Bills)" value={String(billed.length)} sub="बिल जारी भइसकेका डेलिभरीहरू" color="#16a34a" />
        <Kpi icon="💰" label="जम्मा बिल रकम (Total Billed)" value={fmtMoney(billedAmount)} sub={`बाँकी (Pending): ${fmtMoney(pendingAmount)}`} color="#0f766e" />
      </View>

      <Card>
        <Text style={[s.h2, { marginBottom: 8 }]}>Export to Google Sheet format (CSV)</Text>
        <Text style={[s.muted, { marginBottom: 10 }]}>Same columns, same order as the sheet tabs — paste or import into the sheet.</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Delivery Entry" variant="secondary" style={{ flex: 1 }} onPress={() => doExport('delivery_entry')} />
          <Button title="Billing Zone" variant="secondary" style={{ flex: 1 }} onPress={() => doExport('billing_zone')} />
        </View>
      </Card>

      <Text style={[s.h2, { marginVertical: 8 }]}>📊 डेलिभरी तथा बिलिङ स्थिति (Master Records)</Text>
      {shown.map((r) => (
        <DeliveryCard key={r.id} r={r} showAmount={user.role !== 'order' && user.role !== 'delivery'} onPress={() => router.push({ pathname: '/entry/[id]', params: { id: r.id } })} />
      ))}
    </ScrollView>
  );
}
