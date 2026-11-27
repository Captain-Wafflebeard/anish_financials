import { Redirect, Stack } from 'expo-router';
import { useApp } from '../auth/AppContext';
import { isBilled, isDelivered } from '../config/schema';
import { RecordList } from '../components/RecordList';

export default function Billing() {
  const { user } = useApp();
  if (!user) return <Redirect href="/" />;
  return (
    <>
      <Stack.Screen options={{ title: 'Billing Zone' }} />
      <RecordList
        showAmount
        filters={[
          { id: 'pending', label: 'बिल बाँकी (Pending)', test: (r) => isDelivered(r.data) && !isBilled(r.data) },
          { id: 'billed', label: 'बिल भयो (Billed)', test: (r) => isBilled(r.data) },
          { id: 'all', label: 'सबै डेलिभर (All delivered)', test: (r) => isDelivered(r.data) },
        ]}
      />
    </>
  );
}
