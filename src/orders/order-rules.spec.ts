import {
  availableStatuses,
  isEditable,
  nextStatus,
  orderType,
} from './order-rules.js';

describe('order rules', () => {
  it('buys for main storage and transfers to a shelf', () => {
    expect(orderType(null)).toBe('purchase');
    expect(orderType(2)).toBe('transfer');
  });

  it('moves one status at a time', () => {
    expect(nextStatus('purchase', 'handling')).toBe('sent_to_supplier');
    expect(nextStatus('transfer', 'handling')).toBe('delivered');
    expect(nextStatus('purchase', 'stored')).toBeNull();
    expect(nextStatus('purchase', 'cancelled')).toBeNull();
  });

  it('locks the order once handling starts', () => {
    expect(isEditable('read')).toBe(true);
    expect(isEditable('handling')).toBe(false);
  });
});

describe('availableStatuses', () => {
  it('goes back or forward, and can cancel', () => {
    expect(availableStatuses('transfer', 'read')).toEqual([
      'new',
      'handling',
      'delivered',
      'cancelled',
    ]);
  });

  it('locks an order once stock moved or it was cancelled', () => {
    expect(availableStatuses('purchase', 'stored')).toEqual([]);
    expect(availableStatuses('purchase', 'cancelled')).toEqual([]);
  });
});
