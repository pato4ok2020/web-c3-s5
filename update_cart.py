#!/usr/bin/env python3
"""Запускать из папки web-c3-s5 (где лежат web-backend и web-frontend)."""
import re
from pathlib import Path

B = 'web-backend/src/modules/order/'
F = 'web-frontend/src/'

NEW = {}

NEW['utils/toast.js'] = r'''export const showToast = (text, type = "error") => {
  window.dispatchEvent(new CustomEvent("toast", {detail: {text, type}}));
};
'''

NEW['components/Common/Toaster.jsx'] = r'''import {useEffect, useState} from "react";

const Toaster = () => {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const onToast = ({detail}) => {
      const id = crypto.randomUUID();
      setToasts((list) => [...list, {...detail, id}]);
      setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), 4000);
    };
    window.addEventListener("toast", onToast);
    return () => window.removeEventListener("toast", onToast);
  }, []);

  return (
    <div className="toaster" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>{toast.text}</div>
      ))}
    </div>
  );
};

export default Toaster;
'''

NEW['components/Products/AddToCartButton.jsx'] = r'''import {useContext} from "react";
import {useNavigate} from "react-router-dom";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {AppContext} from "../../context/AppContext";
import {addToCartApi, getCartApi, removeFromCartApi, updateCartItemApi} from "../../api/api";
import {showToast} from "../../utils/toast";

const AddToCartButton = ({productId, stock = Infinity}) => {
  const {user} = useContext(AppContext);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isClient = Boolean(user?.id) && user.role === "user";
  const cartKey = [`cart${user?.id}`];

  const {data: cart} = useQuery({queryKey: cartKey, queryFn: getCartApi, enabled: isClient});
  const position = isClient ? cart?.positions.find((item) => item.productId === productId) : undefined;

  const changeAmount = useMutation({
    mutationFn: (amount) => {
      if (!position) return addToCartApi(productId, amount);
      if (amount === 0) return removeFromCartApi(position.id);
      return updateCartItemApi(position.id, amount);
    },
    onError: (error) => showToast(error.message),
    onSettled: () => queryClient.invalidateQueries({queryKey: cartKey}),
  });

  if (!position) {
    return (
      <button
        className="add-to-cart-btn"
        disabled={changeAmount.isPending}
        onClick={() => (isClient ? changeAmount.mutate(1) : navigate("/user_login"))}
      >
        В корзину
      </button>
    );
  }

  return (
    <div className="qty-stepper">
      <button
        aria-label="Убавить"
        disabled={changeAmount.isPending}
        onClick={() => changeAmount.mutate(position.amount - 1)}
      >
        −
      </button>
      <span>{position.amount}</span>
      <button
        aria-label="Добавить"
        disabled={changeAmount.isPending || position.amount >= stock}
        onClick={() => changeAmount.mutate(position.amount + 1)}
      >
        +
      </button>
    </div>
  );
};

export default AddToCartButton;
'''

