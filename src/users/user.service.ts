import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma.service.js';
import { UpdateProfileDto } from './dto/user-profile.dto.js';
import { AuthService } from '../auth/auth.service.js';
import { CurrentUserDto } from '../auth/dto/current-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import {
  getPlacementErrors,
  managedDepartments,
} from '../auth/register-rules.js';
import { ROLE_NAME } from '../roles/role-names.js';
import { canDeactivateUser, canManageUser } from './user-rules.js';

const userResponseSelect = {
  id: true,
  email: true,
  name: true,
  isActive: true,
  role: { select: { id: true, name: true } },
  department: { select: { id: true, name: true } },
  position: { select: { id: true, name: true } },
} as const;

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  async updateProfile(
    userId: number,
    dto: UpdateProfileDto,
  ): Promise<CurrentUserDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new UnauthorizedException();
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name,
        password: dto.password ? await argon2.hash(dto.password) : undefined,
      },
    });

    return this.authService.getCurrentUser(userId);
  }

  async findAll(
    actorId: number,
    search?: string,
    roleId?: number,
  ): Promise<UserResponseDto[]> {
    const actor = await this.getActor(actorId);
    if (actor.roleName === ROLE_NAME.MANAGER && actor.departmentId === null) {
      return [];
    }
    return this.prisma.user.findMany({
      where: {
        id: { not: actor.id }, // your own details are in the profile
        ...(actor.roleName === ROLE_NAME.MANAGER && {
          departmentId: {
            in: managedDepartments(actor.departmentId, actor.positionName),
          },
        }),
        ...(roleId && { roleId }),
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      select: userResponseSelect,
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }, { id: 'asc' }],
    });
  }

  async update(
    actorId: number,
    userId: number,
    dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const actor = await this.getActor(actorId);
    const target = await this.getTarget(userId);
    if (!canManageUser(actor, target)) {
      throw new ForbiddenException();
    }

    // a manager only moves people, name and email stay as they are
    const isManager = actor.roleName === ROLE_NAME.MANAGER;
    const emailOwner = isManager
      ? null
      : await this.prisma.user.findUnique({
          where: { email: dto.email },
          select: { id: true },
        });
    if (emailOwner && emailOwner.id !== userId) {
      throw new UnprocessableEntityException({
        message: 'Validation failed',
        errors: { email: ['Email already in use'] },
      });
    }

    const [role, position] = await Promise.all([
      this.prisma.role.findUnique({ where: { id: dto.roleId } }),
      this.prisma.position.findUnique({
        where: { id: dto.positionId },
        include: { role: { select: { name: true } } },
      }),
    ]);
    if (!role || !position) {
      throw new UnprocessableEntityException({
        message: 'Validation failed',
        errors: {
          ...(!role && { roleId: ['validation.invalid_selection'] }),
          ...(!position && { positionId: ['validation.invalid_selection'] }),
        },
      });
    }
    if (isManager && role.name !== target.roleName) {
      throw new ForbiddenException();
    }

    // a manager cannot move someone outside the departments they answer for
    const isOutside =
      isManager &&
      !managedDepartments(actor.departmentId, actor.positionName).includes(
        dto.departmentId!,
      );
    const departmentId = isOutside
      ? actor.departmentId
      : (dto.departmentId ?? null);
    const placementErrors = getPlacementErrors({
      roleName: role.name,
      departmentId,
      positionDepartmentId: position.departmentId,
      positionRoleName: position.role.name,
    });
    if (Object.keys(placementErrors).length > 0) {
      throw new UnprocessableEntityException({
        message: 'Validation failed',
        errors: placementErrors,
      });
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        name: isManager ? undefined : dto.name,
        email: isManager ? undefined : dto.email,
        roleId: role.id,
        departmentId,
        positionId: position.id,
      },
      select: userResponseSelect,
    });
  }

  async setActive(
    actorId: number,
    userId: number,
    isActive: boolean,
  ): Promise<UserResponseDto> {
    const actor = await this.getActor(actorId);
    const target = await this.getTarget(userId);
    const allowed = isActive
      ? canManageUser(actor, target)
      : canDeactivateUser(actor, target);
    if (!allowed) {
      throw new ForbiddenException();
    }
    return this.prisma.user.update({
      where: { id: userId },
      data: { isActive },
      select: userResponseSelect,
    });
  }

  private async getActor(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        departmentId: true,
        role: { select: { name: true } },
        position: { select: { name: true } },
      },
    });
    if (!user) {
      throw new UnauthorizedException();
    }
    return {
      id: user.id,
      roleName: user.role.name,
      departmentId: user.departmentId,
      positionName: user.position.name,
    };
  }

  private async getTarget(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        departmentId: true,
        role: { select: { name: true } },
      },
    });
    if (!user) {
      throw new NotFoundException();
    }
    return {
      id: user.id,
      roleName: user.role.name,
      departmentId: user.departmentId,
    };
  }
}
