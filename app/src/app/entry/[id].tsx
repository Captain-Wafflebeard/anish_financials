import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../auth/AppContext';
import {
  ALL_FIELDS,
  canEdit,
  FIELDS,
  FORM_LAYOUT,
  getRole,
  SECTIONS,
  statusOf,
  type FieldDef,
  type SectionId,
} from '../../config/schema';
import type { RowData, SheetRecord } from '../../db/store';
import { FieldInput, today } from '../../components/FieldInput';
import { Button, Card, colors, s } from '../../components/ui';

/** Sections a role can see at all. Rates/amounts stay hidden from order & delivery staff. */
function visibleSections(role: string, isNew: boolean): SectionId[] {
  const r = getRole(role);
  const all: SectionId[] = ['order', 'delivery', 'billing'];
  return all.filter((sec) => {
    if (r.edit.includes(sec)) return !isNew || sec === 'order' || r.id === 'admin';
    if (isNew) return false;
    if (sec === 'billing') return r.id === 'admin' || r.id === 'accountant';
    return true;
  });
}

function applyDefaults(data: RowData, sections: SectionId[]) {
  const out = { ...data };
  for (const sec of sections)
    for (const k of FORM_LAYOUT[sec]) {
      const f = FIELDS[k];
      if (out[k] || !f.default) continue;
      // delivery/billing dates are filled in when that step actually happens
      if (f.default === 'today' && sec !== 'order') continue;
      out[k] = f.default === 'today' ? today() : f.default;
    }
  return out;
}

function recompute(d: RowData) {
  const out = { ...d };
  for (const f of ALL_FIELDS) if (f.type === 'computed' && f.compute) out[f.key] = String(f.compute(out));
  return out;
}

export default function EntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { store, user } = useApp();
  const isNew = id === 'new';
  const [record, setRecord] = useState<SheetRecord | null>(null);
  const [data, setData] = useState<RowData>({});
  const [touched, setTouched] = useState<Set<SectionId>>(new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const role = user?.role ?? '';
  const sections = useMemo(() => visibleSections(role, isNew), [role, isNew]);
  const editable = sections.filter((sec) => canEdit(role, sec));

  useEffect(() => {
    if (!user) return;
    (async () => {
      let base: RowData = {};
      if (!isNew) {
        const r = await store.getRecord(id);
        setRecord(r);
        base = r?.data ?? {};
      }
      base = applyDefaults(base, isNew ? ['order'] : []);
      // delivery person opening a ready entry: prefill their own name and today's date
      if (!isNew && role === 'delivery' && !base.delivery_person) {
        const persons = await store.listMaster('delivery_persons');
        if (persons.some((p) => p.value === user.name)) base.delivery_person = user.name;
        base.delivery_date ||= today();
        base.office_name ||= base.order_office ?? '';
      }
      setData(recompute(base));
      setLoading(false);
    })();
  }, [id, isNew, role, store, user]);

  if (!user) return <Redirect href="/" />;
  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} size="large" />;
  if (!isNew && !record) return <Text style={{ padding: 20 }}>Entry not found.</Text>;

  const set = (f: FieldDef, v: string) => {
    setTouched((t) => new Set(t).add(f.section));
    setErrors((e) => ({ ...e, [f.key]: '' }));
    setData((d) => {
      const next: RowData = { ...d, [f.key]: v };
      if (f.key === 'order_office' && (!d.office_name || d.office_name === d.order_office)) next.office_name = v;
      if (f.key === 'bill_number' && v && d.billed !== 'TRUE') next.billed = 'TRUE';
      if (next.billed === 'TRUE' && !next.bill_date) next.bill_date = today();
      if (f.key === 'delivery_person' && v && !d.delivery_date) next.delivery_date = today();
      if (f.key === 'delivery_person' && v && !d.office_name) next.office_name = d.order_office ?? '';
      return recompute(next);
    });
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    for (const sec of editable) {
      // a section is checked when it is this role's only job, it is the order part of a new entry, or it was filled in
      const mustCheck = editable.length === 1 || (isNew && sec === 'order') || touched.has(sec);
      if (!mustCheck) continue;
      for (const k of FORM_LAYOUT[sec]) {
        const f = FIELDS[k];
        if (f.required && !(data[k] ?? '').trim()) errs[k] = 'यो भर्नुहोस् (Required)';
        if (f.type === 'date' && data[k] && !/^\d{4}-\d{2}-\d{2}$/.test(data[k])) errs[k] = 'YYYY-MM-DD';
        if ((f.type === 'number' || f.type === 'currency') && data[k] && !(Number(data[k]) >= 0)) errs[k] = 'Invalid number';
      }
    }
    if (data.billed === 'TRUE' && editable.includes('billing') && !data.bill_number) errs.bill_number = 'बिल नम्बर चाहिन्छ (Bill number needed when billed)';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const save = async () => {
    if (!validate()) return Alert.alert('कृपया जाँच गर्नुहोस्', 'Please fill the highlighted fields.');
    setSaving(true);
    try {
      if (isNew) {
        const n = await store.nextNumber('DEL');
        await store.addRecord('deliveries', { ...data, delivery_id: `DEL-${String(n).padStart(3, '0')}` }, user);
      } else {
        await store.updateRecord(id, data, user);
      }
      router.back();
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    Alert.alert('Delete entry?', `${data.delivery_id} will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await store.deleteRecord(id);
          router.back();
        },
      },
    ]);

  const st = statusOf(data);

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: isNew ? 'New Delivery Entry' : data.delivery_id || 'Entry' }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {!isNew ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ color: st.color, fontWeight: '800' }}>{st.label}</Text>
            <Text style={s.muted}>{record?.syncStatus === 'pending' ? '⏳ Not uploaded' : '✅ In Google Sheet'}</Text>
          </View>
        ) : null}

        {sections.map((sec) => {
          const meta = SECTIONS[sec];
          const can = editable.includes(sec);
          return (
            <Card key={sec} style={{ borderTopWidth: 4, borderTopColor: meta.color }}>
              <Text style={[s.h2, { marginBottom: 4 }]}>
                {meta.icon} {meta.title}
              </Text>
              <Text style={[s.muted, { marginBottom: 12 }]}>{can ? 'तपाईंले भर्ने (You fill this)' : '🔒 हेर्न मात्र (View only)'}</Text>
              {FORM_LAYOUT[sec].map((k) => (
                <FieldInput
                  key={k}
                  field={FIELDS[k]}
                  value={data[k] ?? ''}
                  error={errors[k]}
                  editable={can}
                  onChange={(v) => set(FIELDS[k], v)}
                  onPickMaster={(m) => {
                    if (k === 'item_name' && m.extra) set(FIELDS.unit, m.extra);
                  }}
                />
              ))}
            </Card>
          );
        })}

        {editable.length ? <Button title={isNew ? 'सेभ गर्नुहोस् (Save)' : 'अपडेट गर्नुहोस् (Update)'} onPress={save} loading={saving} /> : null}
        {!isNew && getRole(role).canDelete ? <Button title="Delete" variant="danger" onPress={remove} style={{ marginTop: 12 }} /> : null}

        {record ? (
          <Text style={[s.muted, { marginTop: 16, fontSize: 12, color: colors.muted }]}>
            Entered by {record.createdByName} · {record.createdAt.slice(0, 10)}
            {'\n'}Last change {record.updatedAt.replace('T', ' ').slice(0, 16)}
          </Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
