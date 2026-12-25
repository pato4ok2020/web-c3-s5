import { CategoryResponse } from '../../common/responses.js';
import { errorSchema } from '../../common/error-schema.js';
import { JwtGuard, UserId } from '../../common/jwt.guard.js';
import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateCategoryDto } from './category.dto.js';
import { CategoryService } from './category.service.js';

@ApiTags('Category')
@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get()
  @ApiOperation({ summary: 'Просмотр списка всех категорий' })
  @ApiResponse({ status: 200, description: 'Список всех категорий', type: CategoryResponse, isArray: true })
  findAll() {
    return this.categoryService.findAll();
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Создание новой категории (COMPANY)' })
  @ApiResponse({ status: 201, description: 'Категория успешно создана', type: CategoryResponse })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректные данные запроса'), description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403, schema: errorSchema(403, 'Доступ разрешён только пользователям с ролью COMPANY'),
    description: 'Доступ разрешён только пользователям с ролью COMPANY',
  })
  @ApiResponse({ status: 404, schema: errorSchema(404, 'Профиль компании не найден'), description: 'Профиль компании не найден' })
  @ApiResponse({
    status: 409, schema: errorSchema(409, 'Категория с таким названием уже существует'),
    description: 'Категория с таким названием уже существует',
  })
  create(@UserId() userId: string, @Body() dto: CreateCategoryDto) {
    return this.categoryService.create(userId, dto);
  }
}
