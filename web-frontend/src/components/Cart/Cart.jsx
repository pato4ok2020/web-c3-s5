import {useContext} from "react";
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
