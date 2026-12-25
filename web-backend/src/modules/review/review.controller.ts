import { ReviewResponse, ReviewWithClientResponse } from '../../common/responses.js';
import { errorSchema } from '../../common/error-schema.js';
import { UuidPipe } from '../../common/pipes.js';
import { JwtGuard, UserId } from '../../common/jwt.guard.js';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateReviewDto, UpdateReviewDto } from './review.dto.js';
import { ReviewService } from './review.service.js';

@ApiTags('Review')
@Controller()
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Get('company/:companyId/review')
  @ApiOperation({ summary: 'Просмотр отзывов о компании' })
  @ApiResponse({ status: 200, description: 'Список отзывов о компании', type: ReviewWithClientResponse, isArray: true })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })
  findByCompany(@Param('companyId', UuidPipe) companyId: string) {
    return this.reviewService.findByCompany(companyId);
  }

  @Get('review')
  @ApiOperation({ summary: 'Просмотр всех отзывов' })
  @ApiResponse({ status: 200, description: 'Список всех отзывов', type: ReviewWithClientResponse, isArray: true })
  findAll() {
    return this.reviewService.findAll();
  }

  @Post('company/:companyId/review')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Добавление отзыва о компании (CLIENT)' })
  @ApiResponse({ status: 201, description: 'Отзыв успешно добавлен', type: ReviewResponse })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректные данные запроса'), description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403, schema: errorSchema(403, 'Доступ разрешён только пользователям с ролью CLIENT'),
    description: 'Доступ разрешён только пользователям с ролью CLIENT',
  })
  @ApiResponse({
    status: 404, schema: errorSchema(404, 'Компания или профиль клиента не найдены'),
    description: 'Компания или профиль клиента не найдены',
  })
  create(
    @UserId() userId: string,
    @Param('companyId', UuidPipe) companyId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewService.create(userId, companyId, dto);
  }

  @Put('review/:id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Редактирование своего отзыва (CLIENT)' })
  @ApiResponse({ status: 200, description: 'Отзыв успешно обновлён', type: ReviewResponse })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректные данные запроса'), description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403, schema: errorSchema(403, 'Нет прав (не CLIENT или отзыв другого клиента)'),
    description: 'Нет прав (не CLIENT или отзыв другого клиента)',
  })
  @ApiResponse({
    status: 404, schema: errorSchema(404, 'Отзыв или профиль клиента не найдены'),
    description: 'Отзыв или профиль клиента не найдены',
  })
  update(
    @UserId() userId: string,
    @Param('id', UuidPipe) id: string,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviewService.update(userId, id, dto);
  }

  @Delete('review/:id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Удаление своего отзыва (CLIENT)' })
  @ApiResponse({ status: 200, description: 'Отзыв успешно удалён', type: ReviewResponse })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403, schema: errorSchema(403, 'Нет прав (не CLIENT или отзыв другого клиента)'),
    description: 'Нет прав (не CLIENT или отзыв другого клиента)',
  })
  @ApiResponse({
    status: 404, schema: errorSchema(404, 'Отзыв или профиль клиента не найдены'),
    description: 'Отзыв или профиль клиента не найдены',
  })
  remove(@UserId() userId: string, @Param('id', UuidPipe) id: string) {
    return this.reviewService.remove(userId, id);
  }
}
