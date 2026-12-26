import { showToast } from '../../utils/toast';
import { useContext } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppContext } from '../../context/AppContext';
import { fetchApi, getOrdersApi, updateOrderStatusApi } from '../../api/api';
import { formatDate, formatMoney, getAllowedStatuses, STATUS_LABELS } from '../../utils/utils';

const CompanyOrders = () => {
  const { user } = useContext(AppContext);
  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery({
    queryKey: [`orders_company${user.id}`],
    queryFn: getOrdersApi,
    enabled: !!user?.id,
  });

  const { data: allProducts } = useQuery({
    queryKey: [`products_company${user.id}`],
    queryFn: () => fetchApi(`product?companyId=${user.id}`),
    enabled: !!user?.id,
  });

  const changeStatus = async (orderId, status) => {
    try {
      await updateOrderStatusApi(orderId, status);
    } catch (err) {
      showToast(err.message);
    }
    await queryClient.invalidateQueries({ queryKey: [`orders_company${user.id}`] });
  };

  if (isLoading) return <p>Загрузка заказов...</p>;
  if (!orders?.length) return <p>Заказов пока нет</p>;

  const getProduct = (productId) => allProducts?.find((product) => product.id === productId);

  return (
    <div className="orders-section">
      <h3>Заказы компании</h3>
      <ul className="orders-list">
        {[...orders]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt) || a.id.localeCompare(b.id))
          .map((order) => {
          const orderTotal = order.positions.reduce((acc, item) => acc + item.cost * item.amount, 0);
          const allowedStatuses = getAllowedStatuses(order.status);

          return (
            <li key={order.id} className="order-card">
              <div className="order-header">
                <strong>Заказ #{order.number ?? order.id.slice(0, 8).toUpperCase()}</strong>
                <span>{formatDate(order.createdAt)}</span>
              </div>
              <p>📍 {order.address}</p>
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
              <div className="status-control">
                <label>Статус:</label>
                <select
                  value={order.status}
                  disabled={allowedStatuses.length === 1}
                  onChange={(event) => changeStatus(order.id, event.target.value)}
                >
                  {allowedStatuses.map((statusKey) => (
                    <option key={statusKey} value={statusKey}>
                      {STATUS_LABELS[statusKey] || statusKey}
                    </option>
                  ))}
                </select>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default CompanyOrders;
