import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateReviewDto {
  @ApiProperty({ example: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  rate: number;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'Очень вкусная пицца!' })
  @IsOptional()
  @IsString()
  text?: string;
}

export class UpdateReviewDto {
  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rate?: number;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'Доставка чуть задержалась' })
  @IsOptional()
  @IsString()
  text?: string;
}
