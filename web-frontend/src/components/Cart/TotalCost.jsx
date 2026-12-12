import { useContext } from 'react';
import { CartContext } from '../../context/CartContext';
import { formatMoney } from '../../utils/utils';

const TotalCost = ({ totalCost }) => {
  const { isOrdering, placeOrder } = useContext(CartContext);

  return (
    <div className="cart-subtotal">
      <div className="cart-total">
        <strong>Общая сумма: {formatMoney(totalCost)} BYN</strong>
      </div>
      <button className="order-btn" onClick={placeOrder} disabled={isOrdering}>
        {isOrdering ? 'Оформление...' : 'Оформить заказ'}
      </button>
    </div>
  );
};

export default TotalCost;