NEW['context/CartProvider.jsx'] = r'''import {useContext, useState} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {CartContext} from "./CartContext";
import {AppContext} from "./AppContext";
import {checkoutOrderApi, fetchApi, getCartApi, removeFromCartApi, updateCartItemApi} from "../api/api";
import {groupByCompany} from "../utils/utils";
import {showToast} from "../utils/toast";

export const CartProvider = ({children}) => {
  const [address, setAddress] = useState("");
  const [orderingId, setOrderingId] = useState(null);
  const {user} = useContext(AppContext);
  const queryClient = useQueryClient();
  const enabled = Boolean(user?.id);

  const {data: cart, isLoading: loadingCart} = useQuery({
    queryKey: [`cart${user.id}`], queryFn: getCartApi, enabled,
  });
  const {data: products = [], isLoading: loadingProducts} = useQuery({
    queryKey: ["products_all"], queryFn: () => fetchApi("product"), enabled,
  });
  const {data: companies = [], isLoading: loadingCompanies} = useQuery({
    queryKey: ["companies"], queryFn: () => fetchApi("company"), enabled,
  });

  const cartItems = (cart?.positions ?? [])
    .map((position) => ({...position, product: products.find((item) => item.id === position.productId)}))
    .filter((item) => item.product);

  const refreshCart = () => queryClient.invalidateQueries({queryKey: [`cart${user.id}`]});

  const run = async (action) => {
    try {
      await action();
    } catch (err) {
      showToast(err.message);
    }
    await refreshCart();
  };

  const removeItem = (positionId) => run(() => removeFromCartApi(positionId));

  const updateAmount = (item, delta) => {
    const amount = item.amount + delta;
    if (amount <= 0) return removeItem(item.id);
    if (delta > 0 && amount > item.product.amount) {
      return showToast(`На складе только ${item.product.amount} шт.`);
    }
    return run(() => updateCartItemApi(item.id, amount));
  };

  const placeOrder = async (companyId) => {
    if (!address.trim()) return showToast("Укажите адрес доставки");
    setOrderingId(companyId);
    await run(async () => {
      await checkoutOrderApi(address, companyId);
      await queryClient.invalidateQueries({queryKey: [`orders_user${user.id}`]});
      showToast("Заказ оформлен", "success");
    });
    setOrderingId(null);
  };

  return (
    <CartContext.Provider
      value={{
        user,
        isLoading: loadingCart || loadingProducts || loadingCompanies,
        cartItems,
        cartItemsGroupByCompany: groupByCompany(cartItems, companies),
        address,
        setAddress,
        orderingId,
        updateAmount,
        removeItem,
        placeOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
'''

NEW['components/Cart/Cart.jsx'] = r'''import {useContext} from "react";
import {CartContext} from "../../context/CartContext";
import AddressInput from "./AddressInput";
import CartItems from "./CartItems";

const Cart = () => {
  const {user, isLoading, cartItems} = useContext(CartContext);

  if (!user?.id) return <p>Войдите как клиент</p>;
  if (isLoading) return <p>Загрузка корзины...</p>;
  if (!cartItems.length) return <p>Корзина пуста</p>;

  return (
    <div className="cart-section">
      <h3>Корзина</h3>
      <AddressInput />
      <CartItems />
    </div>
  );
};

export default Cart;
'''

NEW['components/Cart/CartCompanyGroup.jsx'] = r'''import CartItem from "./CartItem";
import TotalCost from "./TotalCost";
import CompanyLink from "../Companies/CompanyLink";

const CartCompanyGroup = ({companyId, company, companyName, items}) => {
  const total = items.reduce((sum, item) => sum + item.product.cost * item.amount, 0);

  return (
    <div className="cart-company-group">
      <h4>{company ? <CompanyLink company={company} /> : companyName || "Компания"}</h4>
      <ul className="cart-items">
        {items.map((item) => (
          <li key={item.id} className="cart-item">
            <CartItem item={item} />
          </li>
        ))}
      </ul>
      <TotalCost companyId={companyId} totalCost={total} />
    </div>
  );
};

export default CartCompanyGroup;
'''

NEW['components/Cart/TotalCost.jsx'] = r'''import {useContext} from "react";
import {CartContext} from "../../context/CartContext";
import {formatMoney} from "../../utils/utils";

const TotalCost = ({companyId, totalCost}) => {
  const {orderingId, placeOrder} = useContext(CartContext);

  return (
    <div className="cart-subtotal">
      <strong className="cart-total">Итого: {formatMoney(totalCost)} BYN</strong>
      <button className="order-btn" onClick={() => placeOrder(companyId)} disabled={orderingId !== null}>
        {orderingId === companyId ? "Оформление..." : "Оформить заказ"}
      </button>
    </div>
  );
};

export default TotalCost;
'''

