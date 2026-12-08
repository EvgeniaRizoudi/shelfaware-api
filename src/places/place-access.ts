import { ROLE_NAME } from '../roles/role-names.js';

export const MAIN = 'main';
const SHELF_AREAS = ['DRY', 'BEV'];

export type Place = {
  id: number | null;
  code: string;
  nameEn: string;
  nameEl: string;
};

export const MAIN_STORAGE: Place = {
  id: null,
  code: MAIN,
  nameEn: 'Main storage',
  nameEl: 'Κεντρική αποθήκη',
};

export type Worker = { roleName: string; places: Place[] };

function handlesMainStorage(roleName: string) {
  return roleName === ROLE_NAME.ADMIN || roleName === ROLE_NAME.STOREKEEPER;
}

// where an order from this room can go
export function orderPlaces(worker: Worker, areaCode: string): Place[] {
  const isShelfArea = SHELF_AREAS.includes(areaCode);
  if (worker.roleName === ROLE_NAME.STAFF) {
    return isShelfArea ? worker.places : [];
  }
  if (worker.roleName === ROLE_NAME.MANAGER && isShelfArea) {
    return [...worker.places, MAIN_STORAGE];
  }
  return [MAIN_STORAGE];
}

// where a take from this room comes out of
export function takePlaces(worker: Worker, areaCode: string): Place[] {
  if (!SHELF_AREAS.includes(areaCode) || handlesMainStorage(worker.roleName)) {
    return [MAIN_STORAGE];
  }
  return worker.places;
}
