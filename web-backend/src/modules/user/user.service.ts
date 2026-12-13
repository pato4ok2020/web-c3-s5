import { Injectable } from '@nestjs/common';

import { db } from '../../prisma/db.js';
import { UpdateUserDto } from './user.dto.js';
import { requireUser } from '../../common/auth-context.js';

@Injectable()
export class UserService {
  async getProfile(userId?: string) {
    const user = await requireUser(userId);
    const profile =
      user.role === 'CLIENT'
        ? await db.orm.public.Client.where({ userId: user.id }).first()
        : await db.orm.public.Company.where({ userId: user.id }).first();

    return { ...user, profile };
  }

  async updateProfile(userId: string | undefined, dto: UpdateUserDto) {
    const user = await requireUser(userId);

    return db.transaction(async (tx) => {
      const updatedUser = await tx.orm.public.User.where({
        id: user.id,
      }).update({
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(dto.password !== undefined ? { password: dto.password } : {}),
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

      return updatedUser;
    });
  }

  async deleteProfile(userId?: string) {
    const user = await requireUser(userId);

    return db.transaction(async (tx) => {
      if (user.role === 'CLIENT') {
        await tx.orm.public.Client.where({ userId: user.id }).deleteAll();
      } else {
        await tx.orm.public.Company.where({ userId: user.id }).deleteAll();
      }

      return tx.orm.public.User.where({ id: user.id }).delete();
    });
  }
}
