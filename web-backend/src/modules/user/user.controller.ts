import { Body, Controller, Delete, Get, Headers, Put } from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { UpdateUserDto } from './user.dto.js';
import { UserService } from './user.service.js';

@ApiTags('User')
@ApiSecurity('x-user-id')
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Просмотр своего профиля' })
  getProfile(@Headers('x-user-id') userId?: string) {
    return this.userService.getProfile(userId);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Обновление данных своего аккаунта' })
  updateProfile(
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: UpdateUserDto,
  ) {
    return this.userService.updateProfile(userId, dto);
  }

  @Delete('profile')
  @ApiOperation({ summary: 'Удаление своего аккаунта' })
  deleteProfile(@Headers('x-user-id') userId?: string) {
    return this.userService.deleteProfile(userId);
  }
}
