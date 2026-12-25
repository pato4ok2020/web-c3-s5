const API_URL = "http://localhost:3000";

const getToken = () => {
  try {
    return JSON.parse(localStorage.getItem("user"))?.token;
  } catch {
    return undefined;
  }
};

const STATUS_MESSAGES = {
  400: "Некорректный запрос",
  401: "Необходимо войти в систему",
  403: "Недостаточно прав для этого действия",
  404: "Ничего не найдено",
  409: "Конфликт данных",
  500: "Ошибка сервера. Попробуйте позже",
};
const NETWORK_ERROR = "Не удалось связаться с сервером. Проверьте подключение";

export const fetchApi = async (path, method = "GET", body, token = getToken()) => {
  const headers = {
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
    ...(body !== undefined ? {"Content-Type": "application/json"} : {}),
  };

  let res;
  try {
    res = await fetch(`${API_URL}/${path}`, {
      method,
      headers,
      ...(body !== undefined && {body: JSON.stringify(body)}),
    });
  } catch {
    throw new Error(NETWORK_ERROR);
  }

  if (!res.ok) {
    if (res.status === 401 && token && !path.startsWith("auth/")) {
      localStorage.removeItem("user");
      window.location.assign("/");
    }
    const errorData = await res.json().catch(() => null);
    const apiMessage = Array.isArray(errorData?.message)
      ? errorData.message.join("; ")
      : errorData?.message;
    const fallback =
      STATUS_MESSAGES[res.status] ?? (res.status >= 500 ? STATUS_MESSAGES[500] : "Произошла ошибка");
    const error = new Error(apiMessage || fallback);
    error.status = res.status;
    throw error;
  }

  if (method === "DELETE") return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
};

const mapProfileToSession = (profileData, token) => ({
  token,
  id: profileData.profile.id,
  userId: profileData.id,
  email: profileData.email,
  role: profileData.role === "COMPANY" ? "company" : "user",
  name: profileData.profile.name,
  description: profileData.profile.description ?? "",
  imageUrl: profileData.profile.imageUrl ?? "",
});

export const loginApi = async (expectedRole, email, password) => {
  try {
    const authData = await fetchApi("auth/login", "POST", {email, password});
    if (authData.role !== expectedRole) return null;
    const {accessToken} = authData;
    const profileData = await fetchApi("user/profile", "GET", undefined, accessToken);
    return mapProfileToSession(profileData, accessToken);
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
};

const registerAndLogin = async (dto) => {
  await fetchApi("auth/register", "POST", dto);
  const session = await loginApi(dto.role, dto.email, dto.password);
  if (!session) throw new Error("Аккаунт создан, но войти не удалось. Войдите вручную.");
  return session;
};

export const registerUserApi = (name, email, password) =>
  registerAndLogin({name, email, password, role: "CLIENT"});

export const registerCompanyApi = async (name, email, password, description, imageUrl = "") => {
  if (description.trim().length < 50) {
    throw new Error("Описание должно содержать не менее 50 символов!");
  }
  return registerAndLogin({
    name,
    email,
    password,
    role: "COMPANY",
    description,
    ...(imageUrl.trim() ? {imageUrl: imageUrl.trim()} : {}),
  });
};

export const updateCompanyApi = (updatedData) => {
  return fetchApi("company/profile", "PUT", {
    name: updatedData.name,
    description: updatedData.description,
    ...(updatedData.imageUrl?.trim() ? {imageUrl: updatedData.imageUrl.trim()} : {}),
  });
};

export const addFeedbackApi = (companyId, text, rate) => {
  return fetchApi(`company/${companyId}/review`, "POST", {
    text,
    rate: Number(rate),
  });
};

export const getCartApi = () => fetchApi("order/cart");

export const addToCartApi = (productId, amount = 1) => {
  return fetchApi("order/cart/position", "POST", {
    productId,
    amount: Number(amount),
  });
};

export const removeFromCartApi = (positionId) => {
  return fetchApi(`order/cart/position/${positionId}`, "DELETE");
};

export const updateCartItemApi = (positionId, amount) => {
  return fetchApi(`order/cart/position/${positionId}`, "PUT", {
    amount: Number(amount),
  });
};

export const checkoutOrderApi = (address, companyId) => {
  return fetchApi("order/cart/checkout", "POST", {address, companyId});
};

export const getOrdersApi = () => fetchApi("order");

export const updateOrderStatusApi = (orderId, status) => {
  return fetchApi(`order/${orderId}/status`, "PATCH", {status});
};

export const addProductApi = (name, cost, amount, categoryId, imageUrl = "") => {
  return fetchApi("product", "POST", {
    name,
    cost: Math.round(Number(cost)),
    amount: Math.round(Number(amount)),
    categoryId,
    ...(imageUrl.trim() ? {imageUrl: imageUrl.trim()} : {}),
  });
};

export const deleteProductApi = (productId) => fetchApi(`product/${productId}`, "DELETE");

export const updateProductApi = (productId, data) => {
  return fetchApi(`product/${productId}`, "PUT", {
    name: data.name,
    cost: Math.round(Number(data.cost)),
    amount: Math.round(Number(data.amount)),
    categoryId: data.categoryId,
    ...(data.imageUrl?.trim() ? {imageUrl: data.imageUrl.trim()} : {}),
  });
};

export const updateReviewApi = (reviewId, text, rate) =>
  fetchApi(`review/${reviewId}`, "PUT", {text, rate: Number(rate)});

export const deleteReviewApi = (reviewId) => fetchApi(`review/${reviewId}`, "DELETE");

export const createCategoryApi = (name) => fetchApi("category", "POST", {name});

export const updateAccountApi = (data) => fetchApi("user/profile", "PUT", data);

export const deleteAccountApi = () => fetchApi("user/profile", "DELETE");

export const cancelOrderApi = (orderId) => updateOrderStatusApi(orderId, "CANCELED");
