import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { CreateCategoryDto } from './category.dto.js';
import { CategoryService } from './category.service.js';

@ApiTags('Category')
@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get()
  @ApiOperation({ summary: 'Просмотр списка всех категорий' })
  findAll() {
    return this.categoryService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Просмотр конкретной категории' })
  findOne(@Param('id') id: string) {
    return this.categoryService.findOne(id);
  }

  @Post()
  @ApiSecurity('x-user-id')
  @ApiOperation({ summary: 'Создание новой категории (COMPANY)' })
  create(
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: CreateCategoryDto,
  ) {
    return this.categoryService.create(userId, dto);
  }
}
