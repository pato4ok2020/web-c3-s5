#!/usr/bin/env python3
"""Запускать из корня web-frontend: python3 fix_frontend.py"""
import re
from pathlib import Path

if not Path('src/api/api.js').exists():
    raise SystemExit('Запусти скрипт из корня web-frontend')

out = {}  # пишем всё только в конце, если все замены прошли


def sub(path, pattern, repl, flags=0):
    text = out.get(path) or Path(path).read_text(encoding='utf-8')
    text, n = re.subn(pattern, lambda _: repl, text, flags=flags)
    if not n:
        raise SystemExit(f'{path}: не найдено {pattern!r}. Ничего не изменено.')
    out[path] = text


# ---------- API: токен вместо x-user-id ----------
sub('src/api/api.js', r'\A.*?(?=export const updateCompanyApi)', r'''const API_URL = "http://localhost:3000";

const getToken = () => {
  try {
    return JSON.parse(localStorage.getItem("user"))?.token;
  } catch {
    return undefined;
  }
};

export const fetchApi = async (path, method = "GET", body, token = getToken()) => {
  const headers = {
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
    ...(body !== undefined ? {"Content-Type": "application/json"} : {}),
  };

  const res = await fetch(`${API_URL}/${path}`, {
    method,
    headers,
    ...(body !== undefined && {body: JSON.stringify(body)}),
  });

  if (!res.ok) {
    // токен просрочен или аккаунт удалён: выходим
    if (res.status === 401 && token && !path.startsWith("auth/")) {
      localStorage.removeItem("user");
      window.location.assign("/");
    }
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
  } catch {
    return null;
  }
};

// регистрация не выдаёт токен, поэтому сразу после неё логинимся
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

''', re.S)

# старые сессии без токена считаем разлогиненными
sub('src/context/AppProvider.jsx',
    r'return saved \? JSON\.parse\(saved\) : \{\};',
    'const parsed = saved ? JSON.parse(saved) : {};\n      return parsed?.token ? parsed : {};')

# ---------- статусы как на бэке ----------
sub('src/utils/utils.js', r'export const STATUS_ORDER.*?(?=export const formatMoney)',
    '''const NEXT_STATUSES = {
  NEW: ["COOKING", "CANCELED"],
  COOKING: ["DELIVERING", "CANCELED"],
  DELIVERING: ["DELIVERED"],
};

export const getAllowedStatuses = (currentStatus) => [
  currentStatus,
  ...(NEXT_STATUSES[currentStatus] ?? []),
];

''', re.S)

# ---------- снятые с продажи товары не показываем ----------
p = 'src/components/Products/ProductsList.jsx'
sub(p, r'if \(!products\?\.length\)',
    'const visible = products?.filter((product) => product.isAvailable !== false);\n  if (!visible?.length)')
sub(p, r'\{products\.map\(', '{visible.map(')

# заодно: список компаний не обновлялся после редактирования профиля
sub('src/context/CompanyProvider.jsx', r'queryKey: \["company"\]', 'queryKey: ["companies"]')

for path, text in out.items():
    Path(path).write_text(text, encoding='utf-8')
    print('изменён', path)