NEW['styles/cart.css'] = r'''.cart-section { margin-bottom: 48px; }
.cart-section h3 { font-size: 1.5rem; margin-bottom: 24px; }
.address-input { margin-bottom: 24px; max-width: 520px; }

.cart-company-group {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 20px 24px;
  margin-bottom: 20px;
  box-shadow: var(--shadow);
}
.cart-company-group h4 { font-size: 1.15rem; margin-bottom: 8px; }

.cart-item {
  display: grid;
  grid-template-columns: 1fr auto auto 100px auto;
  align-items: center;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
}
.cart-item-name { font-weight: 500; }
.cart-item-price { color: var(--text-muted); font-size: 0.9rem; }
.cart-qty { display: flex; align-items: center; gap: 8px; }
.cart-qty button {
  width: 32px;
  height: 32px;
  padding: 0;
  background: var(--surface2);
  color: var(--text);
}
.cart-qty span { min-width: 24px; text-align: center; }
.cart-item-total { font-weight: 700; text-align: right; }
.remove-btn { background: transparent; color: var(--text-muted); padding: 4px 8px; box-shadow: none; }
.remove-btn:hover { color: var(--error); box-shadow: none; }

.cart-subtotal {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 20px;
  padding-top: 16px;
}
.cart-total { font-size: 1.15rem; }
.order-btn { background: var(--success); padding: 10px 24px; }

.toaster {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: min(360px, calc(100vw - 48px));
}
.toast {
  background: var(--surface);
  border-left: 4px solid var(--error);
  border-radius: 12px;
  padding: 12px 16px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
  font-size: 0.9rem;
}
.toast-success { border-left-color: var(--success); }

@media (max-width: 768px) {
  .cart-item { grid-template-columns: 1fr auto auto; }
  .cart-item-name { grid-column: 1 / -1; }
  .cart-item-total { display: none; }
}
'''

NEW['styles/products.css'] = r'''.products-page h2 { margin-bottom: 28px; }

.products-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  grid-auto-rows: 1fr;
  gap: 20px;
}
.products-list > li > .product-card { height: 100%; }

.product-card {
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border-radius: var(--radius);
  padding: 16px;
  box-shadow: var(--shadow);
}
.product-image {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 12px;
  margin-bottom: 12px;
  background: var(--surface2);
}
.product-info h4 { font-size: 1.05rem; font-weight: 600; margin-bottom: 4px; }
.product-cost { font-size: 1.25rem; font-weight: 700; }
.product-amount { font-size: 0.8rem; color: var(--text-muted); }
.product-company { font-size: 0.85rem; margin-top: 4px; }

.product-actions { display: flex; gap: 10px; align-items: center; margin-top: auto; padding-top: 16px; }

.add-to-cart-btn { flex: 1; height: 40px; }

.qty-stepper {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 4px;
  background: var(--surface2);
  border-radius: 40px;
}
.qty-stepper button {
  width: 32px;
  height: 32px;
  padding: 0;
  font-size: 1.1rem;
  background: var(--surface);
  color: var(--text);
}
.qty-stepper button:hover { transform: none; }
.qty-stepper span { min-width: 28px; text-align: center; font-weight: 700; }

.edit-btn, .delete-btn {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-muted);
  padding: 6px 12px;
}
.delete-btn:hover { border-color: var(--error); color: var(--error); }
.edit-btn:hover { border-color: var(--accent); color: var(--accent); }
'''

if not Path(B).exists() or not Path(F).exists():
    raise SystemExit('Запусти из папки, где лежат web-backend и web-frontend')

out = {F + name: text for name, text in NEW.items()}


def sub(path, pattern, repl):
    text = out.get(path) or Path(path).read_text(encoding='utf-8')
    text, n = re.subn(pattern, lambda m: repl(m) if callable(repl) else m.expand(repl), text)
    if not n:
        raise SystemExit(f'{path}: не найдено {pattern!r}. Ничего не изменено.')
    out[path] = text


# ---------- фронт: точечные правки ----------
sub(F + 'api/api.js', r'export const checkoutOrderApi = [\s\S]*?\n\};',
    'export const checkoutOrderApi = (address, companyId) => {\n'
    '  return fetchApi("order/cart/checkout", "POST", {address, companyId});\n};')
