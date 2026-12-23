import { canRegister, getPlacementErrors } from './register-rules.js';

const KITCHEN = 1;
const BAR = 3;
const TAVERN = 4;

describe('canRegister', () => {
  it('lets only an admin register users', () => {
    expect(canRegister({ roleName: 'admin' })).toBe(true);
    for (const roleName of ['manager', 'storekeeper', 'staff']) {
      expect(canRegister({ roleName })).toBe(false);
    }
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
