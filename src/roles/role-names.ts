export const ROLE_NAME = {
  ADMIN: 'admin',
  STOREKEEPER: 'storekeeper',
  MANAGER: 'manager',
  STAFF: 'staff',
} as const;

export type RoleName = (typeof ROLE_NAME)[keyof typeof ROLE_NAME];

export const DEPARTMENT_ROLES: RoleName[] = [
  ROLE_NAME.MANAGER,
  ROLE_NAME.STAFF,
];

export const TAVERN_DEPARTMENT_ID = 4;
export const TAVERN_REGISTRAR_POSITIONS = ['Chef', 'Sous Chef'];
