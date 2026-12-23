import { canRegister, getPlacementErrors } from './register-rules.js';

const KITCHEN = 1;
const BAR = 3;
const TAVERN = 4;

describe('canRegister', () => {
  const staffInKitchen = {
    roleName: 'staff',
    departmentId: KITCHEN,
    positionDepartmentId: KITCHEN,
    positionRoleName: 'staff',
  };

  it('lets an admin register anyone', () => {
    const admin = { roleName: 'admin', departmentId: null };
    expect(canRegister(admin, staffInKitchen)).toBe(true);
    expect(
      canRegister(admin, {
        roleName: 'storekeeper',
        departmentId: null,
        positionDepartmentId: null,
        positionRoleName: 'storekeeper',
      }),
    ).toBe(true);
  });

  it('lets a manager register staff and managers in their own department', () => {
    const manager = { roleName: 'manager', departmentId: KITCHEN };
    expect(canRegister(manager, staffInKitchen)).toBe(true);
    expect(
      canRegister(manager, { ...staffInKitchen, roleName: 'manager' }),
    ).toBe(true);
  });

  it('stops a manager outside their department or above their level', () => {
    const manager = { roleName: 'manager', departmentId: BAR };
    expect(canRegister(manager, staffInKitchen)).toBe(false);
    expect(
      canRegister(manager, {
        roleName: 'admin',
        departmentId: null,
        positionDepartmentId: null,
        positionRoleName: 'admin',
      }),
    ).toBe(false);
  });

  it('lets a chef or sous chef also register tavern staff', () => {
    const tavernStaff = {
      ...staffInKitchen,
      departmentId: TAVERN,
      positionDepartmentId: TAVERN,
    };
    for (const positionName of ['Chef', 'Sous Chef']) {
      const chef = { roleName: 'manager', departmentId: KITCHEN, positionName };
      expect(canRegister(chef, tavernStaff)).toBe(true);
      expect(canRegister(chef, { ...tavernStaff, departmentId: BAR })).toBe(
        false,
      );
    }
  });

  it('does not give tavern registration to other managers', () => {
    const manager = {
      roleName: 'manager',
      departmentId: BAR,
      positionName: 'Head Barman',
    };
    expect(
      canRegister(manager, {
        ...staffInKitchen,
        departmentId: TAVERN,
        positionDepartmentId: TAVERN,
      }),
    ).toBe(false);
  });

  it('stops staff and storekeepers', () => {
    expect(
      canRegister({ roleName: 'staff', departmentId: KITCHEN }, staffInKitchen),
    ).toBe(false);
    expect(
      canRegister(
        { roleName: 'storekeeper', departmentId: null },
        staffInKitchen,
      ),
    ).toBe(false);
  });
});

describe('getPlacementErrors', () => {
  it('accepts staff with a position from their department', () => {
    expect(
      getPlacementErrors({
        roleName: 'staff',
        departmentId: KITCHEN,
        positionDepartmentId: KITCHEN,
        positionRoleName: 'staff',
      }),
    ).toEqual({});
  });

  it('needs a department for staff and managers', () => {
    expect(
      getPlacementErrors({
        roleName: 'manager',
        departmentId: null,
        positionDepartmentId: KITCHEN,
        positionRoleName: 'manager',
      }),
    ).toEqual({ departmentId: ['validation.required'] });
  });

  it('rejects a position from another department', () => {
    expect(
      getPlacementErrors({
        roleName: 'staff',
        departmentId: KITCHEN,
        positionDepartmentId: BAR,
        positionRoleName: 'staff',
      }),
    ).toEqual({ positionId: ['validation.invalid_selection'] });
  });

  it('rejects a position meant for another role', () => {
    expect(
      getPlacementErrors({
        roleName: 'staff',
        departmentId: BAR,
        positionDepartmentId: BAR,
        positionRoleName: 'manager',
      }),
    ).toEqual({ positionId: ['validation.invalid_selection'] });
  });

  it('keeps admin and storekeeper outside departments', () => {
    expect(
      getPlacementErrors({
        roleName: 'admin',
        departmentId: null,
        positionDepartmentId: null,
        positionRoleName: 'admin',
      }),
    ).toEqual({});
    expect(
      getPlacementErrors({
        roleName: 'storekeeper',
        departmentId: KITCHEN,
        positionDepartmentId: KITCHEN,
        positionRoleName: 'storekeeper',
      }),
    ).toEqual({
      departmentId: ['validation.invalid_selection'],
      positionId: ['validation.invalid_selection'],
    });
  });
});
