## Описание API

### Авторизация и пользователи (`/auth`, `/user`)

- `POST: /auth/register` — Регистрация пользователя (`CLIENT` или `COMPANY`) _(гость)_
- `POST: /auth/login` — Авторизация и получение токена _(гость)_
- `GET: /user/profile` — Просмотр своего профиля _(авторизованный пользователь: `CLIENT`, `COMPANY`)_
- `PUT: /user/profile` — Обновление данных своего аккаунта _(авторизованный пользователь: `CLIENT`, `COMPANY`)_
- `DELETE: /user/profile` — Удаление своего аккаунта _(авторизованный пользователь: `CLIENT`, `COMPANY`)_

### Компании (`/company`)

- `GET: /company` — Просмотр списка компаний _(все пользователи)_
- `GET: /company/:id` — Просмотр конкретной компании _(все пользователи)_
- `PUT: /company/profile` — Редактирование информации о своей компании _(владелец: `COMPANY`)_

### Категории (`/category`)

- `GET: /category` — Просмотр списка всех категорий _(все пользователи)_
- `POST: /category` — Создание новой категории _(авторизованная компания: `COMPANY`)_

### Товары (`/product`)

- `GET: /product` — Просмотр списка товаров с фильтрацией по компании и категории _(все пользователи)_
- `POST: /product` — Добавление товара _(владелец: `COMPANY`)_
- `PUT: /product/:id` — Редактирование своего товара _(владелец: `COMPANY`)_
- `DELETE: /product/:id` — Удаление своего товара _(владелец: `COMPANY`)_

### Заказы и корзина (`/order`)

- `GET: /order/cart` — Просмотр текущей корзины клиента _(авторизованный клиент: `CLIENT`)_
- `POST: /order/cart/position` — Добавление товара в корзину _(авторизованный клиент: `CLIENT`)_
- `PUT: /order/cart/position/:id` — Изменение количества товара в корзине _(владелец: `CLIENT`)_
- `DELETE: /order/cart/position/:id` — Удаление позиции из корзины _(владелец: `CLIENT`)_
- `POST: /order/cart/checkout` — Оформление заказа: указание адреса и перевод статуса из `CART` в `NEW` _(авторизованный клиент: `CLIENT`)_
- `GET: /order` — Просмотр истории своих заказов / заказов, содержащих товары компании _(авторизованный пользователь: `CLIENT`, `COMPANY`)_
- `PATCH: /order/:id/status` — Изменение статуса заказа (`COOKING`, `DELIVERING`, `DELIVERED`, `CANCELED`) _(компания: `COMPANY`; отмена нового заказа — `CLIENT`)_

### Отзывы (`/review`)

- `GET: /company/:companyId/review` — Просмотр отзывов о компании _(все пользователи)_
- `GET: /review` — Просмотр всех отзывов _(все пользователи)_
- `POST: /company/:companyId/review` — Добавление отзыва о компании _(авторизованный клиент: `CLIENT`)_
- `PUT: /review/:id` — Редактирование своего отзыва _(автор: `CLIENT`)_
- `DELETE: /review/:id` — Удаление своего отзыва _(автор: `CLIENT`)_

## Запуск

- Удалить migrations/ и очисти базу данных
- Сгенерировать контракт из нового src/prisma/contract.prisma:

```bash
npm run contract:emit
```

- Создание таблиц

```bash
npx prisma db init
```

- Заполнение таблиц

```bash
npm run db:seed
```

- Запуск проекта

```bash
npm run start:dev
```

## Swagger

[Swagger](http://localhost:3000/api)