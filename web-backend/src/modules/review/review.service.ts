import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { db } from '../../prisma/db.js';
import { CreateReviewDto, UpdateReviewDto } from './review.dto.js';
import { requireClient } from '../../common/auth-context.js';

@Injectable()
export class ReviewService {
  findAll() {
    return db.orm.public.Review.include('client').all();
  }

  findByCompany(companyId: string) {
    return db.orm.public.Review.where({ companyId }).include('client').all();
  }

  async create(
    userId: string | undefined,
    companyId: string,
    dto: CreateReviewDto,
  ) {
    const { client } = await requireClient(userId);
    const company = await db.orm.public.Company.where({
      id: companyId,
    }).first();
    if (!company) {
      throw new NotFoundException('Компания не найдена');
    }

    return db.orm.public.Review.create({
      clientId: client.id,
      companyId,
      rate: dto.rate,
      text: dto.text ?? null,
    });
  }

  async update(userId: string | undefined, id: string, dto: UpdateReviewDto) {
    const { client } = await requireClient(userId);
    const review = await db.orm.public.Review.where({ id }).first();
    if (!review) {
      throw new NotFoundException('Отзыв не найден');
    }

    if (review.clientId !== client.id) {
      throw new ForbiddenException('Можно редактировать только свои отзывы');
    }

    return db.orm.public.Review.where({ id }).update({
      ...(dto.rate !== undefined ? { rate: dto.rate } : {}),
      ...(dto.text !== undefined ? { text: dto.text } : {}),
    });
  }

  async remove(userId: string | undefined, id: string) {
    const { client } = await requireClient(userId);
    const review = await db.orm.public.Review.where({ id }).first();
    if (!review) {
      throw new NotFoundException('Отзыв не найден');
    }

    if (review.clientId !== client.id) {
      throw new ForbiddenException('Можно удалять только свои отзывы');
    }

    return db.orm.public.Review.where({ id }).delete();
  }
}
