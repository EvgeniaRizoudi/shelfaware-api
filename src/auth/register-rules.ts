import {
  DEPARTMENT_ROLES,
  ROLE_NAME,
  RoleName,
  TAVERN_DEPARTMENT_ID,
  TAVERN_REGISTRAR_POSITIONS,
} from '../roles/role-names.js';

type NewUser = {
  roleName: string;
  departmentId: number | null;
  positionDepartmentId: number | null;
  positionRoleName: string;
};

export function needsDepartment(roleName: string) {
  return DEPARTMENT_ROLES.includes(roleName as RoleName);
}

// a manager answers for their own department, the chefs also for the Tavern
export function managedDepartments(
  departmentId: number | null,
  positionName = '',
) {
  if (departmentId === null) {
    return [];
  }
  return TAVERN_REGISTRAR_POSITIONS.includes(positionName)
    ? [departmentId, TAVERN_DEPARTMENT_ID]
    : [departmentId];
}

export function canRegister(registrar: { roleName: string }) {
  return registrar.roleName === ROLE_NAME.ADMIN;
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
