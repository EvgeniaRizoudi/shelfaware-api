import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UpdateProfileDto } from './dto/user-profile.dto.js';
import { UserService } from './user.service.js';
import type { Request } from 'express';
import { UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { ApiOkResponse } from '@nestjs/swagger';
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
