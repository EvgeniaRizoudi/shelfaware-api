import { ROLE_NAME } from '../roles/role-names.js';

export type OrderType = 'purchase' | 'transfer';

const FLOWS: Record<OrderType, string[]> = {
  purchase: [
    'new',
    'read',
    'handling',
    'sent_to_supplier',
    'received',
    'stored',
  ],
  transfer: ['new', 'read', 'handling', 'delivered'],
};

export function orderType(placeId: number | null): OrderType {
  return placeId === null ? 'purchase' : 'transfer';
}

export function handlesOrders(roleName: string) {
  return roleName === ROLE_NAME.ADMIN || roleName === ROLE_NAME.STOREKEEPER;
}

export function nextStatus(type: OrderType, status: string) {
  const flow = FLOWS[type];
  const index = flow.indexOf(status);
  return index === -1 ? null : (flow[index + 1] ?? null);
}

export function isEditable(status: string) {
  return status === 'new' || status === 'read';
}

export function changesStock(status: string) {
  return status === 'stored' || status === 'delivered';
}

export function canReceive(type: string, status: string) {
  return (
    type === 'purchase' &&
    (status === 'sent_to_supplier' || status === 'received')
  );
}

// any step, back or forward, until the stock has moved or the order is cancelled
export function availableStatuses(type: OrderType, status: string) {
  if (changesStock(status) || status === 'cancelled') {
    return [];
  }
  return [...FLOWS[type], 'cancelled'].filter((other) => other !== status);
}