sub(F + 'App.jsx', r'(import BackButton [^\n]*\n)', r'\1import Toaster from "./components/Common/Toaster";' + '\n')
sub(F + 'App.jsx', r'( *)</Routes>\n', r'\1</Routes>' + '\n' + r'\1<Toaster />' + '\n')
sub(F + 'components/Products/Product.jsx', r'<AddToCartButton productId=\{id\}[^>]*/>',
    lambda _: '<AddToCartButton productId={id} stock={amount} />')

# ---------- бэк: корзина из разных компаний ----------
p = B + 'order.service.ts'
sub(p, r'\s*const firstPosition = cart\.positions\[0\];[\s\S]*?(?=\s*const existingPosition)', '')
CHECKOUT = '''  // оформляется только часть корзины: товары одной компании
  async checkout(userId: string | undefined, dto: CheckoutOrderDto) {
    const { client } = await requireClient(userId);
    const cart = await this.getOrCreateCart(client.id);

    const products = await db.orm.public.Product.where({
      companyId: dto.companyId,
    }).all();
    const productIds = new Set(products.map((product) => product.id));
    const positions = cart.positions.filter((position) =>
      productIds.has(position.productId),
    );

    if (positions.length === 0) {
      throw new BadRequestException('В корзине нет товаров этой компании');
    }

    const number = await this.generateOrderNumber();

    return db.transaction(async (tx) => {
      const order = await tx.orm.public.Order.create({
        clientId: client.id,
        status: 'NEW',
        address: dto.address,
        number,
      });
      for (const position of positions) {
        await tx.orm.public.OrderPosition.where({ id: position.id }).update({
          orderId: order.id,
        });
      }
      return order;
    });
  }

'''
sub(p, r'  async checkout\([\s\S]*?(?=  async findAll\()', lambda _: CHECKOUT)

sub(B + 'order.dto.ts', r'export class CheckoutOrderDto \{\n',
    lambda _: "export class CheckoutOrderDto {\n  @ApiProperty({ example: 'uuid-компании' })\n"
              '  @IsUUID()\n  companyId: string;\n\n')

# ---------- тесты ----------
p = B + 'order.service.spec.ts'
sub(p, r"(vi\.mock\('\.\./\.\./prisma/db\.js', \(\) => \(\{\s*db: \{)", r'\1' + '\n    transaction: vi.fn(),')
TESTS = '''describe('checkout', () => {
    const cart = {
      id: 'cart-1',
      positions: [
        { id: 'pos-1', productId: 'prod-1' },
        { id: 'pos-2', productId: 'prod-2' },
      ],
    };
    const dto = { companyId: 'company-1', address: 'ул. Ленина, 10' };
    const setup = (companyProducts: { id: string }[]) => {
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
        } as never);
      vi.mocked(db.orm.public.Product.where).mockReturnValue({
        all: vi.fn().mockResolvedValue(companyProducts),
      } as never);
    };

    it('переносит в новый заказ только товары выбранной компании', async () => {
      const update = vi.fn();
      setup([{ id: 'prod-1' }]);
      vi.mocked(db.transaction).mockImplementation(((
        run: (tx: unknown) => unknown,
      ) => run(db)) as never);
      vi.mocked(db.orm.public.Order.create).mockResolvedValue({
        id: 'order-new',
      } as never);
      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({
        update,
      } as never);

      await orderService.checkout('user-1', dto);

      expect(update).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith({ orderId: 'order-new' });
    });

    it('выбрасывает BadRequestException, если товаров компании нет', async () => {
      setup([]);

      await expect(orderService.checkout('user-1', dto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  '''
sub(p, r"describe\('checkout'[\s\S]*?(?=describe\('updateStatus')", lambda _: TESTS)

for path, text in out.items():
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(text, encoding='utf-8')
    print('записан', path)