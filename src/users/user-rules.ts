import { managedDepartments } from '../auth/register-rules.js';
import { ROLE_NAME } from '../roles/role-names.js';

type Actor = {
  id: number;
  roleName: string;
  departmentId: number | null;
  positionName?: string;
};
type Target = { id: number; roleName: string; departmentId: number | null };

const MANAGER_EDITABLE_ROLES: string[] = [ROLE_NAME.MANAGER, ROLE_NAME.STAFF];

export function canManageUser(actor: Actor, target: Target) {
  if (actor.roleName === ROLE_NAME.ADMIN) {
    return true;
  }
  return (
    actor.roleName === ROLE_NAME.MANAGER &&
    actor.id !== target.id &&
    target.departmentId !== null &&
    managedDepartments(actor.departmentId, actor.positionName).includes(
      target.departmentId,
    ) &&
    MANAGER_EDITABLE_ROLES.includes(target.roleName)
  );
}

export function canDeactivateUser(actor: Actor, target: Target) {
  return actor.id !== target.id && canManageUser(actor, target);
}
