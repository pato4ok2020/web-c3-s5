import { ProductResponse, ProductWithCompanyResponse } from '../../common/responses.js';
import { errorSchema } from '../../common/error-schema.js';
import { UuidPipe, OptionalUuidPipe } from '../../common/pipes.js';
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
  @ApiResponse({ status: 200, description: 'Список товаров', type: ProductWithCompanyResponse, isArray: true })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })
  findAll(
    @Query('companyId', OptionalUuidPipe) companyId?: string,
    @Query('categoryId', OptionalUuidPipe) categoryId?: string,
  ) {
    return this.productService.findAll(companyId, categoryId);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Добавление товара (COMPANY)' })
  @ApiResponse({ status: 201, description: 'Товар успешно добавлен', type: ProductResponse })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректные данные запроса'), description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403, schema: errorSchema(403, 'Доступ разрешён только пользователям с ролью COMPANY'),
    description: 'Доступ разрешён только пользователям с ролью COMPANY',
  })
  @ApiResponse({
    status: 404, schema: errorSchema(404, 'Профиль компании или категория не найдены'),
    description: 'Профиль компании или категория не найдены',
  })
  create(@UserId() userId: string, @Body() dto: CreateProductDto) {
    return this.productService.create(userId, dto);
  }

  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Редактирование своего товара (COMPANY)' })
  @ApiResponse({ status: 200, description: 'Товар успешно обновлён', type: ProductResponse })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректные данные запроса'), description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403, schema: errorSchema(403, 'Нет прав (не COMPANY или товар принадлежит другой компании)'),
    description: 'Нет прав (не COMPANY или товар принадлежит другой компании)',
  })
  @ApiResponse({
    status: 404, schema: errorSchema(404, 'Товар, профиль компании или категория не найдены'),
    description: 'Товар, профиль компании или категория не найдены',
  })
  update(
    @UserId() userId: string,
    @Param('id', UuidPipe) id: string,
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
    type: ProductResponse,
  })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403, schema: errorSchema(403, 'Нет прав (не COMPANY или товар принадлежит другой компании)'),
    description: 'Нет прав (не COMPANY или товар принадлежит другой компании)',
  })
  @ApiResponse({
    status: 404, schema: errorSchema(404, 'Товар или профиль компании не найдены'),
    description: 'Товар или профиль компании не найдены',
  })
  remove(@UserId() userId: string, @Param('id', UuidPipe) id: string) {
    return this.productService.remove(userId, id);
  }
}
