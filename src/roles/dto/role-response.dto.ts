import { DepartmentSummaryDto } from '../../departments/dto/department-summary.dto.js';
import { RoleSummaryDto } from './role-summary.dto.js';

export class RoleResponseDto extends RoleSummaryDto {
  departments: DepartmentSummaryDto[];
}
