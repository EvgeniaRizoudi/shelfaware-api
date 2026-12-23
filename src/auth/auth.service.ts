import {
  ForbiddenException,
  Injectable,
  UnprocessableEntityException,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { randomBytes } from 'node:crypto';
import { ForgotDto } from './dto/forgot.dto.js';
import { ResetDto } from './dto/reset.dto.js';
import { CurrentUserDto } from './dto/current-user.dto.js';
import { canRegister, getPlacementErrors } from './register-rules.js';

const currentUserSelect = {
  id: true,
  email: true,
  name: true,
  role: { select: { id: true, name: true } },
  department: { select: { id: true, name: true } },
  position: { select: { id: true, name: true } },
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async register(
    dto: RegisterDto,
    registrarId: number,
  ): Promise<CurrentUserDto> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new UnprocessableEntityException({
        message: 'Validation failed',
        errors: { email: ['Email already in use'] },
      });
    }
    const [role, position, registrar] = await Promise.all([
      this.prisma.role.findUnique({ where: { id: dto.roleId } }),
      this.prisma.position.findUnique({
        where: { id: dto.positionId },
        include: { role: { select: { name: true } } },
      }),
      this.prisma.user.findUnique({
        where: { id: registrarId },
        select: {
          departmentId: true,
          role: { select: { name: true } },
          position: { select: { name: true } },
        },
      }),
    ]);
    if (!registrar) {
      throw new UnauthorizedException();
    }
    if (!role || !position) {
      throw new UnprocessableEntityException({
        message: 'Validation failed',
        errors: {
          ...(!role && { roleId: ['validation.invalid_selection'] }),
          ...(!position && { positionId: ['validation.invalid_selection'] }),
        },
      });
    }
    const newUser = {
      roleName: role.name,
      departmentId: dto.departmentId ?? null,
      positionDepartmentId: position.departmentId,
      positionRoleName: position.role.name,
    };
    const placementErrors = getPlacementErrors(newUser);
    if (Object.keys(placementErrors).length > 0) {
      throw new UnprocessableEntityException({
        message: 'Validation failed',
        errors: placementErrors,
      });
    }
    if (
      !canRegister(
        {
          roleName: registrar.role.name,
          departmentId: registrar.departmentId,
          positionName: registrar.position?.name,
        },
        newUser,
      )
    ) {
      throw new ForbiddenException();
    }

    const hash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        password: hash,
        roleId: role.id,
        departmentId: newUser.departmentId,
        positionId: position.id,
      },
      select: currentUserSelect,
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
      position: user.position,
    };
  }

  async login(dto: LoginDto): Promise<CurrentUserDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { ...currentUserSelect, password: true, isActive: true },
    });
    if (!user) {
      throw new UnauthorizedException('validation.invalid_credentials');
    }
    const ok = await argon2.verify(user.password, dto.password);
    if (!ok) {
      throw new UnauthorizedException('validation.invalid_credentials');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('validation.account_deactivated');
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
      position: user.position,
    };
  }

  async getCurrentUser(userId: number): Promise<CurrentUserDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { ...currentUserSelect, isActive: true },
    });
    if (!user?.isActive) {
      throw new UnauthorizedException();
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
      position: user.position,
    };
  }

  async forgotPassword(dto: ForgotDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) {
      return;
    }

    const resetToken = await this.prisma.passwordToken.create({
      data: {
        token: randomBytes(32).toString('hex'),
        userId: user.id,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    });

    await this.mail.sendResetEmail(user.email, resetToken.token);
    return;
  }

  async resetPassword(dto: ResetDto) {
    const resetToken = await this.prisma.passwordToken.findUnique({
      where: { token: dto.token },
    });
    if (!resetToken || resetToken.expiresAt < new Date()) {
      throw new UnprocessableEntityException({
        message: 'Validation failed',
        errors: { token: ['Invalid or expired token'] },
      });
    }

    const hash = await argon2.hash(dto.password);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetToken.userId },
        data: { password: hash },
      }),
      this.prisma.passwordToken.delete({ where: { id: resetToken.id } }),
    ]);
  }
}
