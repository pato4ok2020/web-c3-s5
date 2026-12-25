import { BadRequestException, ValidationError } from '@nestjs/common';

const FIELD_LABELS: Record<string, string> = {
  email: 'Email',
  password: 'Пароль',
  role: 'Роль',
  name: 'Название/имя',
  description: 'Описание',
  imageUrl: 'Ссылка на изображение',
  cost: 'Цена',
  amount: 'Количество',
  categoryId: 'Категория',
  productId: 'Товар',
  companyId: 'Компания',
  address: 'Адрес',
  rate: 'Оценка',
  text: 'Текст',
  status: 'Статус',
};

const num = (message: string) => message.match(/-?\d+/)?.[0] ?? '';

type Rule = (field: string, original: string, property: string) => string;

const RULES: Record<string, Rule> = {
  isEmail: (f) => `${f}: некорректный адрес электронной почты`,
  isNotEmpty: (f) => `${f}: не должно быть пустым`,
  isString: (f) => `${f}: должно быть строкой`,
  isInt: (f) => `${f}: должно быть целым числом`,
  isBoolean: (f) => `${f}: должно быть значением true или false`,
  isUrl: (f) => `${f}: должно быть корректной ссылкой`,
  isUuid: (f) => `${f}: некорректный идентификатор`,
  isIn: (f) => `${f}: недопустимое значение`,
  minLength: (f, o) => `${f}: не менее ${num(o)} символов`,
  maxLength: (f, o) => `${f}: не более ${num(o)} символов`,
  min: (f, o) => `${f}: не менее ${num(o)}`,
  max: (f, o) => `${f}: не более ${num(o)}`,
  whitelistValidation: (_f, _o, p) => `Поле «${p}» не допускается`,
};

const collect = (errors: ValidationError[]): string[] =>
  errors.flatMap((error) => {
    const own = Object.entries(error.constraints ?? {}).map(([key, original]) => {
      const field = FIELD_LABELS[error.property] ?? error.property;
      const rule = RULES[key];
      return rule ? rule(field, original, error.property) : `${field}: некорректное значение`;
    });
    return [...own, ...collect(error.children ?? [])];
  });

export const validationExceptionFactory = (errors: ValidationError[]) =>
  new BadRequestException(collect(errors));
