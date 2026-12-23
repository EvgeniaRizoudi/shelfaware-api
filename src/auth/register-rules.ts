import {
  DEPARTMENT_ROLES,
  ROLE_NAME,
  RoleName,
  TAVERN_DEPARTMENT_ID,
  TAVERN_REGISTRAR_POSITIONS,
} from '../roles/role-names.js';

type Registrar = {
  roleName: string;
  departmentId: number | null;
  positionName?: string;
};
type NewUser = {
  roleName: string;
  departmentId: number | null;
  positionDepartmentId: number | null;
  positionRoleName: string;
};

export function needsDepartment(roleName: string) {
  return DEPARTMENT_ROLES.includes(roleName as RoleName);
}

export function canRegister(registrar: Registrar, newUser: NewUser) {
  if (registrar.roleName === ROLE_NAME.ADMIN) {
    return true;
  }
  if (
    registrar.roleName !== ROLE_NAME.MANAGER ||
    !needsDepartment(newUser.roleName) ||
    registrar.departmentId === null
  ) {
    return false;
  }
  const isTavernRegistrar = TAVERN_REGISTRAR_POSITIONS.includes(
    registrar.positionName ?? '',
  );
  return (
    newUser.departmentId === registrar.departmentId ||
    (isTavernRegistrar && newUser.departmentId === TAVERN_DEPARTMENT_ID)
  );
}

export function getPlacementErrors(newUser: NewUser) {
  const errors: Record<string, string[]> = {};
  if (needsDepartment(newUser.roleName)) {
    if (newUser.departmentId === null) {
      errors.departmentId = ['validation.required'];
    } else if (newUser.positionDepartmentId !== newUser.departmentId) {
      errors.positionId = ['validation.invalid_selection'];
    }
  } else {
    if (newUser.departmentId !== null) {
      errors.departmentId = ['validation.invalid_selection'];
    }
    if (newUser.positionDepartmentId !== null) {
      errors.positionId = ['validation.invalid_selection'];
    }
  }
  if (!errors.positionId && newUser.positionRoleName !== newUser.roleName) {
    errors.positionId = ['validation.invalid_selection'];
  }
  return errors;
}
