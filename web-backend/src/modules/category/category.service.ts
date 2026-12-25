import {
  ConflictException,
  Injectable,
} from '@nestjs/common';

import { db } from '../../prisma/db.js';
import { CreateCategoryDto } from './category.dto.js';
import { requireCompany } from '../../common/auth-context.js';

@Injectable()
export class CategoryService {
  findAll() {
    return db.orm.public.Category.all();
  }

  async create(userId: string | undefined, dto: CreateCategoryDto) {
    await requireCompany(userId);

    const existing = await db.orm.public.Category.where({
      name: dto.name,
    }).first();
    if (existing) {
      throw new ConflictException('Такая категория уже существует');
    }

    return db.orm.public.Category.create({ name: dto.name });
  }
}
