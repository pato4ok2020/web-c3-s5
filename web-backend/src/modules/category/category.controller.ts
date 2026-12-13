import { JwtGuard, UserId } from '../../common/jwt.guard.js';
import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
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
  @ApiResponse({ status: 200, description: 'Список всех категорий' })
  findAll() {
    return this.categoryService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Просмотр конкретной категории' })
  @ApiResponse({ status: 200, description: 'Данные категории' })
  @ApiResponse({ status: 404, description: 'Категория не найдена' })
  findOne(@Param('id') id: string) {
    return this.categoryService.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Создание новой категории (COMPANY)' })
  @ApiResponse({ status: 201, description: 'Категория успешно создана' })
  @ApiResponse({ status: 400, description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Доступ разрешён только пользователям с ролью COMPANY',
  })
  @ApiResponse({ status: 404, description: 'Профиль компании не найден' })
  @ApiResponse({
    status: 409,
    description: 'Категория с таким названием уже существует',
  })
  create(@UserId() userId: string, @Body() dto: CreateCategoryDto) {
    return this.categoryService.create(userId, dto);
  }
}
