export interface ErrorTemplate {
  error: string;
  message: string;
  english: string[];
}

export const ERROR_TEMPLATES: Record<number, ErrorTemplate> = {
  400: { error: 'Некорректный запрос', message: 'Запрос содержит некорректные данные', english: ['Bad Request'] },
  401: { error: 'Не авторизован', message: 'Необходимо войти в систему', english: ['Unauthorized'] },
  403: { error: 'Доступ запрещён', message: 'У вас нет прав для этого действия', english: ['Forbidden', 'Forbidden resource'] },
  404: { error: 'Не найдено', message: 'Запрашиваемый ресурс не найден', english: ['Not Found'] },
  405: { error: 'Метод не разрешён', message: 'Этот метод не поддерживается для данного адреса', english: ['Method Not Allowed'] },
  409: { error: 'Конфликт', message: 'Операция конфликтует с текущим состоянием данных', english: ['Conflict'] },
  413: { error: 'Слишком большой запрос', message: 'Размер запроса превышает допустимый', english: ['Payload Too Large'] },
  415: { error: 'Неподдерживаемый тип данных', message: 'Формат данных запроса не поддерживается', english: ['Unsupported Media Type'] },
  422: { error: 'Не удалось обработать данные', message: 'Данные не прошли проверку', english: ['Unprocessable Entity'] },
  429: { error: 'Слишком много запросов', message: 'Повторите попытку позже', english: ['Too Many Requests'] },
  500: { error: 'Внутренняя ошибка сервера', message: 'Что-то пошло не так. Попробуйте позже', english: ['Internal Server Error', 'Internal server error'] },
  502: { error: 'Ошибка шлюза', message: 'Сервис временно недоступен', english: ['Bad Gateway'] },
  503: { error: 'Сервис недоступен', message: 'Сервис временно недоступен. Попробуйте позже', english: ['Service Unavailable'] },
};

const FALLBACK_4XX: ErrorTemplate = {
  error: 'Ошибка запроса',
  message: 'Не удалось обработать запрос',
  english: [],
};

export const getErrorTemplate = (status: number): ErrorTemplate =>
  ERROR_TEMPLATES[status] ?? (status >= 500 ? ERROR_TEMPLATES[500] : FALLBACK_4XX);

export const DB_ERRORS: Record<string, { status: number; message: string }> = {
  '22P02': { status: 400, message: 'Некорректный формат идентификатора' },
  '23505': { status: 409, message: 'Такая запись уже существует' },
  '23503': { status: 409, message: 'Операция невозможна: есть связанные данные' },
};
