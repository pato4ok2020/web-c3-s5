import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { db } from '../../prisma/db.js';
import {
  AddCartPositionDto,
  CheckoutOrderDto,
  UpdateCartPositionDto,
  UpdateOrderStatusDto,
} from './order.dto.js';
import { requireClient, requireUser } from '../../common/auth-context.js';

@Injectable()
export class OrderService {
  private async getOrCreateCart(clientId: string) {
    const existingCart = await db.orm.public.Order.where({
      clientId,
      status: 'CART',
    })
      .include('positions')
      .first();

    if (existingCart) {
      return existingCart;
    }

    const createdCart = await db.orm.public.Order.create({
      clientId,
      status: 'CART',
      address: null,
    });

    return { ...createdCart, positions: [] };
  }

  async getCart(userId?: string) {
    const { client } = await requireClient(userId);
    return this.getOrCreateCart(client.id);
  }

  async addCartPosition(userId: string | undefined, dto: AddCartPositionDto) {
    const { client } = await requireClient(userId);
    const product = await db.orm.public.Product.where({
      id: dto.productId,
    }).first();
    if (!product) {
      throw new NotFoundException('Товар не найден');
    }

    const cart = await this.getOrCreateCart(client.id);
    const existingPosition = await db.orm.public.OrderPosition.where({
      orderId: cart.id,
      productId: product.id,
    }).first();

    if (existingPosition) {
      return db.orm.public.OrderPosition.where({
        id: existingPosition.id,
      }).update({
        amount: existingPosition.amount + dto.amount,
      });
    }

    return db.orm.public.OrderPosition.create({
      orderId: cart.id,
      productId: product.id,
      amount: dto.amount,
      cost: product.cost,
    });
  }

  async updateCartPosition(
    userId: string | undefined,
    positionId: string,
    dto: UpdateCartPositionDto,
  ) {
    const { client } = await requireClient(userId);
    const position = await db.orm.public.OrderPosition.where({
      id: positionId,
    }).first();
    if (!position) {
      throw new NotFoundException('Позиция не найдена');
    }

    const order = await db.orm.public.Order.where({
      id: position.orderId,
    }).first();
    if (!order || order.clientId !== client.id || order.status !== 'CART') {
      throw new ForbiddenException('Нет доступа к этой позиции корзины');
    }

    return db.orm.public.OrderPosition.where({ id: positionId }).update({
      amount: dto.amount,
    });
  }

  async removeCartPosition(userId: string | undefined, positionId: string) {
    const { client } = await requireClient(userId);
    const position = await db.orm.public.OrderPosition.where({
      id: positionId,
    }).first();
    if (!position) {
      throw new NotFoundException('Позиция не найдена');
    }

    const order = await db.orm.public.Order.where({
      id: position.orderId,
    }).first();
    if (!order || order.clientId !== client.id || order.status !== 'CART') {
      throw new ForbiddenException('Нет доступа к этой позиции корзины');
    }

    return db.orm.public.OrderPosition.where({ id: positionId }).delete();
  }

  async checkout(userId: string | undefined, dto: CheckoutOrderDto) {
    const { client } = await requireClient(userId);
    const cart = await this.getOrCreateCart(client.id);

    if (cart.positions.length === 0) {
      throw new BadRequestException('Корзина пуста');
    }

    return db.orm.public.Order.where({ id: cart.id }).update({
      address: dto.address,
      status: 'NEW',
    });
  }

  async findAll(userId?: string) {
    const user = await requireUser(userId);

    if (user.role === 'CLIENT') {
      const client = await db.orm.public.Client.where({
        userId: user.id,
      }).first();
      if (!client) {
        return [];
      }
      return db.orm.public.Order.where({ clientId: client.id })
        .include('positions')
        .all();
    }

    const company = await db.orm.public.Company.where({
      userId: user.id,
    }).first();
    if (!company) {
      return [];
    }

    const companyProducts = await db.orm.public.Product.where({
      companyId: company.id,
    }).all();
    const companyProductIds = new Set(
      companyProducts.map((product) => product.id),
    );

    const orders = await db.orm.public.Order.include('positions').all();
    return orders.filter(
      (order) =>
        order.status !== 'CART' &&
        order.positions.some((position) =>
          companyProductIds.has(position.productId),
        ),
    );
  }

  async findOne(userId: string | undefined, id: string) {
    const user = await requireUser(userId);
    const order = await db.orm.public.Order.where({ id })
      .include('positions')
      .first();
    if (!order) {
      throw new NotFoundException('Заказ не найден');
    }

    if (user.role === 'CLIENT') {
      const client = await db.orm.public.Client.where({
        userId: user.id,
      }).first();
      if (!client || order.clientId !== client.id) {
        throw new ForbiddenException('Нет доступа к заказу');
      }
    }

    return order;
  }

  async updateStatus(
    userId: string | undefined,
    id: string,
    dto: UpdateOrderStatusDto,
  ) {
    const user = await requireUser(userId);
    const order = await db.orm.public.Order.where({ id }).first();
    if (!order) {
      throw new NotFoundException('Заказ не найден');
    }

    if (user.role === 'CLIENT') {
      const client = await db.orm.public.Client.where({
        userId: user.id,
      }).first();
      if (!client || order.clientId !== client.id) {
        throw new ForbiddenException('Нет доступа к заказу');
      }
      if (dto.status !== 'CANCELED' || order.status !== 'NEW') {
        throw new ForbiddenException(
          'Клиент может отменить только новый заказ',
        );
      }
    }

    return db.orm.public.Order.where({ id }).update({ status: dto.status });
  }
}
