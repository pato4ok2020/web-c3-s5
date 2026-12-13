import { JwtGuard, UserId } from '../../common/jwt.guard.js';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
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
  @ApiResponse({ status: 200, description: 'Список товаров' })
  findAll(
    @Query('companyId') companyId?: string,
    @Query('categoryId') categoryId?: string,
    @Query('isAvailable') isAvailable?: string,
  ) {
    return this.productService.findAll(companyId, categoryId, isAvailable);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Просмотр конкретного товара' })
  @ApiResponse({ status: 200, description: 'Информация о товаре' })
  @ApiResponse({ status: 404, description: 'Товар не найден' })
  findOne(@Param('id') id: string) {
    return this.productService.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Добавление товара (COMPANY)' })
  @ApiResponse({ status: 201, description: 'Товар успешно добавлен' })
  @ApiResponse({ status: 400, description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Доступ разрешён только пользователям с ролью COMPANY',
  })
  @ApiResponse({
    status: 404,
    description: 'Профиль компании или категория не найдены',
  })
  create(@UserId() userId: string, @Body() dto: CreateProductDto) {
    return this.productService.create(userId, dto);
  }

  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Редактирование своего товара (COMPANY)' })
  @ApiResponse({ status: 200, description: 'Товар успешно обновлён' })
  @ApiResponse({ status: 400, description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Нет прав (не COMPANY или товар принадлежит другой компании)',
  })
  @ApiResponse({
    status: 404,
    description: 'Товар, профиль компании или категория не найдены',
  })
  update(
    @UserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productService.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Удаление своего товара (COMPANY)' })
  @ApiResponse({
    status: 200,
    description:
      'Товар удалён или снят с продажи (если есть в оформленных заказах)',
  })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Нет прав (не COMPANY или товар принадлежит другой компании)',
  })
  @ApiResponse({
    status: 404,
    description: 'Товар или профиль компании не найдены',
  })
  remove(@UserId() userId: string, @Param('id') id: string) {
    return this.productService.remove(userId, id);
  }
}
