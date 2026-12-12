import CartItem from './CartItem';
import CompanyLink from '../Companies/CompanyLink';

const CartCompanyGroup = (props) => {
  const { companyId, company, companyName, items } = props;

  return (
    <div className="cart-company-group">
      <h4>{company ? <CompanyLink company={company} /> : companyName || `Компания #${companyId}`}</h4>
      <ul className="cart-items">
        {items.map((item) => (
          <li key={item.id} className="cart-item">
            <CartItem item={item} />
          </li>
        ))}
      </ul>
    </div>
  );
};

export default CartCompanyGroup;
