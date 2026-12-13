#!/usr/bin/env python3
"""Запускать из корня проекта: python3 fix_security.py"""
import re
from pathlib import Path

if not Path('src/modules/order/order.service.ts').exists():
    raise SystemExit('Запусти скрипт из корня web-backend')

out = {}  # пишем всё только в конце, если все замены прошли


def read(path):
    return out.get(path) or Path(path).read_text(encoding='utf-8')


def sub(path, pattern, repl, flags=0):
    text, n = re.subn(pattern, repl, read(path), flags=flags)
    if not n:
        raise SystemExit(f'{path}: не найдено {pattern!r}. Ничего не изменено.')
    out[path] = text


# ---------- новые файлы ----------
out['src/common/password.ts'] = r'''import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  length: number,
) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scryptAsync(password, salt, 64);
  return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = await scryptAsync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function withoutPassword<T extends { password: string }>(user: T) {
  const { password: _password, ...safe } = user;
  return safe;
}
'''

out['src/common/jwt.guard.ts'] = r'''import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Нужен токен');
    }
    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string }>(token);
      request.userId = payload.sub;
    } catch {
      throw new UnauthorizedException('Неверный или просроченный токен');
    }
    return true;
  }
}

export const UserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string =>
    context.switchToHttp().getRequest().userId,
);
'''

# ---------- контроллеры ----------
for name in ['category', 'company', 'order', 'product', 'review', 'user']:
    p = f'src/modules/{name}/{name}.controller.ts'
    sub(p, r"@Headers\('x-user-id'\)\s+userId(\?: string|: string \| undefined)",
        '@UserId() userId: string')
    sub(p, r"@ApiSecurity\('x-user-id'\)", '@ApiBearerAuth()\n  @UseGuards(JwtGuard)')
    sub(p, r'\bApiSecurity\b', 'ApiBearerAuth')
    sub(p, r'\bHeaders\b', 'UseGuards')
    # декораторы на уровне класса пишутся без отступа
    out[p] = re.sub(r'^@ApiBearerAuth\(\)\n  @', '@ApiBearerAuth()\n@', out[p], flags=re.M)
    out[p] = "import { JwtGuard, UserId } from '../../common/jwt.guard.js';\n" + out[p]

# ---------- auth ----------
p = 'src/modules/auth/auth.module.ts'
sub(p, r"(import \{ Module \} from '@nestjs/common';)",
    r"\1\nimport { JwtModule } from '@nestjs/jwt';")
sub(p, r'imports: \[', '''imports: [
    JwtModule.registerAsync({
      global: true,
      useFactory: () => {
        const secret = process.env['JWT_SECRET'];
        if (!secret) throw new Error('JWT_SECRET не задан в .env');
        return { secret, signOptions: { expiresIn: '1d' } };
      },
    }),''')

p = 'src/modules/auth/auth.service.ts'
sub(p, r"(import \{ ClientProxy \} from '@nestjs/microservices';)",
    "\\1\nimport { JwtService } from '@nestjs/jwt';\nimport {\n  hashPassword,\n  verifyPassword,\n  withoutPassword,\n} from '../../common/password.js';")
sub(p, r'(private readonly emailClient: ClientProxy,)',
    r'\1\n    private readonly jwtService: JwtService,')
sub(p, r'(const result = await db\.transaction)',
    r'const passwordHash = await hashPassword(dto.password);\n\n    \1')
sub(p, r'password: dto\.password,', 'password: passwordHash,')
sub(p, r'return result;', 'return { ...result, user: withoutPassword(result.user) };')
sub(p, r'user\.password !== dto\.password',
    '!(await verifyPassword(dto.password, user.password))')
sub(p, r'userId: user\.id,\s+email: user\.email,',
    'accessToken: await this.jwtService.signAsync({ sub: user.id }),\n      userId: user.id,\n      email: user.email,')

# ---------- user ----------
p = 'src/modules/user/user.service.ts'
sub(p, r"import \{ Injectable \} from '@nestjs/common';",
    "import { ConflictException, Injectable } from '@nestjs/common';\nimport { hashPassword, withoutPassword } from '../../common/password.js';")
sub(p, r'return \{ \.\.\.user, profile \};', 'return { ...withoutPassword(user), profile };')
sub(p, r'(async updateProfile\(.*?const user = await requireUser\(userId\);)',
    r'''\1

    if (dto.email !== undefined && dto.email !== user.email) {
      const taken = await db.orm.public.User.where({ email: dto.email }).first();
      if (taken) throw new ConflictException('Этот email уже занят');
    }
    const passwordHash =
      dto.password !== undefined ? await hashPassword(dto.password) : undefined;''', re.S)
sub(p, r'\.\.\.\(dto\.password !== undefined \? \{ password: dto\.password \} : \{\}\),',
    '...(passwordHash !== undefined ? { password: passwordHash } : {}),')
