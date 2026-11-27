import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { splitLabel, type FieldDef } from '../config/schema';
import { useApp } from '../auth/AppContext';
import type { MasterItem } from '../db/store';
import { Button, colors, fmtMoney, Input, s } from './ui';

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => ymd(new Date());
const shiftDate = (v: string, days: number) => {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00`) : new Date();
  d.setDate(d.getDate() + days);
  return ymd(d);
};

export function FieldLabel({ field }: { field: FieldDef }) {
  const { np, en } = splitLabel(field.label);
  return (
    <View style={{ marginBottom: 6 }}>
      <Text style={s.label}>
        {np}
        {field.required ? <Text style={{ color: colors.danger }}> *</Text> : null}
      </Text>
      {en ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: -4 }}>{en}</Text> : null}
    </View>
  );
}

interface Props {
  field: FieldDef;
  value: string;
  error?: string;
  editable: boolean;
  onChange: (v: string) => void;
  /** master picker passes the chosen item (items carry a default unit) */
  onPickMaster?: (m: MasterItem) => void;
}

export function FieldInput({ field, value, error, editable, onChange, onPickMaster }: Props) {
  const wrap = (child: React.ReactNode) => (
    <View style={{ marginBottom: 14 }} testID={`field-${field.key}`}>
      <FieldLabel field={field} />
      {child}
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
  const ro = { backgroundColor: '#e2e8f0' };

  if (!editable || field.type === 'autonumber' || field.type === 'computed') {
    let shown = value;
    if (field.type === 'checkbox') shown = value === 'TRUE' ? '✅ हो (Yes)' : '⬜ होइन (No)';
    if (field.type === 'computed' || field.type === 'currency') shown = value ? fmtMoney(Number(value)) : '';
    if (field.type === 'autonumber' && !value) shown = 'सेभ गर्दा आफैं बन्छ (Auto on save)';
    return wrap(
      <View style={[s.input, ro]}>
        <Text style={{ fontSize: 16, color: shown ? colors.text : colors.muted, fontWeight: field.type === 'computed' ? '700' : '400' }}>
          {shown || '—'}
        </Text>
      </View>,
    );
  }

  const err = error ? { borderColor: colors.danger } : null;

  switch (field.type) {
    case 'multiline':
      return wrap(<TextInput value={value} onChangeText={onChange} multiline style={[s.input, { minHeight: 80, textAlignVertical: 'top' }, err]} />);
    case 'number':
    case 'currency':
      return wrap(
        <TextInput
          value={value}
          keyboardType="decimal-pad"
          placeholder={field.type === 'currency' ? 'रु. 0' : '0'}
          placeholderTextColor="#94a3b8"
          onChangeText={(t) => onChange(t.replace(/[^0-9.]/g, ''))}
          style={[s.input, err]}
        />,
      );
    case 'checkbox': {
      const on = value === 'TRUE';
      return wrap(
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[
            ['TRUE', '✅ हो (Yes)'],
            ['FALSE', '⬜ होइन (No)'],
          ].map(([v, l]) => (
            <Pressable
              key={v}
              onPress={() => onChange(v)}
              style={[s.input, { flex: 1, alignItems: 'center' }, (v === 'TRUE') === on && { borderColor: colors.primary, borderWidth: 2, backgroundColor: '#eff6ff' }]}
            >
              <Text style={{ fontSize: 16, fontWeight: (v === 'TRUE') === on ? '700' : '400' }}>{l}</Text>
            </Pressable>
          ))}
        </View>,
      );
    }
    case 'date':
      return wrap(
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pressable style={[s.chip, { marginBottom: 0, marginRight: 0, paddingHorizontal: 10 }]} onPress={() => onChange(shiftDate(value, -1))}>
            <Text>◀</Text>
          </Pressable>
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#94a3b8"
            keyboardType="numbers-and-punctuation"
            style={[s.input, { flex: 1, minWidth: 0, textAlign: 'center', paddingHorizontal: 4 }, err]}
          />
          <Pressable style={[s.chip, { marginBottom: 0, marginRight: 0, paddingHorizontal: 10 }]} onPress={() => onChange(shiftDate(value, 1))}>
            <Text>▶</Text>
          </Pressable>
          <Pressable style={[s.chip, { marginBottom: 0, marginRight: 0, paddingHorizontal: 10 }]} onPress={() => onChange(today())}>
            <Text>आज</Text>
          </Pressable>
        </View>,
      );
    case 'master':
      return wrap(<MasterPicker field={field} value={value} hasError={!!error} onChange={onChange} onPickMaster={onPickMaster} />);
    default:
      return wrap(<TextInput value={value} onChangeText={onChange} style={[s.input, err]} />);
  }
}

function MasterPicker({
  field,
  value,
  hasError,
  onChange,
  onPickMaster,
}: {
  field: FieldDef;
  value: string;
  hasError: boolean;
  onChange: (v: string) => void;
  onPickMaster?: (m: MasterItem) => void;
}) {
  const { store, user } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [items, setItems] = useState<MasterItem[]>([]);

  useEffect(() => {
    if (open) store.listMaster(field.master!).then(setItems);
  }, [open, field.master, store]);

  const filtered = items.filter((i) => i.value.toLowerCase().includes(q.trim().toLowerCase()));
  const canAdd = user?.role === 'admin' && q.trim() && !items.some((i) => i.value.toLowerCase() === q.trim().toLowerCase());

  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={[s.input, { flexDirection: 'row', justifyContent: 'space-between' }, hasError && { borderColor: colors.danger }]}>
        <Text style={{ fontSize: 16, color: value ? colors.text : '#94a3b8', flex: 1 }}>{value || 'छान्नुहोस् (Tap to choose)…'}</Text>
        <Text style={{ color: colors.muted }}>▼</Text>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={[s.screen, { padding: 16, paddingTop: 48 }]}>
          <FieldLabel field={field} />
          <Input placeholder="खोज्नुहोस् (Search)…" value={q} onChangeText={setQ} />
          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
            {filtered.map((m) => (
              <Pressable
                key={m.id}
                style={[s.card, { padding: 14, marginBottom: 8 }, m.value === value && { borderWidth: 2, borderColor: colors.primary }]}
                onPress={() => {
                  onChange(m.value);
                  onPickMaster?.(m);
                  setOpen(false);
                  setQ('');
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: '600' }}>{m.value}</Text>
                {m.extra ? <Text style={s.muted}>{m.extra}</Text> : null}
              </Pressable>
            ))}
            {filtered.length === 0 ? <Text style={s.muted}>No match. Ask the owner to add it to Master Lists.</Text> : null}
            {canAdd ? (
              <Button
                title={`+ Add "${q.trim()}" to list`}
                variant="secondary"
                onPress={async () => {
                  await store.addMaster(field.master!, q.trim());
                  onChange(q.trim());
                  setOpen(false);
                  setQ('');
                }}
              />
            ) : null}
          </ScrollView>
          <Button title="बन्द (Close)" onPress={() => setOpen(false)} />
        </View>
      </Modal>
    </>
  );
}
