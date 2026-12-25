import re
import sys
from pathlib import Path

ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd()
SRC = ROOT / "web-backend" / "src"

SCHEMA = r'''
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
'''

schema_path = SRC / "common" / "error-schema.ts"
schema_path.parent.mkdir(parents=True, exist_ok=True)
schema_path.write_text(SCHEMA.lstrip("\n"), encoding="utf-8")
print(f"записан: {schema_path.relative_to(ROOT)}")

pattern = re.compile(
    r"errorSchema\((\d+)\)(,\s*description:\s*)('(?:[^'\\]|\\.)*')"
)

for path in sorted((SRC / "modules").glob("*/*.controller.ts")):
    text = path.read_text(encoding="utf-8")
    result, count = pattern.subn(r"errorSchema(\1, \3)\2\3", text)
    if count:
        path.write_text(result, encoding="utf-8")
        print(f"изменён: {path.relative_to(ROOT)} ({count})")

print("готово")