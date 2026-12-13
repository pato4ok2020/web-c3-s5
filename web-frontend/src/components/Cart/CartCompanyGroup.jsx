import CartItem from "./CartItem";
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
