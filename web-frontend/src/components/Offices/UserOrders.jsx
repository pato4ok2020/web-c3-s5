import { useContext } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppContext } from '../../context/AppContext';
import { cancelOrderApi, fetchApi, getOrdersApi } from '../../api/api';
import { showToast } from '../../utils/toast';
import { formatDate, formatMoney, STATUS_LABELS } from '../../utils/utils';
import CompanyLink from '../Companies/CompanyLink';

const UserOrders = () => {
  const { user } = useContext(AppContext);
  const queryClient = useQueryClient();

  const cancelOrder = async (orderId) => {
    if (!confirm('Отменить заказ?')) return;
    try {
      await cancelOrderApi(orderId);
      await queryClient.invalidateQueries({ queryKey: [`orders_user${user.id}`] });
    } catch (err) {
      showToast(err.message);
    }
  };

  const { data: orders, isLoading } = useQuery({
    queryKey: [`orders_user${user.id}`],
    queryFn: getOrdersApi,
    enabled: !!user?.id,
  });

  const { data: allProducts } = useQuery({
    queryKey: ['products_all'],
    queryFn: () => fetchApi('product'),
  });

  const { data: companies } = useQuery({
    queryKey: ['companies'],
    queryFn: () => fetchApi('company'),
  });

  const placedOrders = orders?.filter((order) => order.status !== 'CART') ?? [];

  if (isLoading) return <p>Загрузка заказов...</p>;
  if (!placedOrders.length) return <p>Заказов пока нет</p>;

  const getProduct = (productId) => allProducts?.find((product) => product.id === productId);
  const getCompany = (companyId) => companies?.find((company) => company.id === companyId);

  return (
    <div className="orders-section">
      <h3>Мои заказы</h3>
      <ul className="orders-list">
        {[...placedOrders]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt) || a.id.localeCompare(b.id))
          .map((order) => {
          const firstProduct = getProduct(order.positions[0]?.productId);
          const company = firstProduct
            ? (getCompany(firstProduct.companyId) ?? firstProduct.company)
            : null;
          const orderTotal = order.positions.reduce((acc, item) => acc + item.cost * item.amount, 0);

          return (
            <li key={order.id} className="order-card">
              <div className="order-header">
                <span>
                  <strong>Заказ #{order.number ?? order.id.slice(0, 8).toUpperCase()}</strong>
                </span>
                <span className={`order-status status-${order.status}`}>
                  {STATUS_LABELS[order.status] || order.status}
                </span>
                <span>{formatDate(order.createdAt)}</span>
              </div>
              {company && (
                <p>
                  <CompanyLink company={company} />
                </p>
              )}
              <p>{order.address}</p>
              <ul className="order-items">
                {[...order.positions]
                  .sort((a, b) =>
                    (getProduct(a.productId)?.name ?? a.productId).localeCompare(
                      getProduct(b.productId)?.name ?? b.productId,
                      'ru',
                    ) || (a.id ?? '').localeCompare(b.id ?? ''),
                  )
                  .map((item, index) => {
                    const product = getProduct(item.productId);
                    return (
                      <li key={item.id ?? index}>
                      {product?.name || `#${item.productId}`} × {item.amount} = {formatMoney(item.cost * item.amount)}{' '}
                      BYN
                    </li>
                  );
                })}
              </ul>
              <p className="order-total">
                <strong>Итого: {formatMoney(orderTotal)} BYN</strong>
              </p>
              {order.status === 'NEW' && (
                <button className="delete-btn" onClick={() => cancelOrder(order.id)}>
                  Отменить заказ
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default UserOrders;
