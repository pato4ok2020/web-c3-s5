const API_URL = "http://localhost:3000";

const getUserIdHeader = () => {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed?.userId ? {"x-user-id": parsed.userId} : {};
  } catch {
    return {};
  }
};

export const fetchApi = async (path, method = "GET", body) => {
  const headers = {
    ...getUserIdHeader(),
    ...(body !== undefined ? {"Content-Type": "application/json"} : {}),
  };

  const res = await fetch(`${API_URL}/${path}`, {
    method,
    headers,
    ...(body !== undefined && {body: JSON.stringify(body)}),
  });

  if (!res.ok) {
    let errorMessage = `${res.status} - ${res.statusText}`;
    try {
      const errorData = await res.json();
      if (errorData?.message) {
        errorMessage = Array.isArray(errorData.message)
          ? errorData.message.join(", ")
          : errorData.message;
      }
    } catch {
      // ignore parse error
    }
    throw new Error(errorMessage);
  }

  if (method === "DELETE") return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
};

const fetchProfileByUserId = async (userId) => {
  const res = await fetch(`${API_URL}/user/profile`, {
    headers: {"x-user-id": userId},
  });
  if (!res.ok) throw new Error("Не удалось загрузить профиль");
  return res.json();
};

const mapProfileToSession = (profileData) => ({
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
    const profileData = await fetchProfileByUserId(authData.userId);
    return mapProfileToSession(profileData);
  } catch {
    return null;
  }
};

export const registerUserApi = async (name, email, password) => {
  const data = await fetchApi("auth/register", "POST", {
    name,
    email,
    password,
    role: "CLIENT",
  });
  return {
    id: data.client.id,
    userId: data.user.id,
    email: data.user.email,
    role: "user",
    name: data.client.name,
  };
};

export const registerCompanyApi = async (name, email, password, description, imageUrl = "") => {
  if (description.trim().length < 50) {
    throw new Error("Описание должно содержать не менее 50 символов!");
  }

  const data = await fetchApi("auth/register", "POST", {
    name,
    email,
    password,
    role: "COMPANY",
    description,
    ...(imageUrl.trim() ? {imageUrl: imageUrl.trim()} : {}),
  });

  return {
    id: data.company.id,
    userId: data.user.id,
    email: data.user.email,
    role: "company",
    name: data.company.name,
    description: data.company.description ?? "",
    imageUrl: data.company.imageUrl ?? "",
  };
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

export const checkoutOrderApi = (address) => {
  return fetchApi("order/cart/checkout", "POST", {address});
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