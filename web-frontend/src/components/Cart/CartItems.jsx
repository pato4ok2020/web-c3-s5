import CartCompanyGroup from "./CartCompanyGroup";
import {CartContext} from "../../context/CartContext";
import {useContext} from "react";

const CartItems = () => {
  const {cartItemsGroupByCompany} = useContext(CartContext);

  return (
    <>
      {Object.entries(cartItemsGroupByCompany)
        .sort(([idA, a], [idB, b]) => (a.name ?? "").localeCompare(b.name ?? "", "ru") || idA.localeCompare(idB))
        .map(([companyId, {
          company,
          name,
          items
        }]) => (
        <CartCompanyGroup key={companyId} companyId={companyId} company={company} companyName={name} items={items} />
      ))}
    </>
  );
};

export default CartItems;
