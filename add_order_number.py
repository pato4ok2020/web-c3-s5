#!/usr/bin/env python3
"""Запускать из папки web-c3-s5 (где лежат web-backend и web-frontend)."""
import re
from pathlib import Path

BACK = 'web-backend/src/'
FRONT = 'web-frontend/src/components/Offices/'

if not Path(BACK).exists() or not Path(FRONT).exists():
    raise SystemExit('Запусти из папки, где лежат web-backend и web-frontend')

out = {}


def sub(path, pattern, repl):
    text = out.get(path) or Path(path).read_text(encoding='utf-8')
    text, n = re.subn(pattern, repl, text)
    if not n:
        raise SystemExit(f'{path}: не найдено {pattern!r}. Ничего не изменено.')
    out[path] = text


# ---------- модель ----------
sub(BACK + 'prisma/contract.prisma', r'(status\s+OrderStatus\s+@default\(CART\))',
    r'\1\n  number    String?           @unique')

# ---------- сервис ----------
p = BACK + 'modules/order/order.service.ts'
sub(p, r"(import \{ db \} from '\.\./\.\./prisma/db\.js';)",
    r"import { randomInt } from 'node:crypto';" + '\n' + r'\1')
sub(p, r'(  async getCart\()', r'''  // без похожих символов: 0/O и 1/I
  private async generateOrderNumber() {
    const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    for (;;) {
      const code = Array.from(
        { length: 6 },
        () => alphabet[randomInt(alphabet.length)],
      ).join('');
      const number = `${code.slice(0, 3)}-${code.slice(3)}`;
      const taken = await db.orm.public.Order.where({ number }).first();
      if (!taken) return number;
    }
  }

\1''')
sub(p, r"(address: dto\.address,\s+status: 'NEW',)",
    r'\1\n      number: await this.generateOrderNumber(),')

# ---------- тест оформления ----------
p = BACK + 'modules/order/order.service.spec.ts'
sub(p, r'(\.mockReturnValueOnce\(\{\s*update: updateMock,\s*\} as never\);\s*const result = await orderService\.checkout)',
    r'.mockReturnValueOnce({' + '\n'
    r'          first: vi.fn().mockResolvedValue(null),' + '\n'
    r'        } as never)' + '\n'
    r'        \1')
sub(p, r"(expect\(updateMock\)\.toHaveBeenCalledWith\(\{\s*address:[^\n]*\n\s*status: 'NEW',)",
    r'\1\n        number: expect.any(String),')

# ---------- тестовые данные ----------
p = BACK + 'prisma/seed.ts'
sub(p, r"(status: 'COOKING',)", r"\1\n    number: 'K7F-29Q',")
sub(p, r"(status: 'DELIVERED',)", r"\1\n    number: 'M4T-8XR',")

# ---------- фронт ----------
for name in ['CompanyOrders.jsx', 'UserOrders.jsx']:
    sub(FRONT + name, r'Заказ #\{order\.id[^}]*\}',
        'Заказ #{order.number ?? order.id.slice(0, 8).toUpperCase()}')

for path, text in out.items():
    Path(path).write_text(text, encoding='utf-8')
    print('изменён', path)