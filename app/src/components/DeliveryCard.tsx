import { Pressable, Text, View } from 'react-native';
import { num, statusOf } from '../config/schema';
import type { SheetRecord } from '../db/store';
import { colors, fmtMoney, s } from './ui';

export function DeliveryCard({ r, onPress, showAmount }: { r: SheetRecord; onPress: () => void; showAmount?: boolean }) {
  const d = r.data;
  const st = statusOf(d);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, { borderLeftWidth: 5, borderLeftColor: st.color, opacity: pressed ? 0.8 : 1 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontWeight: '800', fontSize: 16 }}>
          {d.delivery_id || 'DEL-?'} {d.chalani_no ? <Text style={s.muted}> · {d.chalani_no}</Text> : null}
        </Text>
        <View style={{ backgroundColor: st.color + '22', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
          <Text style={{ color: st.color, fontSize: 12, fontWeight: '700' }}>{st.label}</Text>
        </View>
      </View>
      <Text style={{ fontSize: 15, marginTop: 6, fontWeight: '600' }}>{d.office_name || d.order_office}</Text>
      <Text style={{ color: colors.text }}>
        {d.item_name} — {d.quantity} {d.unit}
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Text style={s.muted}>
          {d.delivery_date ? `🚚 ${d.delivery_date}` : `🧾 ${d.order_date}`}
          {d.delivery_person ? ` · ${d.delivery_person}` : ''}
        </Text>
        {showAmount && d.total_amount ? <Text style={{ fontWeight: '700' }}>{fmtMoney(num(d.total_amount))}</Text> : null}
      </View>
      {r.syncStatus === 'pending' ? <Text style={{ color: '#ca8a04', fontSize: 12, marginTop: 4 }}>⏳ Not yet uploaded to Google Sheet</Text> : null}
    </Pressable>
  );
}
