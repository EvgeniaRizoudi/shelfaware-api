import {
  canAssignRole,
  canDeactivateUser,
  canManageUser,
} from './user-rules.js';

const KITCHEN = 1;
const BAR = 3;

const admin = { id: 1, roleName: 'admin', departmentId: null };
const manager = { id: 2, roleName: 'manager', departmentId: KITCHEN };
const kitchenStaff = { id: 3, roleName: 'staff', departmentId: KITCHEN };

describe('canManageUser', () => {
  it('lets an admin manage anyone, including themselves', () => {
    expect(canManageUser(admin, kitchenStaff)).toBe(true);
    expect(canManageUser(admin, admin)).toBe(true);
  });

  it('lets a manager manage staff and managers of their department', () => {
    expect(canManageUser(manager, kitchenStaff)).toBe(true);
    expect(
      canManageUser(manager, { ...kitchenStaff, id: 4, roleName: 'manager' }),
    ).toBe(true);
  });

  it('stops a manager from managing themselves, other departments, admins or storekeepers', () => {
    expect(canManageUser(manager, manager)).toBe(false);
    expect(
      canManageUser(manager, { ...kitchenStaff, departmentId: BAR }),
    ).toBe(false);
    expect(canManageUser(manager, admin)).toBe(false);
    expect(
      canManageUser(manager, {
        id: 5,
        roleName: 'storekeeper',
        departmentId: null,
      }),
    ).toBe(false);
  });

  it('stops staff and storekeepers', () => {
    expect(canManageUser(kitchenStaff, { ...kitchenStaff, id: 9 })).toBe(false);
  });
});

describe('canDeactivateUser', () => {
  it('stops an admin from deactivating themselves', () => {
    expect(canDeactivateUser(admin, admin)).toBe(false);
    expect(canDeactivateUser(admin, manager)).toBe(true);
  });
});

describe('canAssignRole', () => {
  it('lets an admin assign any role', () => {
    expect(canAssignRole(admin, 'storekeeper')).toBe(true);
  });

  it('lets a manager assign only staff or manager', () => {
    expect(canAssignRole(manager, 'staff')).toBe(true);
    expect(canAssignRole(manager, 'manager')).toBe(true);
    expect(canAssignRole(manager, 'admin')).toBe(false);
    expect(canAssignRole(manager, 'storekeeper')).toBe(false);
  });
});
