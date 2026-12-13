import {
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { db } from '../prisma/db.js';

export async function requireUser(userId?: string) {
  if (!userId) {
    throw new UnauthorizedException('Заголовок x-user-id обязателен');
  }

  const user = await db.orm.public.User.where({ id: userId }).first();
  if (!user || !user.password) {
    throw new UnauthorizedException('Пользователь не найден');
  }

  return user;
}

export async function requireClient(userId?: string) {
  const user = await requireUser(userId);
  if (user.role !== 'CLIENT') {
    throw new ForbiddenException('Доступ разрешен только для CLIENT');
  }

  const client = await db.orm.public.Client.where({ userId: user.id }).first();
  if (!client) {
    throw new NotFoundException('Профиль клиента не найден');
  }

  return { user, client };
}

export async function requireCompany(userId?: string) {
  const user = await requireUser(userId);
  if (user.role !== 'COMPANY') {
    throw new ForbiddenException('Доступ разрешен только для COMPANY');
  }

  const company = await db.orm.public.Company.where({
    userId: user.id,
  }).first();
  if (!company) {
    throw new NotFoundException('Профиль компании не найден');
  }

  return { user, company };
}
