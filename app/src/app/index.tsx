import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../auth/AppContext';
import { Button, Card, colors, Input, s } from '../components/ui';

export default function Login() {
  const { store, setUser } = useApp();
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError('');
    const u = await store.login(username, pin);
    setBusy(false);
    if (!u) return setError('Wrong username or PIN');
    setPin('');
    setUser(u);
    router.replace('/home');
  };

  return (
    <KeyboardAvoidingView style={[s.screen, { backgroundColor: colors.primary }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <Text style={{ fontSize: 48 }}>📊</Text>
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>Anish Financials</Text>
          <Text style={{ color: '#dbeafe', marginTop: 4 }}>डेलिभरी तथा बिलिङ व्यवस्थापन (Delivery & Billing)</Text>
        </View>
        <Card>
          <Input label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} />
          <Input
            label="PIN"
            value={pin}
            onChangeText={(t) => setPin(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={8}
            onSubmitEditing={submit}
            error={error}
          />
          <Button title="Sign in" onPress={submit} loading={busy} disabled={!username || !pin} />
          <Text style={[s.muted, { marginTop: 14, fontSize: 12 }]}>
            Prototype demo logins: admin / 1234 · order, ramesh (delivery), accountant / 1111
          </Text>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
