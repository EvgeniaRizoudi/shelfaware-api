import { PositionSummaryDto } from './position-summary.dto.js';

export class PositionResponseDto extends PositionSummaryDto {
  departmentId: number | null;
  roleId: number;
}
