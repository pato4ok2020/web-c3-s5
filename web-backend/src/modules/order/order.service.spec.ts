import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requireClient, requireUser } from '../../common/auth-context.js';
import { db } from '../../prisma/db.js';
import { OrderService } from './order.service.js';

vi.mock('../../common/auth-context.js', () => ({
  requireClient: vi.fn(),
  requireUser: vi.fn(),
}));

vi.mock('../../prisma/db.js', () => ({
  db: {
    orm: {
      public: {
        Order: {
          where: vi.fn(),
          create: vi.fn(),
          include: vi.fn(),
        },
        OrderPosition: {
          where: vi.fn(),
          create: vi.fn(),
        },
        Product: {
          where: vi.fn(),
        },
        Client: {
          where: vi.fn(),
        },
        Company: {
          where: vi.fn(),
        },
      },
    },
  },
}));

describe('OrderService', () => {
  let orderService: OrderService;

  const mockClient = { id: 'client-1', userId: 'user-1', name: 'Иван Петров' };
  const mockClientUser = {
    id: 'user-1',
    email: 'ivan@mail.ru',
    role: 'CLIENT' as const,
  };
  const mockCompanyUser = {
    id: 'user-2',
    email: 'pizza@rome.ru',
    role: 'COMPANY' as const,
  };

  beforeEach(() => {
    orderService = new OrderService();
    vi.clearAllMocks();
  });

  describe('getCart', () => {
    it('возвращает существующую корзину клиента', async () => {
      const existingCart = {
        id: 'order-1',
        clientId: mockClient.id,
        status: 'CART',
        address: null,
        positions: [{ id: 'pos-1', productId: 'prod-1', amount: 2, cost: 500 }],
      };

      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        include: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(existingCart),
        }),
      } as never);

      const result = await orderService.getCart('user-1');

      expect(result).toEqual(existingCart);
    });

    it('создает новую корзину, если текущей нет', async () => {
      const createdCart = {
        id: 'order-new',
        clientId: mockClient.id,
        status: 'CART',
        address: null,
      };

      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        include: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(null),
        }),
      } as never);
      vi.mocked(db.orm.public.Order.create).mockResolvedValue(
        createdCart as never,
      );

      const result = await orderService.getCart('user-1');

      expect(result).toEqual({ ...createdCart, positions: [] });
      expect(db.orm.public.Order.create).toHaveBeenCalledWith({
        clientId: mockClient.id,
        status: 'CART',
        address: null,
      });
    });

    it('выбрасывает UnauthorizedException, если пользователь не авторизован', async () => {
      vi.mocked(requireClient).mockRejectedValue(
        new UnauthorizedException('Заголовок x-user-id обязателен'),
      );

      await expect(orderService.getCart(undefined)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('addCartPosition', () => {
    it('добавляет новый товар в корзину', async () => {
      const product = { id: 'prod-1', cost: 590 };
      const cart = {
        id: 'order-1',
        clientId: mockClient.id,
        status: 'CART',
        positions: [],
      };
      const createdPosition = {
        id: 'pos-1',
        orderId: cart.id,
        productId: product.id,
        amount: 2,
        cost: product.cost,
      };

      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(product),
      } as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        include: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(cart),
        }),
      } as never);
      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(null),
      } as never);
      vi.mocked(db.orm.public.OrderPosition.create).mockResolvedValue(
        createdPosition as never,
      );

      const result = await orderService.addCartPosition('user-1', {
        productId: product.id,
        amount: 2,
      });

      expect(result).toEqual(createdPosition);
      expect(db.orm.public.OrderPosition.create).toHaveBeenCalledWith({
        orderId: cart.id,
        productId: product.id,
        amount: 2,
        cost: product.cost,
      });
    });

    it('увеличивает количество, если товар уже есть в корзине', async () => {
      const product = { id: 'prod-1', cost: 590 };
      const cart = {
        id: 'order-1',
        clientId: mockClient.id,
        status: 'CART',
        positions: [],
      };
      const existingPosition = {
        id: 'pos-1',
        orderId: cart.id,
        productId: product.id,
        amount: 1,
      };
      const updatedPosition = { ...existingPosition, amount: 3 };
      const updateMock = vi.fn().mockResolvedValue(updatedPosition);

      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(product),
      } as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        include: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(cart),
        }),
      } as never);
      vi.mocked(db.orm.public.OrderPosition.where)
        .mockReturnValueOnce({
          first: vi.fn().mockResolvedValue(existingPosition),
        } as never)
        .mockReturnValueOnce({
          update: updateMock,
        } as never);

      const result = await orderService.addCartPosition('user-1', {
        productId: product.id,
        amount: 2,
      });

      expect(result).toEqual(updatedPosition);
      expect(updateMock).toHaveBeenCalledWith({ amount: 3 });
    });

    it('выбрасывает NotFoundException, если товар не найден', async () => {
      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(null),
      } as never);

      await expect(
        orderService.addCartPosition('user-1', {
          productId: 'missing-id',
          amount: 1,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('checkout', () => {
    it('оформляет заказ и переводит статус из CART в NEW', async () => {
      const cart = {
        id: 'order-1',
        clientId: mockClient.id,
        status: 'CART',
        positions: [{ id: 'pos-1', productId: 'prod-1', amount: 1, cost: 590 }],
      };
      const updatedOrder = {
        ...cart,
        status: 'NEW',
        address: 'г. Москва, ул. Ленина, 10',
      };
      const updateMock = vi.fn().mockResolvedValue(updatedOrder);

      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.Order.where)
        .mockReturnValueOnce({
          include: vi.fn().mockReturnValue({
            first: vi.fn().mockResolvedValue(cart),
          }),
        } as never)
        .mockReturnValueOnce({
          first: vi.fn().mockResolvedValue(null),
        } as never)
        .mockReturnValueOnce({
          update: updateMock,
        } as never);

      const result = await orderService.checkout('user-1', {
        address: 'г. Москва, ул. Ленина, 10',
      });

      expect(result).toEqual(updatedOrder);
      expect(updateMock).toHaveBeenCalledWith({
        address: 'г. Москва, ул. Ленина, 10',
        status: 'NEW',
        number: expect.any(String),
      });
    });

    it('выбрасывает BadRequestException при оформлении пустой корзины', async () => {
      const emptyCart = {
        id: 'order-1',
        clientId: mockClient.id,
        status: 'CART',
        positions: [],
      };

      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        include: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(emptyCart),
        }),
      } as never);

      await expect(
        orderService.checkout('user-1', {
          address: 'г. Москва, ул. Ленина, 10',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateStatus', () => {
    const order = {
      id: 'order-1',
      clientId: mockClient.id,
      status: 'NEW',
      positions: [{ productId: 'prod-1' }],
    };
    const found = (value: unknown) =>
      ({
        include: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(value),
        }),
      }) as never;
    const asCompany = (productId: string) => {
      vi.mocked(requireUser).mockResolvedValue(mockCompanyUser as never);
      vi.mocked(db.orm.public.Company.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({ id: 'company-1' }),
      } as never);
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        all: vi.fn().mockResolvedValue([{ id: productId }]),
      } as never);
    };

    it('разрешает компании переводить свой заказ в COOKING', async () => {
      const update = vi.fn().mockResolvedValue({ ...order, status: 'COOKING' });
      asCompany('prod-1');
      vi.mocked(db.orm.public.Order.where)
        .mockReturnValueOnce(found(order))
        .mockReturnValueOnce({ update } as never);

      await orderService.updateStatus('user-2', 'order-1', {
        status: 'COOKING',
      });

      expect(update).toHaveBeenCalledWith({ status: 'COOKING' });
    });

    it('запрещает компании менять чужой заказ', async () => {
      asCompany('other-product');
      vi.mocked(db.orm.public.Order.where).mockReturnValue(found(order));

      await expect(
        orderService.updateStatus('user-2', 'order-1', { status: 'COOKING' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('запрещает клиенту ставить статус COOKING', async () => {
      vi.mocked(requireUser).mockResolvedValue(mockClientUser as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue(found(order));
      vi.mocked(db.orm.public.Client.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(mockClient),
      } as never);

      await expect(
        orderService.updateStatus('user-1', 'order-1', { status: 'COOKING' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('выбрасывает NotFoundException, если заказ не найден', async () => {
      vi.mocked(requireUser).mockResolvedValue(mockCompanyUser as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue(found(null));

      await expect(
        orderService.updateStatus('user-2', 'missing-id', {
          status: 'COOKING',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
