import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requireCompany } from '../../common/auth-context.js';
import { db } from '../../prisma/db.js';
import { ProductService } from './product.service.js';

vi.mock('../../common/auth-context.js', () => ({
  requireCompany: vi.fn(),
}));

vi.mock('../../prisma/db.js', () => ({
  db: {
    orm: {
      public: {
        Product: {
          where: vi.fn(),
          create: vi.fn(),
        },
      },
    },
  },
}));

describe('ProductService', () => {
  let productService: ProductService;

  const mockCompany = { id: 'company-1', userId: 'user-2', name: 'Пицца Рим' };
  const mockCompanyUser = {
    id: 'user-2',
    email: 'pizza@rome.ru',
    role: 'COMPANY' as const,
  };

  beforeEach(() => {
    productService = new ProductService();
    vi.clearAllMocks();
  });

  describe('findAll', () => {
    it('возвращает список товаров с фильтрами', async () => {
      const products = [
        { id: 'prod-1', name: 'Пицца Маргарита', isAvailable: true },
      ];
      const allMock = vi.fn().mockResolvedValue(products);
      const includeMock = vi.fn().mockReturnValue({
        all: allMock,
      });
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        include: includeMock,
      } as never);

      const result = await productService.findAll('company-1', 'cat-1', 'true');

      expect(result).toEqual(products);
      expect(db.orm.public.Product.where).toHaveBeenCalledWith({
        companyId: 'company-1',
        categoryId: 'cat-1',
        isAvailable: true,
      });
      expect(includeMock).toHaveBeenCalledWith('company');
    });
  });

  describe('findOne', () => {
    it('возвращает товар по id', async () => {
      const product = { id: 'prod-1', name: 'Пицца Маргарита' };
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(product),
      } as never);

      const result = await productService.findOne('prod-1');

      expect(result).toEqual(product);
    });

    it('выбрасывает NotFoundException, если товар не найден', async () => {
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(null),
      } as never);

      await expect(productService.findOne('missing-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('запрещает редактировать чужой товар', async () => {
      const foreignProduct = { id: 'prod-1', companyId: 'other-company' };

      vi.mocked(requireCompany).mockResolvedValue({
        user: mockCompanyUser as never,
        company: mockCompany as never,
      });
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(foreignProduct),
      } as never);

      await expect(
        productService.update('user-2', 'prod-1', { name: 'Новое название' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
