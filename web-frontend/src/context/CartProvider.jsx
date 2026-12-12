import { useContext, useState } from 'react';
import { CartContext } from './CartContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppContext } from './AppContext';
import { checkoutOrderApi, fetchApi, getCartApi, removeFromCartApi, updateCartItemApi } from '../api/api';
import { groupByCompany } from '../utils/utils';

export const CartProvider = ({ children }) => {
  const [address, setAddress] = useState('');
  const [isOrdering, setIsOrdering] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderError, setOrderError] = useState('');
  const { user } = useContext(AppContext);
  const queryClient = useQueryClient();

  const { data: cart, isLoading: isLoadingCart } = useQuery({
    queryKey: [`cart${user.id}`],
    queryFn: getCartApi,
    enabled: Boolean(user?.id),
  });

  const { data: products = [], isLoading: isLoadingProducts } = useQuery({
    queryKey: ['products_all'],
    queryFn: () => fetchApi('product'),
    enabled: Boolean(user?.id),
  });

  const { data: companies = [], isLoading: isLoadingCompanies } = useQuery({
    queryKey: ['companies'],
    queryFn: () => fetchApi('company'),
    enabled: Boolean(user?.id),
  });

  const isLoading = isLoadingCart || isLoadingProducts || isLoadingCompanies;

  const cartItems = (cart?.positions ?? [])
    .map((position) => {
      const product = products.find((item) => item.id === position.productId);
      return product ? { ...position, product } : null;
    })
    .filter(Boolean);

  const cartItemsGroupByCompany = groupByCompany(cartItems, companies);

  const totalCost = cartItems.reduce((acc, cartItem) => acc + cartItem.product.cost * cartItem.amount, 0);

  const updateAmount = async (cartItem, delta) => {
    const newAmount = cartItem.amount + delta;
    if (newAmount <= 0) {
      await removeFromCartApi(cartItem.id);
    } else {
      if (delta > 0 && newAmount > cartItem.product.amount) {
        setOrderError(`Нельзя добавить больше — на складе только ${cartItem.product.amount} шт.`);
        return;
      }
      setOrderError('');
      await updateCartItemApi(cartItem.id, newAmount);
    }
    await queryClient.invalidateQueries({ queryKey: [`cart${user.id}`] });
  };

  const removeItem = async (positionId) => {
    await removeFromCartApi(positionId);
    await queryClient.invalidateQueries({ queryKey: [`cart${user.id}`] });
  };

  const placeOrder = async () => {
    if (!address.trim()) {
      setOrderError('Укажите адрес доставки!');
      return;
    }

    setIsOrdering(true);
    setOrderError('');

    try {
      await checkoutOrderApi(address);
      await queryClient.invalidateQueries({ queryKey: [`cart${user.id}`] });
      await queryClient.invalidateQueries({ queryKey: [`orders_user${user.id}`] });
      setAddress('');
      setOrderSuccess(true);
      setTimeout(() => setOrderSuccess(false), 3000);
    } catch (err) {
      setOrderError(err.message || 'Ошибка оформления заказа');
    } finally {
      setIsOrdering(false);
    }
  };

  return (
    <CartContext.Provider
      value={{
        user,
        isLoading,
        cartItems,
        cartItemsGroupByCompany,
        totalCost,
        address,
        setAddress,
        isOrdering,
        orderSuccess,
        orderError,
        updateAmount,
        removeItem,
        placeOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
