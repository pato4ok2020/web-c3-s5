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
    transaction: vi.fn(),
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
    vi.resetAllMocks();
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
        new UnauthorizedException('Необходимо войти в систему'),
      );

      await expect(orderService.getCart(undefined)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('addCartPosition', () => {
    it('добавляет новый товар в корзину', async () => {
      const product = {
        id: 'prod-1',
        cost: 590,
        amount: 10,
        isAvailable: true,
      };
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
      const product = {
        id: 'prod-1',
        cost: 590,
        amount: 10,
        isAvailable: true,
      };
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

    it('выбрасывает BadRequestException, если товар недоступен', async () => {
      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'prod-1',
          cost: 590,
          amount: 10,
          isAvailable: false,
        }),
      } as never);

      await expect(
        orderService.addCartPosition('user-1', {
          productId: 'prod-1',
          amount: 1,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('выбрасывает BadRequestException, если товара недостаточно на складе', async () => {
      const product = {
        id: 'prod-1',
        cost: 590,
        amount: 3,
        isAvailable: true,
      };
      const cart = {
        id: 'order-1',
        clientId: mockClient.id,
        status: 'CART',
        positions: [],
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
        first: vi.fn().mockResolvedValue({ id: 'pos-1', amount: 2 }),
      } as never);

      await expect(
        orderService.addCartPosition('user-1', {
          productId: 'prod-1',
          amount: 2,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateCartPosition', () => {
    it('обновляет количество товара в корзине', async () => {
      const position = {
        id: 'pos-1',
        orderId: 'order-1',
        productId: 'prod-1',
        amount: 1,
      };
      const updated = { ...position, amount: 4 };
      const updateMock = vi.fn().mockResolvedValue(updated);

      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.OrderPosition.where)
        .mockReturnValueOnce({
          first: vi.fn().mockResolvedValue(position),
        } as never)
        .mockReturnValueOnce({
          update: updateMock,
        } as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'order-1',
          clientId: mockClient.id,
          status: 'CART',
        }),
      } as never);
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'prod-1',
          amount: 10,
          isAvailable: true,
        }),
      } as never);

      const result = await orderService.updateCartPosition('user-1', 'pos-1', {
        amount: 4,
      });

      expect(result).toEqual(updated);
      expect(updateMock).toHaveBeenCalledWith({ amount: 4 });
    });

    it('выбрасывает NotFoundException, если позиция не найдена', async () => {
      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(null),
      } as never);

      await expect(
        orderService.updateCartPosition('user-1', 'missing-id', { amount: 2 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('запрещает менять позицию в чужом или уже оформленном заказе', async () => {
      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'pos-1',
          orderId: 'order-1',
          productId: 'prod-1',
          amount: 1,
        }),
      } as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'order-1',
          clientId: mockClient.id,
          status: 'NEW',
        }),
      } as never);

      await expect(
        orderService.updateCartPosition('user-1', 'pos-1', { amount: 2 }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('выбрасывает BadRequestException, если товар стал недоступен', async () => {
      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'pos-1',
          orderId: 'order-1',
          productId: 'prod-1',
          amount: 1,
        }),
      } as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'order-1',
          clientId: mockClient.id,
          status: 'CART',
        }),
      } as never);
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'prod-1',
          amount: 10,
          isAvailable: false,
        }),
      } as never);

      await expect(
        orderService.updateCartPosition('user-1', 'pos-1', { amount: 2 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('выбрасывает BadRequestException, если запрошено больше остатка на складе', async () => {
      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'pos-1',
          orderId: 'order-1',
          productId: 'prod-1',
          amount: 1,
        }),
      } as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'order-1',
          clientId: mockClient.id,
          status: 'CART',
        }),
      } as never);
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'prod-1',
          amount: 3,
          isAvailable: true,
        }),
      } as never);

      await expect(
        orderService.updateCartPosition('user-1', 'pos-1', { amount: 5 }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removeCartPosition', () => {
    it('удаляет позицию из корзины', async () => {
      const position = {
        id: 'pos-1',
        orderId: 'order-1',
        productId: 'prod-1',
        amount: 1,
      };
      const deleteMock = vi.fn().mockResolvedValue(position);

      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.OrderPosition.where)
        .mockReturnValueOnce({
          first: vi.fn().mockResolvedValue(position),
        } as never)
        .mockReturnValueOnce({
          delete: deleteMock,
        } as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'order-1',
          clientId: mockClient.id,
          status: 'CART',
        }),
      } as never);

      const result = await orderService.removeCartPosition('user-1', 'pos-1');

      expect(result).toEqual(position);
      expect(deleteMock).toHaveBeenCalledTimes(1);
    });

    it('выбрасывает NotFoundException, если позиция не найдена', async () => {
      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(null),
      } as never);

      await expect(
        orderService.removeCartPosition('user-1', 'missing-id'),
      ).rejects.toThrow(NotFoundException);
    });

    it('запрещает удалять позицию из чужой корзины', async () => {
      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'pos-1',
          orderId: 'order-1',
          productId: 'prod-1',
          amount: 1,
        }),
      } as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({
          id: 'order-1',
          clientId: 'other-client',
          status: 'CART',
        }),
      } as never);

      await expect(
        orderService.removeCartPosition('user-1', 'pos-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('checkout', () => {
    const cart = {
      id: 'cart-1',
      positions: [
        { id: 'pos-1', productId: 'prod-1', amount: 1 },
        { id: 'pos-2', productId: 'prod-2', amount: 1 },
      ],
    };
    const dto = { companyId: 'company-1', address: 'ул. Ленина, 10' };
    const setup = (
      companyProducts: {
        id: string;
        name?: string;
        amount?: number;
        isAvailable?: boolean;
      }[],
    ) => {
      vi.mocked(requireClient).mockResolvedValue({
        user: mockClientUser as never,
        client: mockClient as never,
      });
      vi.mocked(db.orm.public.Order.where).mockReturnValueOnce({
        include: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(cart),
        }),
      } as never);
      vi.mocked(db.orm.public.Product.where).mockReturnValueOnce({
        all: vi.fn().mockResolvedValue(companyProducts),
      } as never);
    };

    it('переносит в новый заказ только товары выбранной компании', async () => {
      const update = vi.fn();
      const productUpdate = vi.fn();
      setup([
        {
          id: 'prod-1',
          name: 'Пицца Маргарита',
          amount: 10,
          isAvailable: true,
        },
      ]);
      vi.mocked(db.orm.public.Order.where).mockReturnValueOnce({
        first: vi.fn().mockResolvedValue(null),
      } as never);
      vi.mocked(db.transaction).mockImplementation(((
        run: (tx: unknown) => unknown,
      ) => run(db)) as never);
      vi.mocked(db.orm.public.Order.create).mockResolvedValue({
        id: 'order-new',
      } as never);
      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({
        update,
      } as never);
      vi.mocked(db.orm.public.Product.where).mockReturnValueOnce({
        update: productUpdate,
      } as never);

      await orderService.checkout('user-1', dto);

      expect(update).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith({ orderId: 'order-new' });
      expect(productUpdate).toHaveBeenCalledWith({ amount: 9 });
    });

    it('выбрасывает BadRequestException, если товаров компании нет', async () => {
      setup([]);

      await expect(orderService.checkout('user-1', dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('выбрасывает BadRequestException, если товар в корзине стал недоступен', async () => {
      setup([
        {
          id: 'prod-1',
          name: 'Пицца Маргарита',
          amount: 10,
          isAvailable: false,
        },
      ]);

      await expect(orderService.checkout('user-1', dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('выбрасывает BadRequestException, если товара недостаточно на складе', async () => {
      setup([
        { id: 'prod-1', name: 'Пицца Маргарита', amount: 0, isAvailable: true },
      ]);

      await expect(orderService.checkout('user-1', dto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('возвращает клиенту только оформленные заказы без корзины', async () => {
      const cartOrder = { id: 'order-cart', status: 'CART', positions: [] };
      const newOrder = { id: 'order-new', status: 'NEW', positions: [] };

      vi.mocked(requireUser).mockResolvedValue(mockClientUser as never);
      vi.mocked(db.orm.public.Client.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(mockClient),
      } as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue({
        include: vi.fn().mockReturnValue({
          all: vi.fn().mockResolvedValue([cartOrder, newOrder]),
        }),
      } as never);

      const result = await orderService.findAll('user-1');

      expect(result).toEqual([newOrder]);
    });

    it('возвращает компании только оформленные заказы с её товарами', async () => {
      const cartCompanyOrder = {
        id: 'order-1',
        status: 'CART',
        positions: [{ productId: 'prod-1' }],
      };
      const foreignOrder = {
        id: 'order-2',
        status: 'NEW',
        positions: [{ productId: 'other-prod' }],
      };
      const validCompanyOrder = {
        id: 'order-3',
        status: 'COOKING',
        positions: [{ productId: 'prod-1' }],
      };

      vi.mocked(requireUser).mockResolvedValue(mockCompanyUser as never);
      vi.mocked(db.orm.public.Company.where).mockReturnValue({
        first: vi.fn().mockResolvedValue({ id: 'company-1' }),
      } as never);
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        all: vi.fn().mockResolvedValue([{ id: 'prod-1' }]),
      } as never);
      vi.mocked(db.orm.public.Order.include).mockReturnValue({
        all: vi
          .fn()
          .mockResolvedValue([
            cartCompanyOrder,
            foreignOrder,
            validCompanyOrder,
          ]),
      } as never);

      const result = await orderService.findAll('user-2');

      expect(result).toEqual([validCompanyOrder]);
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

    it('разрешает клиенту отменить свой новый заказ', async () => {
      const update = vi
        .fn()
        .mockResolvedValue({ ...order, status: 'CANCELED' });
      vi.mocked(requireUser).mockResolvedValue(mockClientUser as never);
      vi.mocked(db.orm.public.Order.where)
        .mockReturnValueOnce(found(order))
        .mockReturnValueOnce({ update } as never);
      vi.mocked(db.orm.public.Client.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(mockClient),
      } as never);

      await orderService.updateStatus('user-1', 'order-1', {
        status: 'CANCELED',
      });

      expect(update).toHaveBeenCalledWith({ status: 'CANCELED' });
    });

    it('запрещает компании менять чужой заказ', async () => {
      asCompany('other-product');
      vi.mocked(db.orm.public.Order.where).mockReturnValue(found(order));

      await expect(
        orderService.updateStatus('user-2', 'order-1', { status: 'COOKING' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('запрещает компании недопустимый переход статуса', async () => {
      asCompany('prod-1');
      vi.mocked(db.orm.public.Order.where).mockReturnValue(found(order));

      await expect(
        orderService.updateStatus('user-2', 'order-1', { status: 'DELIVERED' }),
      ).rejects.toThrow(BadRequestException);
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

    it('запрещает клиенту отменять заказ, который уже готовится', async () => {
      vi.mocked(requireUser).mockResolvedValue(mockClientUser as never);
      vi.mocked(db.orm.public.Order.where).mockReturnValue(
        found({ ...order, status: 'COOKING' }),
      );
      vi.mocked(db.orm.public.Client.where).mockReturnValue({
        first: vi.fn().mockResolvedValue(mockClient),
      } as never);

      await expect(
        orderService.updateStatus('user-1', 'order-1', { status: 'CANCELED' }),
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
