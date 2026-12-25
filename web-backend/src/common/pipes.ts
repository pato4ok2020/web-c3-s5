import { BadRequestException, ParseUUIDPipe } from '@nestjs/common';

const exceptionFactory = () =>
  new BadRequestException('Некорректный формат идентификатора');

export const UuidPipe = new ParseUUIDPipe({ exceptionFactory });
export const OptionalUuidPipe = new ParseUUIDPipe({
  exceptionFactory,
  optional: true,
});
