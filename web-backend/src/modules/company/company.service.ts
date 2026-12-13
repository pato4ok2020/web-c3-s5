import { Injectable, NotFoundException } from '@nestjs/common';

import { db } from '../../prisma/db.js';
import { UpdateCompanyDto } from './company.dto.js';
import { requireCompany } from '../../common/auth-context.js';

@Injectable()
export class CompanyService {
  findAll() {
    return db.orm.public.Company.all();
  }

  async findOne(id: string) {
    const company = await db.orm.public.Company.where({ id }).first();
    if (!company) {
      throw new NotFoundException('Компания не найдена');
    }
    return company;
  }

  async updateProfile(userId: string | undefined, dto: UpdateCompanyDto) {
    const { company } = await requireCompany(userId);
    return db.orm.public.Company.where({ id: company.id }).update({
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description }
        : {}),
      ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
    });
  }
}
