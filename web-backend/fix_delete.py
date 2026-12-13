#!/usr/bin/env python3
"""Запускать ПОСЛЕ fix_security.py из корня проекта: python3 fix_delete.py"""
import re
from pathlib import Path

if not Path('src/common/password.ts').exists():
    raise SystemExit('Сначала запусти fix_security.py из корня проекта')

out = {}


def sub(path, pattern, repl, flags=0):
    text = out.get(path) or Path(path).read_text(encoding='utf-8')
    text, n = re.subn(pattern, repl, text, flags=flags)
    if not n:
        raise SystemExit(f'{path}: не найдено {pattern!r}. Ничего не изменено.')
    out[path] = text


# ---------- удаление аккаунта ----------
p = 'src/modules/user/user.service.ts'
sub(p, r'@Injectable\(\)',
    "const ACTIVE_STATUSES = ['NEW', 'COOKING', 'DELIVERING'];\n\n@Injectable()")
sub(p, r'  async deleteProfile\(.*\Z', r'''  async deleteProfile(userId?: string) {
    const user = await requireUser(userId);

    return db.transaction(async (tx) => {
      let keepHistory = false;

      if (user.role === 'CLIENT') {
        const client = await tx.orm.public.Client.where({
          userId: user.id,
        }).first();

        if (client) {
          const orders = await tx.orm.public.Order.where({
            clientId: client.id,
          }).all();
          if (orders.some((o) => ACTIVE_STATUSES.includes(o.status))) {
            throw new ConflictException('Сначала завершите активные заказы');
          }

          for (const cart of orders.filter((o) => o.status === 'CART')) {
            await tx.orm.public.OrderPosition.where({
              orderId: cart.id,
            }).deleteAll();
            await tx.orm.public.Order.where({ id: cart.id }).delete();
          }
          await tx.orm.public.Review.where({ clientId: client.id }).deleteAll();

          keepHistory = orders.some((o) => o.status !== 'CART');
          if (keepHistory) {
            await tx.orm.public.Client.where({ id: client.id }).update({
              name: 'Удалённый пользователь',
            });
          } else {
            await tx.orm.public.Client.where({ id: client.id }).delete();
          }
        }
      } else {
        const company = await tx.orm.public.Company.where({
          userId: user.id,
        }).first();

        if (company) {
          const products = await tx.orm.public.Product.where({
            companyId: company.id,
          }).all();

          const cartPositionIds: string[] = [];
          for (const product of products) {
            const positions = await tx.orm.public.OrderPosition.where({
              productId: product.id,
            })
              .include('order')
              .all();

            for (const position of positions) {
              if (ACTIVE_STATUSES.includes(position.order.status)) {
                throw new ConflictException('Сначала завершите активные заказы');
              }
              if (position.order.status === 'CART') {
                cartPositionIds.push(position.id);
              } else {
                keepHistory = true;
              }
            }
          }

          for (const id of cartPositionIds) {
            await tx.orm.public.OrderPosition.where({ id }).delete();
          }
          await tx.orm.public.Review.where({
            companyId: company.id,
          }).deleteAll();

          if (keepHistory) {
            for (const product of products) {
              await tx.orm.public.Product.where({ id: product.id }).update({
                isAvailable: false,
              });
            }
            await tx.orm.public.Company.where({ id: company.id }).update({
              name: 'Удалённая компания',
              description: null,
              imageUrl: null,
            });
          } else {
            await tx.orm.public.Product.where({
              companyId: company.id,
            }).deleteAll();
            await tx.orm.public.Company.where({ id: company.id }).delete();
          }
        }
      }

      if (keepHistory) {
        // историю заказов не трогаем: стираем личные данные и запрещаем вход
        await tx.orm.public.User.where({ id: user.id }).update({
          email: `deleted-${user.id}@deleted.local`,
          password: '',
        });
      } else {
        await tx.orm.public.User.where({ id: user.id }).delete();
      }

      return { deleted: true };
    });
  }
}
''', re.S)

# токен удалённого (обезличенного) пользователя больше не действует
sub('src/common/auth-context.ts', r'if \(!user\) \{', 'if (!user || !user.password) {')

# ---------- товары ----------
p = 'src/modules/product/product.service.ts'
sub(p, r'(const \{ company \} = await requireCompany\(userId\);\n)(\s+return db\.orm\.public\.Product\.create)',
    r'\1    await this.checkCategory(dto.categoryId);\n\2')
sub(p, r'(\n\n)(    return db\.orm\.public\.Product\.where\(\{ id \}\)\.update\()',
    r'\1    if (dto.categoryId !== undefined) {\n      await this.checkCategory(dto.categoryId);\n    }\n\n\2')
sub(p, r'return db\.orm\.public\.Product\.where\(\{ id \}\)\.delete\(\);\s+\}\s+\}\s*\Z',
    r'''const positions = await db.orm.public.OrderPosition.where({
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
''')

for path, text in out.items():
    Path(path).write_text(text, encoding='utf-8')
    print('изменён', path)