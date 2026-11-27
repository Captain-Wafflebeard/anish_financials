import { Redirect, router, Stack } from 'expo-router';
import { Text } from 'react-native';
import { useApp } from '../auth/AppContext';
import { getRole, isBilled, isDelivered, isTrue } from '../config/schema';
import { RecordList, type ListFilter } from '../components/RecordList';

export default function Deliveries() {
  const { user } = useApp();
  if (!user) return <Redirect href="/" />;
  const role = getRole(user.role);

  const filters: ListFilter[] = [
    { id: 'all', label: 'सबै (All)', test: () => true },
    { id: 'new', label: 'नयाँ (Not ready)', test: (r) => !isTrue(r.data.ready_for_delivery) && !isDelivered(r.data) },
    { id: 'ready', label: 'तयार (Ready)', test: (r) => isTrue(r.data.ready_for_delivery) && !isDelivered(r.data) },
    { id: 'delivered', label: 'डेलिभर भयो (Delivered)', test: (r) => isDelivered(r.data) },
    { id: 'billed', label: 'बिल भयो (Billed)', test: (r) => isBilled(r.data) },
  ];
  if (user.role === 'delivery') {
    // delivery people start on what's waiting for them
    filters.unshift(filters.splice(2, 1)[0]);
    filters.push({ id: 'mine', label: 'मेरो (Mine)', test: (r) => r.data.delivery_person === user.name });
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Delivery Entry',
          headerRight: role.canCreate
            ? () => (
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16, padding: 4 }} onPress={() => router.push({ pathname: '/entry/[id]', params: { id: 'new' } })}>
                  + New
                </Text>
              )
            : undefined,
        }}
      />
      <RecordList filters={filters} />
    </>
  );
}
