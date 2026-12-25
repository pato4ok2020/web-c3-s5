import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../prisma/db.js';
import { CompanyService } from './company.service.js';

vi.mock('../../common/auth-context.js', () => ({
  requireCompany: vi.fn(),
}));

vi.mock('../../prisma/db.js', () => ({
  db: {
    orm: {
      public: {
        Company: {
          include: vi.fn(),
          where: vi.fn(),
        },
      },
    },
  },
}));

describe('CompanyService', () => {
  let companyService: CompanyService;

  beforeEach(() => {
    companyService = new CompanyService();
    vi.clearAllMocks();
  });

  it('возвращает список всех активных компаний', async () => {
    const companies = [
      { id: 'company-1', name: 'Пицца Рим', user: { password: 'hash' } },
      { id: 'company-2', name: 'Суши Токио', user: { password: 'hash' } },
      { id: 'company-3', name: 'Удалённая компания', user: { password: '' } },
    ];
    vi.mocked(db.orm.public.Company.include).mockReturnValue({
      all: vi.fn().mockResolvedValue(companies),
    } as never);

    const result = await companyService.findAll();

    expect(result).toEqual([
      { id: 'company-1', name: 'Пицца Рим' },
      { id: 'company-2', name: 'Суши Токио' },
    ]);
  });

  it('возвращает конкретную компанию по id', async () => {
    const company = { id: 'company-1', name: 'Пицца Рим' };
    vi.mocked(db.orm.public.Company.where).mockReturnValue({
      first: vi.fn().mockResolvedValue(company),
    } as never);

    const result = await companyService.findOne('company-1');

    expect(result).toEqual(company);
  });

  it('выбрасывает NotFoundException, если компания не найдена', async () => {
    vi.mocked(db.orm.public.Company.where).mockReturnValue({
      first: vi.fn().mockResolvedValue(null),
    } as never);

    await expect(companyService.findOne('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });
});
