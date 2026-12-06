import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UpdateProfileDto } from './dto/user-profile.dto.js';
import { UserService } from './user.service.js';
import type { Request } from 'express';
import { UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { ROLE_NAME } from '../roles/role-names.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { SetUserActiveDto } from './dto/set-user-active.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { CurrentUserDto } from '../auth/dto/current-user.dto.js';

declare module 'express-session' {
  interface SessionData {
    userId: number;
  }
}

@Controller('user-update')
export class UserUpdateController {
  constructor(private readonly userService: UserService) {}

  @UseGuards(AuthGuard)
  @Patch('user')
  @ApiOkResponse({ type: CurrentUserDto })
  async updateProfile(
    @Body() updateProfileDto: UpdateProfileDto,
    @Req() req: Request,
  ): Promise<CurrentUserDto> {
    return this.userService.updateProfile(
      req.session.userId!,
      updateProfileDto,
    );
  }
}

@Controller('users')
@UseGuards(AuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @Roles([ROLE_NAME.ADMIN, ROLE_NAME.MANAGER])
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'roleId', required: false, type: Number })
  @ApiOkResponse({ type: [UserResponseDto] })
  findAll(
    @Req() req: Request,
    @Query('search') search?: string,
    @Query('roleId', new ParseIntPipe({ optional: true })) roleId?: number,
  ): Promise<UserResponseDto[]> {
    return this.userService.findAll(req.session.userId!, search, roleId);
  }

  @Patch(':id')
  @Roles([ROLE_NAME.ADMIN, ROLE_NAME.MANAGER])
  @ApiOkResponse({ type: UserResponseDto })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @Req() req: Request,
  ): Promise<UserResponseDto> {
    return this.userService.update(req.session.userId!, id, dto);
  }

  @Patch(':id/active')
  @Roles([ROLE_NAME.ADMIN, ROLE_NAME.MANAGER])
  @ApiOkResponse({ type: UserResponseDto })
  setActive(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetUserActiveDto,
    @Req() req: Request,
  ): Promise<UserResponseDto> {
    return this.userService.setActive(req.session.userId!, id, dto.isActive);
  }
}
