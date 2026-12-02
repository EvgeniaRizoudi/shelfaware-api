import { DepartmentSummaryDto } from '../../departments/dto/department-summary.dto.js';
import { RoleSummaryDto } from '../../roles/dto/role-summary.dto.js';
import { PositionSummaryDto } from './position-summary.dto.js';

export class PositionResponseDto extends PositionSummaryDto {
  departments: DepartmentSummaryDto[];
  roles: RoleSummaryDto[];
}
