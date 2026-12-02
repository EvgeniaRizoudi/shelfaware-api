import { PositionSummaryDto } from '../../positions/dto/position-summary.dto.js';
import { RoleSummaryDto } from '../../roles/dto/role-summary.dto.js';
import { DepartmentSummaryDto } from './department-summary.dto.js';

export class DepartmentResponseDto extends DepartmentSummaryDto {
  positions: PositionSummaryDto[];
  roles: RoleSummaryDto[];
}
