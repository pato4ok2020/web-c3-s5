import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';

export class UpdateCompanyDto {
  @ApiPropertyOptional({ example: 'Пицца Рим' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'Итальянская пицца на дровах' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'https://example.com/pizza.png' })
  @IsOptional()
  @IsUrl()
  imageUrl?: string;
}
