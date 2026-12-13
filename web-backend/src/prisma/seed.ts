import { db } from './db';
import { hashPassword } from '../common/password';

async function main() {
  await db.orm.public.Review.where({}).deleteAll();
  await db.orm.public.OrderPosition.where({}).deleteAll();
  await db.orm.public.Order.where({}).deleteAll();
  await db.orm.public.Product.where({}).deleteAll();
  await db.orm.public.Category.where({}).deleteAll();
  await db.orm.public.Client.where({}).deleteAll();
  await db.orm.public.Company.where({}).deleteAll();
  await db.orm.public.User.where({}).deleteAll();

  const ivanUser = await db.orm.public.User.create({
    email: 'ivan@mail.ru',
    password: await hashPassword('hash_ivan'),
    role: 'CLIENT',
  });
  const annaUser = await db.orm.public.User.create({
    email: 'anna@mail.ru',
    password: await hashPassword('hash_anna'),
    role: 'CLIENT',
  });
  const pizzaUser = await db.orm.public.User.create({
    email: 'pizza@rome.ru',
    password: await hashPassword('hash_pizza'),
    role: 'COMPANY',
  });
  const sushiUser = await db.orm.public.User.create({
    email: 'sushi@tokyo.ru',
    password: await hashPassword('hash_sushi'),
    role: 'COMPANY',
  });

  const ivan = await db.orm.public.Client.create({
    name: 'Иван Петров',
    userId: ivanUser.id,
  });
  const anna = await db.orm.public.Client.create({
    name: 'Анна Смирнова',
    userId: annaUser.id,
  });

  const pizza = await db.orm.public.Company.create({
    name: 'Пицца Рим',
    description: 'Итальянская пицца и паста',
    imageUrl: 'https://example.com/pizza.png',
    userId: pizzaUser.id,
  });
  const sushi = await db.orm.public.Company.create({
    name: 'Суши Токио',
    description: 'Роллы, суши и супы',
    imageUrl: null,
    userId: sushiUser.id,
  });

  const pizzaCategory = await db.orm.public.Category.create({ name: 'Пицца' });
  const pastaCategory = await db.orm.public.Category.create({ name: 'Паста' });
  const rollsCategory = await db.orm.public.Category.create({ name: 'Роллы' });

  const margherita = await db.orm.public.Product.create({
    name: 'Пицца Маргарита',
    cost: 590,
    amount: 30,
    imageUrl: 'https://example.com/margherita.png',
    isAvailable: true,
    companyId: pizza.id,
    categoryId: pizzaCategory.id,
  });
  const carbonara = await db.orm.public.Product.create({
    name: 'Паста Карбонара',
    cost: 450,
    amount: 20,
    imageUrl: null,
    isAvailable: true,
    companyId: pizza.id,
    categoryId: pastaCategory.id,
  });
  const philadelphia = await db.orm.public.Product.create({
    name: 'Ролл Филадельфия',
    cost: 520,
    amount: 25,
    imageUrl: null,
    isAvailable: true,
    companyId: sushi.id,
    categoryId: rollsCategory.id,
  });

  const cartOrder = await db.orm.public.Order.create({
    status: 'CART',
    address: null,
    clientId: ivan.id,
  });
  const cookingOrder = await db.orm.public.Order.create({
    status: 'COOKING',
    number: 'K7F-29Q',
    address: 'г. Москва, ул. Ленина, 10, кв. 5',
    clientId: ivan.id,
  });
  const deliveredOrder = await db.orm.public.Order.create({
    status: 'DELIVERED',
    number: 'M4T-8XR',
    address: 'г. Казань, ул. Баумана, 5, кв. 12',
    clientId: anna.id,
  });

  await db.orm.public.OrderPosition.createAll([
    { orderId: cartOrder.id, productId: carbonara.id, amount: 2, cost: 450 },
    {
      orderId: cookingOrder.id,
      productId: margherita.id,
      amount: 1,
      cost: 590,
    },
    { orderId: cookingOrder.id, productId: carbonara.id, amount: 1, cost: 450 },
    {
      orderId: deliveredOrder.id,
      productId: philadelphia.id,
      amount: 2,
      cost: 520,
    },
  ]);

  await db.orm.public.Review.createAll([
    {
      clientId: anna.id,
      companyId: sushi.id,
      rate: 5,
      text: 'Привезли горячим, очень вкусно',
    },
    {
      clientId: ivan.id,
      companyId: pizza.id,
      rate: 4,
      text: null,
    },
  ]);

  console.log('База данных успешно заполнена');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.close());
