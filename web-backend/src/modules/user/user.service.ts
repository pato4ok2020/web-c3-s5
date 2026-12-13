import { ConflictException, Injectable } from '@nestjs/common';
import { hashPassword, withoutPassword } from '../../common/password.js';

import { db } from '../../prisma/db.js';
import { UpdateUserDto } from './user.dto.js';
import { requireUser } from '../../common/auth-context.js';

const ACTIVE_STATUSES = ['NEW', 'COOKING', 'DELIVERING'];

@Injectable()
export class UserService {
  async getProfile(userId?: string) {
    const user = await requireUser(userId);
    const profile =
      user.role === 'CLIENT'
        ? await db.orm.public.Client.where({ userId: user.id }).first()
        : await db.orm.public.Company.where({ userId: user.id }).first();

    return { ...withoutPassword(user), profile };
  }

  async updateProfile(userId: string | undefined, dto: UpdateUserDto) {
    const user = await requireUser(userId);

    if (dto.email !== undefined && dto.email !== user.email) {
      const taken = await db.orm.public.User.where({ email: dto.email }).first();
      if (taken) throw new ConflictException('Этот email уже занят');
    }
    const passwordHash =
      dto.password !== undefined ? await hashPassword(dto.password) : undefined;

    return db.transaction(async (tx) => {
      const updatedUser = await tx.orm.public.User.where({
        id: user.id,
      }).update({
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(passwordHash !== undefined ? { password: passwordHash } : {}),
      });

      if (dto.name !== undefined && user.role === 'CLIENT') {
        await tx.orm.public.Client.where({ userId: user.id }).update({
          name: dto.name,
        });
      }

      if (dto.name !== undefined && user.role === 'COMPANY') {
        await tx.orm.public.Company.where({ userId: user.id }).update({
          name: dto.name,
        });
      }

      return updatedUser && withoutPassword(updatedUser);
    });
  }

  async deleteProfile(userId?: string) {
    const user = await requireUser(userId);

    return db.transaction(async (tx) => {
      let keepHistory = false;

      if (user.role === 'CLIENT') {
        const client = await tx.orm.public.Client.where({
          userId: user.id,
        }).first();

        if (client) {
          const orders = await tx.orm.public.Order.where({
            clientId: client.id,
          }).all();
          if (orders.some((o) => ACTIVE_STATUSES.includes(o.status))) {
            throw new ConflictException('Сначала завершите активные заказы');
          }

          for (const cart of orders.filter((o) => o.status === 'CART')) {
            await tx.orm.public.OrderPosition.where({
              orderId: cart.id,
            }).deleteAll();
            await tx.orm.public.Order.where({ id: cart.id }).delete();
          }
          await tx.orm.public.Review.where({ clientId: client.id }).deleteAll();

          keepHistory = orders.some((o) => o.status !== 'CART');
          if (keepHistory) {
            await tx.orm.public.Client.where({ id: client.id }).update({
              name: 'Удалённый пользователь',
            });
          } else {
            await tx.orm.public.Client.where({ id: client.id }).delete();
          }
        }
      } else {
        const company = await tx.orm.public.Company.where({
          userId: user.id,
        }).first();

        if (company) {
          const products = await tx.orm.public.Product.where({
            companyId: company.id,
          }).all();

          const cartPositionIds: string[] = [];
          for (const product of products) {
            const positions = await tx.orm.public.OrderPosition.where({
              productId: product.id,
            })
              .include('order')
              .all();

            for (const position of positions) {
              if (ACTIVE_STATUSES.includes(position.order.status)) {
                throw new ConflictException('Сначала завершите активные заказы');
              }
              if (position.order.status === 'CART') {
                cartPositionIds.push(position.id);
              } else {
                keepHistory = true;
              }
            }
          }

          for (const id of cartPositionIds) {
            await tx.orm.public.OrderPosition.where({ id }).delete();
          }
          await tx.orm.public.Review.where({
            companyId: company.id,
          }).deleteAll();

          if (keepHistory) {
            for (const product of products) {
              await tx.orm.public.Product.where({ id: product.id }).update({
                isAvailable: false,
              });
            }
            await tx.orm.public.Company.where({ id: company.id }).update({
              name: 'Удалённая компания',
              description: null,
              imageUrl: null,
            });
          } else {
            await tx.orm.public.Product.where({
              companyId: company.id,
            }).deleteAll();
            await tx.orm.public.Company.where({ id: company.id }).delete();
          }
        }
      }

      if (keepHistory) {
        // историю заказов не трогаем: стираем личные данные и запрещаем вход
        await tx.orm.public.User.where({ id: user.id }).update({
          email: `deleted-${user.id}@deleted.local`,
          password: '',
        });
      } else {
        await tx.orm.public.User.where({ id: user.id }).delete();
      }

      return { deleted: true };
    });
  }
}
