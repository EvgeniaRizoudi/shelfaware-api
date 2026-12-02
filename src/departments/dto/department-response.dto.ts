import { PositionSummaryDto } from '../../positions/dto/position-summary.dto.js';
import { DepartmentSummaryDto } from './department-summary.dto.js';

export class DepartmentResponseDto extends DepartmentSummaryDto {
  positions: PositionSummaryDto[];
}
