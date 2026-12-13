import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppContext } from '../../context/AppContext';
import { addToCartApi, getCartApi, removeFromCartApi, updateCartItemApi } from '../../api/api';

const AddToCartButton = ({ productId, stock = Infinity }) => {
  const { user } = useContext(AppContext);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isClient = Boolean(user?.id) && user.role === 'user';
  const cartKey = [`cart${user?.id}`];

  const { data: cart } = useQuery({
    queryKey: cartKey,
    queryFn: getCartApi,
    enabled: isClient,
  });

  const position = isClient ? cart?.positions.find((item) => item.productId === productId) : undefined;

  const changeAmount = useMutation({
    mutationFn: (amount) => {
      if (!position) return addToCartApi(productId, amount);
      if (amount === 0) return removeFromCartApi(position.id);
      return updateCartItemApi(position.id, amount);
    },
    // кнопки заблокированы, пока корзина не обновится
    onSettled: () => queryClient.invalidateQueries({ queryKey: cartKey }),
  });

  const handleAdd = () => {
    if (!isClient) {
      navigate('/user_login');
      return;
    }
    changeAmount.mutate(1);
  };

  return (
    <div className="cart-control">
      {position ? (
        <div className="cart-qty">
          <button onClick={() => changeAmount.mutate(position.amount - 1)} disabled={changeAmount.isPending}>
            −
          </button>
          <span>{position.amount}</span>
          <button
            onClick={() => changeAmount.mutate(position.amount + 1)}
            disabled={changeAmount.isPending || position.amount >= stock}
          >
            +
          </button>
        </div>
      ) : (
        <button className="add-to-cart-btn" onClick={handleAdd} disabled={changeAmount.isPending}>
          {changeAmount.isPending ? 'Добавляем...' : '🛒 В корзину'}
        </button>
      )}
      <p className="error-message">{changeAmount.error?.message}</p>
    </div>
  );
};

export default AddToCartButton;
