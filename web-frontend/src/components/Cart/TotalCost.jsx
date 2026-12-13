import {useContext} from "react";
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
