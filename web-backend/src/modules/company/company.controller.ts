import { CompanyResponse } from '../../common/responses.js';
import { errorSchema } from '../../common/error-schema.js';
import { UuidPipe } from '../../common/pipes.js';
import { JwtGuard, UserId } from '../../common/jwt.guard.js';
import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UpdateCompanyDto } from './company.dto.js';
import { CompanyService } from './company.service.js';

@ApiTags('Company')
@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get()
  @ApiOperation({ summary: 'Просмотр списка компаний' })
  @ApiResponse({ status: 200, description: 'Список всех компаний', type: CompanyResponse, isArray: true })
  findAll() {
    return this.companyService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Просмотр конкретной компании' })
  @ApiResponse({ status: 200, description: 'Информация о компании', type: CompanyResponse })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })
  @ApiResponse({ status: 404, schema: errorSchema(404, 'Компания не найдена'), description: 'Компания не найдена' })
  findOne(@Param('id', UuidPipe) id: string) {
    return this.companyService.findOne(id);
  }

  @Put('profile')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Редактирование профиля своей компании (COMPANY)' })
  @ApiResponse({
    status: 200,
    description: 'Профиль компании успешно обновлён',
    type: CompanyResponse,
  })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректные данные запроса'), description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403, schema: errorSchema(403, 'Доступ разрешён только пользователям с ролью COMPANY'),
    description: 'Доступ разрешён только пользователям с ролью COMPANY',
  })
  @ApiResponse({ status: 404, schema: errorSchema(404, 'Профиль компании не найден'), description: 'Профиль компании не найден' })
  updateProfile(@UserId() userId: string, @Body() dto: UpdateCompanyDto) {
    return this.companyService.updateProfile(userId, dto);
  }
}
