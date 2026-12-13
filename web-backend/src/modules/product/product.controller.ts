import { Body, Controller, Delete, Get, Headers, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { CreateProductDto, UpdateProductDto } from './product.dto.js';
import { ProductService } from './product.service.js';

@ApiTags('Product')
@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  @ApiOperation({ summary: 'Просмотр списка товаров с фильтрацией' })
  @ApiQuery({ name: 'companyId', required: false })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'isAvailable', required: false, type: Boolean })
  findAll(
    @Query('companyId') companyId?: string,
    @Query('categoryId') categoryId?: string,
    @Query('isAvailable') isAvailable?: string,
  ) {
    return this.productService.findAll(companyId, categoryId, isAvailable);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Просмотр конкретного товара' })
  findOne(@Param('id') id: string) {
    return this.productService.findOne(id);
  }

  @Post()
  @ApiSecurity('x-user-id')
  @ApiOperation({ summary: 'Добавление товара (COMPANY)' })
  create(@Headers('x-user-id') userId: string | undefined, @Body() dto: CreateProductDto) {
    return this.productService.create(userId, dto);
  }

  @Put(':id')
  @ApiSecurity('x-user-id')
  @ApiOperation({ summary: 'Редактирование своего товара (COMPANY)' })
  update(
    @Headers('x-user-id') userId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productService.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiSecurity('x-user-id')
  @ApiOperation({ summary: 'Удаление своего товара (COMPANY)' })
  remove(@Headers('x-user-id') userId: string | undefined, @Param('id') id: string) {
    return this.productService.remove(userId, id);
  }
}