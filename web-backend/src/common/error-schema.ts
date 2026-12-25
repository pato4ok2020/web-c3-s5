const EXAMPLES: Record<number, { error: string; message: string }> = {
  400: { error: 'Некорректный запрос', message: 'Некорректный формат идентификатора' },
  401: { error: 'Не авторизован', message: 'Необходимо войти в систему' },
  403: { error: 'Доступ запрещён', message: 'У вас нет прав для этого действия' },
  404: { error: 'Не найдено', message: 'Запрашиваемый ресурс не найден' },
  409: { error: 'Конфликт', message: 'Операция конфликтует с текущим состоянием данных' },
  500: { error: 'Внутренняя ошибка сервера', message: 'Что-то пошло не так. Попробуйте позже' },
};

export const errorSchema = (status: number, message?: string) => {
  const example = EXAMPLES[status] ?? EXAMPLES[500];
  return {
    type: 'object' as const,
    properties: {
      statusCode: { type: 'number' as const, example: status },
      error: { type: 'string' as const, example: example.error },
      message: {
        oneOf: [
          { type: 'string' as const },
          { type: 'array' as const, items: { type: 'string' as const } },
        ],
        example: message ?? example.message,
      },
      timestamp: { type: 'string' as const, example: '2026-12-19T12:28:45.113Z' },
      path: { type: 'string' as const, example: '/company/abc' },
    },
  };
};
