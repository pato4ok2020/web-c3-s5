import {useContext} from "react";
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
