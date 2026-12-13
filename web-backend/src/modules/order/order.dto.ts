import { ApiProperty } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class AddCartPositionDto {
  @ApiProperty({ example: 'uuid-товара' })
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(1)
  amount: number;
}

export class UpdateCartPositionDto {
  @ApiProperty({ example: 3 })
  @IsInt()
  @Min(1)
  amount: number;
}

export class CheckoutOrderDto {
  @ApiProperty({ example: 'uuid-компании' })
  @IsUUID()
  companyId: string;

  @ApiProperty({ example: 'г. Москва, ул. Тверская, д. 1, кв. 10' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  address: string;
}

export class UpdateOrderStatusDto {
  @ApiProperty({
    enum: ['COOKING', 'DELIVERING', 'DELIVERED', 'CANCELED'],
    example: 'COOKING',
  })
  @IsIn(['COOKING', 'DELIVERING', 'DELIVERED', 'CANCELED'])
  status: 'COOKING' | 'DELIVERING' | 'DELIVERED' | 'CANCELED';
}
