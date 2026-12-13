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
  @ApiResponse({ status: 200, description: 'Список всех компаний' })
  findAll() {
    return this.companyService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Просмотр конкретной компании' })
  @ApiResponse({ status: 200, description: 'Информация о компании' })
  @ApiResponse({ status: 404, description: 'Компания не найдена' })
  findOne(@Param('id') id: string) {
    return this.companyService.findOne(id);
  }

  @Put('profile')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Редактирование профиля своей компании (COMPANY)' })
  @ApiResponse({
    status: 200,
    description: 'Профиль компании успешно обновлён',
  })
  @ApiResponse({ status: 400, description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 401,
    description: 'Неверный/просроченный токен или пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Доступ разрешён только пользователям с ролью COMPANY',
  })
  @ApiResponse({ status: 404, description: 'Профиль компании не найден' })
  updateProfile(@UserId() userId: string, @Body() dto: UpdateCompanyDto) {
    return this.companyService.updateProfile(userId, dto);
  }
}
