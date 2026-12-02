import { DepartmentSummaryDto } from '../../departments/dto/department-summary.dto.js';
import { PositionSummaryDto } from '../../positions/dto/position-summary.dto.js';
import { RoleSummaryDto } from '../../roles/dto/role-summary.dto.js';

export class CurrentUserDto {
  id: number;
  email: string;
  name: string | null;
  role: RoleSummaryDto;
  department: DepartmentSummaryDto | null;
  position: PositionSummaryDto;
}
