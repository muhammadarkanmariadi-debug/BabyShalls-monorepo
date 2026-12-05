export type AccountTabKey =
  | 'profile'
  | 'password'
  | 'addresses'
  | 'orders'
  | 'notifications'
  | 'tickets'
  | 'requests'
  | 'wishlist';

export const ACCOUNT_TAB_LABELS: Record<AccountTabKey, string> = {
  profile: 'Profile',
  addresses: 'Addresses',
  password: 'Change Password',
  orders: 'My Orders',
  notifications: 'Notifications',
  tickets: 'Workshop Tickets',
  requests: 'Book Requests',
  wishlist: 'My Wishlist',
};

export function normalizeAccountTab(raw: string | null): AccountTabKey {
  switch (raw?.toLowerCase()) {
    case 'profile':
    case 'profil':
      return 'profile';
    case 'password':
    case 'security':
      return 'password';
    case 'addresses':
    case 'alamat':
      return 'addresses';
    case 'orders':
    case 'pesanan':
      return 'orders';
    case 'notifications':
    case 'notifikasi':
    case 'updates':
      return 'notifications';
    case 'tickets':
    case 'tiket':
      return 'tickets';
    case 'requests':
    case 'request':
      return 'requests';
    case 'wishlist':
      return 'wishlist';
    default:
      return 'profile';
  }
}

