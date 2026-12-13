import { JwtGuard, UserId } from '../../common/jwt.guard.js';
import { Body, Controller, Delete, Get, UseGuards, Put } from '@nestjs/common';
import { ApiOperation, ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UpdateUserDto } from './user.dto.js';
import { UserService } from './user.service.js';

@ApiTags('User')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Просмотр своего профиля' })
  getProfile(@UserId() userId: string) {
    return this.userService.getProfile(userId);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Обновление данных своего аккаунта' })
  updateProfile(
    @UserId() userId: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.userService.updateProfile(userId, dto);
  }

  @Delete('profile')
  @ApiOperation({ summary: 'Удаление своего аккаунта' })
  deleteProfile(@UserId() userId: string) {
    return this.userService.deleteProfile(userId);
  }
}
