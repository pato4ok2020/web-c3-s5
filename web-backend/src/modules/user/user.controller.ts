import { DeletedResponse, ProfileResponse, UserResponse } from '../../common/responses.js';
import { errorSchema } from '../../common/error-schema.js';
import { JwtGuard, UserId } from '../../common/jwt.guard.js';
import { Body, Controller, Delete, Get, Put, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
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
  @ApiResponse({ status: 200, description: 'Данные профиля пользователя', type: ProfileResponse })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  getProfile(@UserId() userId: string) {
    return this.userService.getProfile(userId);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Обновление данных своего аккаунта' })
  @ApiResponse({
    status: 200,
    description: 'Данные аккаунта успешно обновлены',
    type: UserResponse,
  })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректные данные запроса'), description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({ status: 409, schema: errorSchema(409, 'Указанный email уже занят'), description: 'Указанный email уже занят' })
  updateProfile(@UserId() userId: string, @Body() dto: UpdateUserDto) {
    return this.userService.updateProfile(userId, dto);
  }

  @Delete('profile')
  @ApiOperation({ summary: 'Удаление своего аккаунта' })
  @ApiResponse({
    status: 200,
    description: 'Аккаунт удалён или обезличен при наличии истории заказов',
    type: DeletedResponse,
  })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 409, schema: errorSchema(409, 'Невозможно удалить аккаунт при наличии активных заказов'),
    description: 'Невозможно удалить аккаунт при наличии активных заказов',
  })
  deleteProfile(@UserId() userId: string) {
    return this.userService.deleteProfile(userId);
  }
}
