import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { randomInt } from 'node:crypto';
import { db } from '../../prisma/db.js';
import {
  AddCartPositionDto,
  CheckoutOrderDto,
  UpdateCartPositionDto,
  UpdateOrderStatusDto,
} from './order.dto.js';
import { requireClient, requireUser } from '../../common/auth-context.js';

const NEXT_STATUSES: Record<string, string[]> = {
  NEW: ['COOKING', 'CANCELED'],
  COOKING: ['DELIVERING', 'CANCELED'],
  DELIVERING: ['DELIVERED'],
};

@Injectable()
export class OrderService {
  private async getCompanyProductIds(userId: string) {
    const company = await db.orm.public.Company.where({ userId }).first();
    if (!company) return new Set<string>();
    const products = await db.orm.public.Product.where({
      companyId: company.id,
    }).all();
    return new Set<string>(products.map((product) => product.id));
  }

  private isCompanyOrder(
    order: { status: string; positions: readonly { productId: string }[] },
    productIds: Set<string>,
  ) {
    return (
      order.status !== 'CART' &&
      order.positions.length > 0 &&
      order.positions.every((position) => productIds.has(position.productId))
    );
  }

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

  private async generateOrderNumber() {
    const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    for (;;) {
      const code = Array.from(
        { length: 6 },
        () => alphabet[randomInt(alphabet.length)],
      ).join('');
      const number = `${code.slice(0, 3)}-${code.slice(3)}`;
      const taken = await db.orm.public.Order.where({ number }).first();
      if (!taken) return number;
    }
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

    if (product.isAvailable === false) {
      throw new BadRequestException('Товар недоступен');
    }

    const cart = await this.getOrCreateCart(client.id);
    const existingPosition = await db.orm.public.OrderPosition.where({
      orderId: cart.id,
      productId: product.id,
    }).first();

    const totalAmount = (existingPosition?.amount ?? 0) + dto.amount;
    if (totalAmount > product.amount) {
      throw new BadRequestException('Недостаточно товара на складе');
    }

    if (existingPosition) {
      return db.orm.public.OrderPosition.where({
        id: existingPosition.id,
      }).update({
        amount: totalAmount,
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

    const product = await db.orm.public.Product.where({
      id: position.productId,
    }).first();
    if (!product || product.isAvailable === false) {
      throw new BadRequestException('Товар недоступен');
    }
    if (dto.amount > product.amount) {
      throw new BadRequestException('Недостаточно товара на складе');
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

    const products = await db.orm.public.Product.where({
      companyId: dto.companyId,
    }).all();
    const productMap = new Map(
      products.map((product) => [product.id, product]),
    );
    const positions = cart.positions.filter((position) =>
      productMap.has(position.productId),
    );

    if (positions.length === 0) {
      throw new BadRequestException('В корзине нет товаров этой компании');
    }

    for (const position of positions) {
      const product = productMap.get(position.productId)!;
      if (product.isAvailable === false) {
        throw new BadRequestException(`Товар «${product.name}» недоступен`);
      }
      if (position.amount > product.amount) {
        throw new BadRequestException(
          `Недостаточно товара «${product.name}» на складе`,
        );
      }
    }

    const number = await this.generateOrderNumber();

    return db.transaction(async (tx) => {
      const order = await tx.orm.public.Order.create({
        clientId: client.id,
        status: 'NEW',
        address: dto.address,
        number,
      });
      for (const position of positions) {
        const product = productMap.get(position.productId)!;
        await tx.orm.public.OrderPosition.where({ id: position.id }).update({
          orderId: order.id,
        });
        await tx.orm.public.Product.where({ id: product.id }).update({
          amount: product.amount - position.amount,
        });
      }
      return order;
    });
  }

  async findAll(userId?: string) {
    const user = await requireUser(userId);

    if (user.role === 'CLIENT') {
      const client = await db.orm.public.Client.where({
        userId: user.id,
      }).first();
      if (!client) return [];
      const orders = await db.orm.public.Order.where({ clientId: client.id })
        .include('positions')
        .all();
      return orders.filter((order) => order.status !== 'CART');
    }

    const productIds = await this.getCompanyProductIds(user.id);
    const orders = await db.orm.public.Order.include('positions').all();
    return orders.filter((order) => this.isCompanyOrder(order, productIds));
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
    } else {
      const productIds = await this.getCompanyProductIds(user.id);
      if (!this.isCompanyOrder(order, productIds)) {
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
    const order = await this.findOne(userId, id);
    const user = await requireUser(userId);

    if (user.role === 'CLIENT') {
      if (dto.status !== 'CANCELED' || order.status !== 'NEW') {
        throw new ForbiddenException(
          'Клиент может отменить только новый заказ',
        );
      }
    } else if (!NEXT_STATUSES[order.status]?.includes(dto.status)) {
      throw new BadRequestException(
        `Нельзя сменить статус ${order.status} на ${dto.status}`,
      );
    }

    return db.orm.public.Order.where({ id }).update({ status: dto.status });
  }
}
