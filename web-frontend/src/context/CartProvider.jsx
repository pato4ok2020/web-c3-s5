import {useContext, useState} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {CartContext} from "./CartContext";
import {AppContext} from "./AppContext";
import {checkoutOrderApi, fetchApi, getCartApi, removeFromCartApi, updateCartItemApi} from "../api/api";
import {groupByCompany} from "../utils/utils";
import {showToast} from "../utils/toast";

export const CartProvider = ({children}) => {
  const [address, setAddress] = useState("");
  const [orderingId, setOrderingId] = useState(null);
  const [pendingIds, setPendingIds] = useState([]);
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
    .filter((item) => item.product)
    .sort((a, b) => a.product.name.localeCompare(b.product.name, "ru") || a.id.localeCompare(b.id));

  const refreshCart = () => queryClient.invalidateQueries({queryKey: [`cart${user.id}`]});

  const run = async (action) => {
    try {
      await action();
    } catch (err) {
      showToast(err.message);
    }
    await refreshCart();
  };

  const runPosition = async (positionId, action) => {
    setPendingIds((ids) => (ids.includes(positionId) ? ids : [...ids, positionId]));
    try {
      await run(action);
    } finally {
      setPendingIds((ids) => ids.filter((id) => id !== positionId));
    }
  };

  const removeItem = (positionId) => runPosition(positionId, () => removeFromCartApi(positionId));

  const updateAmount = (item, delta) => {
    const amount = item.amount + delta;
    if (amount <= 0) return removeItem(item.id);
    if (delta > 0 && amount > item.product.amount) {
      return showToast(`На складе только ${item.product.amount} шт.`);
    }
    return runPosition(item.id, () => updateCartItemApi(item.id, amount));
  };

  const placeOrder = async (companyId) => {
    if (!address.trim()) return showToast("Укажите адрес доставки");
    setOrderingId(companyId);
    await run(async () => {
      await checkoutOrderApi(address, companyId);
      await Promise.all([
        queryClient.invalidateQueries({queryKey: [`orders_user${user.id}`]}),
        queryClient.invalidateQueries({queryKey: ["products_all"]}),
        queryClient.invalidateQueries({queryKey: [`products_company${companyId}`]}),
      ]);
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
        pendingIds,
        updateAmount,
        removeItem,
        placeOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
