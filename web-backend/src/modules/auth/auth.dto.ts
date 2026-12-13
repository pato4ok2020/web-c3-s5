import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'client@mail.ru' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'secret123' })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ enum: ['CLIENT', 'COMPANY'], example: 'CLIENT' })
  @IsIn(['CLIENT', 'COMPANY'])
  role: 'CLIENT' | 'COMPANY';

  @ApiProperty({ example: 'Иван Петров' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Доставка еды' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'https://example.com/logo.png' })
  @IsOptional()
  @IsUrl()
  imageUrl?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'ivan@mail.ru' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'hash_ivan' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
