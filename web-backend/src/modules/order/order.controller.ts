import { JwtGuard, UserId } from '../../common/jwt.guard.js';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  AddCartPositionDto,
  CheckoutOrderDto,
  UpdateCartPositionDto,
  UpdateOrderStatusDto,
} from './order.dto.js';
import { OrderService } from './order.service.js';

@ApiTags('Order')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get('cart')
  @ApiOperation({ summary: 'Просмотр текущей корзины (CLIENT)' })
  @ApiResponse({ status: 200, description: 'Текущая корзина клиента' })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Доступ разрешён только пользователям с ролью CLIENT',
  })
  @ApiResponse({ status: 404, description: 'Профиль клиента не найден' })
  getCart(@UserId() userId: string) {
    return this.orderService.getCart(userId);
  }

  @Post('cart/position')
  @ApiOperation({ summary: 'Добавление товара в корзину (CLIENT)' })
  @ApiResponse({
    status: 201,
    description: 'Товар добавлен в корзину или увеличено количество',
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные или товар недоступен',
  })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Доступ разрешён только пользователям с ролью CLIENT',
  })
  @ApiResponse({
    status: 404,
    description: 'Товар или профиль клиента не найдены',
  })
  addCartPosition(@UserId() userId: string, @Body() dto: AddCartPositionDto) {
    return this.orderService.addCartPosition(userId, dto);
  }

  @Put('cart/position/:id')
  @ApiOperation({ summary: 'Изменение количества товара в корзине (CLIENT)' })
  @ApiResponse({
    status: 200,
    description: 'Количество товара в корзине обновлено',
  })
  @ApiResponse({ status: 400, description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Нет доступа к позиции корзины или пользователь не CLIENT',
  })
  @ApiResponse({
    status: 404,
    description: 'Позиция корзины или профиль клиента не найдены',
  })
  updateCartPosition(
    @UserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCartPositionDto,
  ) {
    return this.orderService.updateCartPosition(userId, id, dto);
  }

  @Delete('cart/position/:id')
  @ApiOperation({ summary: 'Удаление позиции из корзины (CLIENT)' })
  @ApiResponse({ status: 200, description: 'Позиция удалена из корзины' })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Нет доступа к позиции корзины или пользователь не CLIENT',
  })
  @ApiResponse({
    status: 404,
    description: 'Позиция корзины или профиль клиента не найдены',
  })
  removeCartPosition(@UserId() userId: string, @Param('id') id: string) {
    return this.orderService.removeCartPosition(userId, id);
  }

  @Post('cart/checkout')
  @ApiOperation({ summary: 'Оформление заказа (CLIENT)' })
  @ApiResponse({
    status: 201,
    description: 'Заказ успешно оформлен для товаров выбранной компании',
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные или в корзине нет товаров этой компании',
  })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Доступ разрешён только пользователям с ролью CLIENT',
  })
  @ApiResponse({ status: 404, description: 'Профиль клиента не найден' })
  checkout(@UserId() userId: string, @Body() dto: CheckoutOrderDto) {
    return this.orderService.checkout(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Просмотр списка заказов (CLIENT, COMPANY)' })
  @ApiResponse({
    status: 200,
    description: 'Список заказов текущего пользователя или компании',
  })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  findAll(@UserId() userId: string) {
    return this.orderService.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Просмотр конкретного заказа (CLIENT, COMPANY)' })
  @ApiResponse({
    status: 200,
    description: 'Информация о заказе и его позициях',
  })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({ status: 403, description: 'Нет доступа к заказу' })
  @ApiResponse({ status: 404, description: 'Заказ не найден' })
  findOne(@UserId() userId: string, @Param('id') id: string) {
    return this.orderService.findOne(userId, id);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Изменение статуса заказа (COMPANY, отмена NEW — CLIENT)',
  })
  @ApiResponse({ status: 200, description: 'Статус заказа успешно обновлён' })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные или недопустимый переход статуса',
  })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Нет доступа к заказу или действие запрещено для роли',
  })
  @ApiResponse({ status: 404, description: 'Заказ не найден' })
  updateStatus(
    @UserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orderService.updateStatus(userId, id, dto);
  }
}
