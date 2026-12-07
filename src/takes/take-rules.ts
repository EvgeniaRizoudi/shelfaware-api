import { ROLE_NAME } from '../roles/role-names.js';

const STOREKEEPER_ONLY_AREAS = ['DRY', 'BEV'];
const TOLERANCE = 0.001;

export type Measure = 'unit' | 'pieces';

export function canTakeFrom(roleName: string, areaCode: string) {
  return (
    roleName === ROLE_NAME.ADMIN ||
    roleName === ROLE_NAME.STOREKEEPER ||
    !STOREKEEPER_ONLY_AREAS.includes(areaCode)
  );
}

export function toPackages(
  amount: number,
  measure: Measure,
  packageQuantity: number,
  pieceWeight: number | null,
) {
  if (measure === 'unit') {
    return amount / packageQuantity;
  }
  if (!pieceWeight || !Number.isInteger(amount)) {
    return null;
  }
  return (amount * pieceWeight) / packageQuantity;
}

export function fitToStock(requested: number, available: number) {
  if (requested > available + TOLERANCE) {
    return null;
  }
  return requested > available - TOLERANCE ? available : requested;
}
