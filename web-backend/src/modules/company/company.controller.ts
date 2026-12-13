import { Body, Controller, Get, Headers, Param, Put } from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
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
  @ApiSecurity('x-user-id')
  @ApiOperation({ summary: 'Редактирование профиля своей компании (COMPANY)' })
  updateProfile(
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: UpdateCompanyDto,
  ) {
    return this.companyService.updateProfile(userId, dto);
  }
}
