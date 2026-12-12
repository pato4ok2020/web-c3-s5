export const NO_IMAGE_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200' viewBox='0 0 300 200'%3E%3Crect width='300' height='200' fill='%23f1f3f5'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%236c757d' font-family='sans-serif' font-size='16'%3E%D0%9D%D0%B5%D1%82%20%D1%84%D0%BE%D1%82%D0%BE%3C/text%3E%3C/svg%3E";

export const calcCompanyRating = (feedbacks, companyId) => {
  const list = companyId
    ? feedbacks.filter((feedback) => feedback.companyId === companyId)
    : feedbacks;
  if (!list.length) return 0;
  return list.reduce((acc, feedback) => acc + feedback.rate, 0) / list.length;
};

export const formatDate = (iso) =>
  new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const STATUS_LABELS = {
  NEW: "🕐 Новый",
  COOKING: "🍳 Готовится",
  DELIVERING: "🚚 В пути",
  DELIVERED: "✅ Доставлен",
  CANCELED: "❌ Отменён",
};

export const STATUS_ORDER = {
  NEW: 0,
  COOKING: 1,
  DELIVERING: 2,
  DELIVERED: 3,
  CANCELED: 4,
};

export const STATUS_VALUES = Object.keys(STATUS_ORDER);

const TERMINAL_STATUSES = new Set(["DELIVERED", "CANCELED"]);

export const getAllowedStatuses = (currentStatus) => {
  if (TERMINAL_STATUSES.has(currentStatus)) return [currentStatus];
  const currentOrder = STATUS_ORDER[currentStatus] ?? 0;
  return STATUS_VALUES.filter((status) => STATUS_ORDER[status] >= currentOrder);
};

export const formatMoney = (value) => (Math.round(value * 100) / 100).toFixed(2);

export const groupByCompany = (cartItems, companies = []) => {
  const groups = {};

  for (const cartItem of cartItems) {
    const companyId = cartItem.product.companyId;

    if (!groups[companyId]) {
      const fromProduct = cartItem.product.company;
      const fromList = companies.find((company) => company.id === companyId);
      const company = fromProduct
        ? {id: fromProduct.id, name: fromProduct.name}
        : fromList
          ? {id: fromList.id, name: fromList.name}
          : null;

      groups[companyId] = {company, name: company?.name ?? null, items: []};
    }

    groups[companyId].items.push(cartItem);
  }

  return groups;
};