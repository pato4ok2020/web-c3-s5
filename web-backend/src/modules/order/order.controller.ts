import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import {
  AddCartPositionDto,
  CheckoutOrderDto,
  UpdateCartPositionDto,
  UpdateOrderStatusDto,
} from './order.dto.js';
import { OrderService } from './order.service.js';

@ApiTags('Order')
@ApiSecurity('x-user-id')
@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get('cart')
  @ApiOperation({ summary: 'Просмотр текущей корзины (CLIENT)' })
  getCart(@Headers('x-user-id') userId?: string) {
    return this.orderService.getCart(userId);
  }

  @Post('cart/position')
  @ApiOperation({ summary: 'Добавление товара в корзину (CLIENT)' })
  addCartPosition(
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: AddCartPositionDto,
  ) {
    return this.orderService.addCartPosition(userId, dto);
  }

  @Put('cart/position/:id')
  @ApiOperation({ summary: 'Изменение количества товара в корзине (CLIENT)' })
  updateCartPosition(
    @Headers('x-user-id') userId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateCartPositionDto,
  ) {
    return this.orderService.updateCartPosition(userId, id, dto);
  }

  @Delete('cart/position/:id')
  @ApiOperation({ summary: 'Удаление позиции из корзины (CLIENT)' })
  removeCartPosition(
    @Headers('x-user-id') userId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.orderService.removeCartPosition(userId, id);
  }

  @Post('cart/checkout')
  @ApiOperation({ summary: 'Оформление заказа (CLIENT)' })
  checkout(
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: CheckoutOrderDto,
  ) {
    return this.orderService.checkout(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Просмотр списка заказов (CLIENT, COMPANY)' })
  findAll(@Headers('x-user-id') userId?: string) {
    return this.orderService.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Просмотр конкретного заказа (CLIENT, COMPANY)' })
  findOne(
    @Headers('x-user-id') userId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.orderService.findOne(userId, id);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Изменение статуса заказа (COMPANY, отмена NEW — CLIENT)',
  })
  updateStatus(
    @Headers('x-user-id') userId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orderService.updateStatus(userId, id, dto);
  }
}
