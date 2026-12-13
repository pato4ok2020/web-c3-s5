import { JwtGuard, UserId } from '../../common/jwt.guard.js';
import { Body, Controller, Get, UseGuards, Param, Put } from '@nestjs/common';
import { ApiOperation, ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UpdateCompanyDto } from './company.dto.js';
import { CompanyService } from './company.service.js';

@ApiTags('Company')
@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get()
  @ApiOperation({ summary: 'Просмотр списка компаний' })
  findAll() {
    return this.companyService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Просмотр конкретной компании' })
  findOne(@Param('id') id: string) {
    return this.companyService.findOne(id);
  }

  @Put('profile')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOperation({ summary: 'Редактирование профиля своей компании (COMPANY)' })
  updateProfile(
    @UserId() userId: string,
    @Body() dto: UpdateCompanyDto,
  ) {
    return this.companyService.updateProfile(userId, dto);
  }
}
