import { JwtGuard, UserId } from '../../common/jwt.guard.js';
import {
  Body,
  Controller,
  Delete,
  Get,
  UseGuards,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOperation, ApiBearerAuth, ApiTags } from '@nestjs/swagger';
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
  getCart(@UserId() userId: string) {
    return this.orderService.getCart(userId);
  }

  @Post('cart/position')
  @ApiOperation({ summary: 'Добавление товара в корзину (CLIENT)' })
  addCartPosition(
    @UserId() userId: string,
    @Body() dto: AddCartPositionDto,
  ) {
    return this.orderService.addCartPosition(userId, dto);
  }

  @Put('cart/position/:id')
  @ApiOperation({ summary: 'Изменение количества товара в корзине (CLIENT)' })
  updateCartPosition(
    @UserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCartPositionDto,
  ) {
    return this.orderService.updateCartPosition(userId, id, dto);
  }

  @Delete('cart/position/:id')
  @ApiOperation({ summary: 'Удаление позиции из корзины (CLIENT)' })
  removeCartPosition(
    @UserId() userId: string,
    @Param('id') id: string,
  ) {
    return this.orderService.removeCartPosition(userId, id);
  }

  @Post('cart/checkout')
  @ApiOperation({ summary: 'Оформление заказа (CLIENT)' })
  checkout(
    @UserId() userId: string,
    @Body() dto: CheckoutOrderDto,
  ) {
    return this.orderService.checkout(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Просмотр списка заказов (CLIENT, COMPANY)' })
  findAll(@UserId() userId: string) {
    return this.orderService.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Просмотр конкретного заказа (CLIENT, COMPANY)' })
  findOne(
    @UserId() userId: string,
    @Param('id') id: string,
  ) {
    return this.orderService.findOne(userId, id);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Изменение статуса заказа (COMPANY, отмена NEW — CLIENT)',
  })
  updateStatus(
    @UserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orderService.updateStatus(userId, id, dto);
  }
}