sub(p, r'return updatedUser;', 'return updatedUser && withoutPassword(updatedUser);')

# ---------- заказы ----------
p = 'src/modules/order/order.service.ts'
sub(p, r'@Injectable\(\)\nexport class OrderService \{',
    '''const NEXT_STATUSES: Record<string, string[]> = {
  NEW: ['COOKING', 'CANCELED'],
  COOKING: ['DELIVERING', 'CANCELED'],
  DELIVERING: ['DELIVERED'],
};

@Injectable()
export class OrderService {
  private async getCompanyProductIds(userId: string) {
    const company = await db.orm.public.Company.where({ userId }).first();
    if (!company) return new Set<string>();
    const products = await db.orm.public.Product.where({
      companyId: company.id,
    }).all();
    return new Set<string>(products.map((product) => product.id));
  }

  private isCompanyOrder(
    order: { status: string; positions: readonly { productId: string }[] },
    productIds: Set<string>,
  ) {
    return (
      order.status !== 'CART' &&
      order.positions.length > 0 &&
      order.positions.every((position) => productIds.has(position.productId))
    );
  }
''')

# в одном заказе товары только одной компании
sub(p, r'(const cart = await this\.getOrCreateCart\(client\.id\);)(\s+const existingPosition)',
    r'''if (product.isAvailable === false) {
      throw new BadRequestException('Товар недоступен');
    }

    \1
    const firstPosition = cart.positions[0];
    if (firstPosition) {
      const firstProduct = await db.orm.public.Product.where({
        id: firstPosition.productId,
      }).first();
      if (firstProduct?.companyId !== product.companyId) {
        throw new BadRequestException(
          'В корзине могут быть товары только одной компании',
        );
      }
    }\2''')

# всё от findAll до конца класса заменяем целиком
sub(p, r'  async findAll\(userId\?: string\).*\Z', r'''  async findAll(userId?: string) {
    const user = await requireUser(userId);

    if (user.role === 'CLIENT') {
      const client = await db.orm.public.Client.where({
        userId: user.id,
      }).first();
      if (!client) return [];
      return db.orm.public.Order.where({ clientId: client.id })
        .include('positions')
        .all();
    }

    const productIds = await this.getCompanyProductIds(user.id);
    const orders = await db.orm.public.Order.include('positions').all();
    return orders.filter((order) => this.isCompanyOrder(order, productIds));
  }

  async findOne(userId: string | undefined, id: string) {
    const user = await requireUser(userId);
    const order = await db.orm.public.Order.where({ id })
      .include('positions')
      .first();
    if (!order) {
      throw new NotFoundException('Заказ не найден');
    }

    if (user.role === 'CLIENT') {
      const client = await db.orm.public.Client.where({
        userId: user.id,
      }).first();
      if (!client || order.clientId !== client.id) {
        throw new ForbiddenException('Нет доступа к заказу');
      }
    } else {
      const productIds = await this.getCompanyProductIds(user.id);
      if (!this.isCompanyOrder(order, productIds)) {
        throw new ForbiddenException('Нет доступа к заказу');
      }
    }

    return order;
  }

  async updateStatus(
    userId: string | undefined,
    id: string,
    dto: UpdateOrderStatusDto,
  ) {
    // findOne уже проверяет, что заказ существует и принадлежит пользователю
    const order = await this.findOne(userId, id);
    const user = await requireUser(userId);

    if (user.role === 'CLIENT') {
      if (dto.status !== 'CANCELED' || order.status !== 'NEW') {
        throw new ForbiddenException('Клиент может отменить только новый заказ');
      }
    } else if (!NEXT_STATUSES[order.status]?.includes(dto.status)) {
      throw new BadRequestException(
        `Нельзя сменить статус ${order.status} на ${dto.status}`,
      );
    }

    return db.orm.public.Order.where({ id }).update({ status: dto.status });
  }
}
''', re.S)

# ---------- тесты статусов ----------
p = 'src/modules/order/order.service.spec.ts'
sub(p, r"  describe\('updateStatus'.*\Z", r'''  describe('updateStatus', () => {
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
''', re.S)

# ---------- swagger, логи, seed ----------
sub('src/main.ts', r"\.addApiKey\(.*?'x-user-id'\)\n", '.addBearerAuth()\n', re.S)
sub('src/common/logging/all-exceptions.filter.ts',
    r"userId:\s+typeof request\.headers\['x-user-id'\].*?: null,",
    'userId: (request as Request & { userId?: string }).userId ?? null,', re.S)
p = 'src/prisma/seed.ts'
sub(p, r"password: ('hash_\w+')", r'password: await hashPassword(\1)')
sub(p, r"(import \{ db \} from '\./db';)", r"\1\nimport { hashPassword } from '../common/password';")

for path, text in out.items():
    Path(path).write_text(text, encoding='utf-8')
    print('изменён', path)