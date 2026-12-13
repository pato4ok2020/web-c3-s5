import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { db } from '../../prisma/db.js';
import { CreateProductDto, UpdateProductDto } from './product.dto.js';
import { requireCompany } from '../../common/auth-context.js';

@Injectable()
export class ProductService {
  findAll(companyId?: string, categoryId?: string, isAvailable?: string) {
    const filter: Record<string, string | boolean> = {};
    if (companyId) {
      filter.companyId = companyId;
    }
    if (categoryId) {
      filter.categoryId = categoryId;
    }
    if (isAvailable !== undefined) {
      filter.isAvailable = isAvailable === 'true';
    }

    return db.orm.public.Product.where(filter).include('company').all();
  }

  async findOne(id: string) {
    const product = await db.orm.public.Product.where({ id }).first();
    if (!product) {
      throw new NotFoundException('Товар не найден');
    }
    return product;
  }

  async create(userId: string | undefined, dto: CreateProductDto) {
    const { company } = await requireCompany(userId);
    await this.checkCategory(dto.categoryId);
    return db.orm.public.Product.create({
      companyId: company.id,
      categoryId: dto.categoryId,
      name: dto.name,
      cost: dto.cost,
      amount: dto.amount ?? 0,
      imageUrl: dto.imageUrl ?? null,
      isAvailable: dto.isAvailable ?? true,
    });
  }

  async update(userId: string | undefined, id: string, dto: UpdateProductDto) {
    const { company } = await requireCompany(userId);
    const product = await this.findOne(id);

    if (product.companyId !== company.id) {
      throw new ForbiddenException('Можно редактировать только свои товары');
    }

    if (dto.categoryId !== undefined) {
      await this.checkCategory(dto.categoryId);
    }

    return db.orm.public.Product.where({ id }).update({
      ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.cost !== undefined ? { cost: dto.cost } : {}),
      ...(dto.amount !== undefined ? { amount: dto.amount } : {}),
      ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
      ...(dto.isAvailable !== undefined
        ? { isAvailable: dto.isAvailable }
        : {}),
    });
  }

  async remove(userId: string | undefined, id: string) {
    const { company } = await requireCompany(userId);
    const product = await this.findOne(id);

    if (product.companyId !== company.id) {
      throw new ForbiddenException('Можно удалять только свои товары');
    }

    const positions = await db.orm.public.OrderPosition.where({
      productId: id,
    })
      .include('order')
      .all();

    let inHistory = false;
    for (const position of positions) {
      if (position.order.status === 'CART') {
        await db.orm.public.OrderPosition.where({ id: position.id }).delete();
      } else {
        inHistory = true;
      }
    }

    // товар из оформленных заказов не удаляем, а снимаем с продажи
    if (inHistory) {
      return db.orm.public.Product.where({ id }).update({ isAvailable: false });
    }
    return db.orm.public.Product.where({ id }).delete();
  }

  private async checkCategory(id: string) {
    const category = await db.orm.public.Category.where({ id }).first();
    if (!category) {
      throw new NotFoundException('Категория не найдена');
    }
  }
}
