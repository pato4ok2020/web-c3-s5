import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { CreateReviewDto, UpdateReviewDto } from './review.dto.js';
import { ReviewService } from './review.service.js';

@ApiTags('Review')
@Controller()
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Get('company/:companyId/review')
  @ApiOperation({ summary: 'Просмотр отзывов о компании' })
  findByCompany(@Param('companyId') companyId: string) {
    return this.reviewService.findByCompany(companyId);
  }

  @Get('review')
  @ApiOperation({ summary: 'Просмотр всех отзывов' })
  findAll() {
    return this.reviewService.findAll();
  }

  @Post('company/:companyId/review')
  @ApiSecurity('x-user-id')
  @ApiOperation({ summary: 'Добавление отзыва о компании (CLIENT)' })
  create(
    @Headers('x-user-id') userId: string | undefined,
    @Param('companyId') companyId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewService.create(userId, companyId, dto);
  }

  @Put('review/:id')
  @ApiSecurity('x-user-id')
  @ApiOperation({ summary: 'Редактирование своего отзыва (CLIENT)' })
  update(
    @Headers('x-user-id') userId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviewService.update(userId, id, dto);
  }

  @Delete('review/:id')
  @ApiSecurity('x-user-id')
  @ApiOperation({ summary: 'Удаление своего отзыва (CLIENT)' })
  remove(
    @Headers('x-user-id') userId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.reviewService.remove(userId, id);
  }
}
