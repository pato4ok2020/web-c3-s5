import { ApiProperty } from '@nestjs/swagger';

const ID = '3f2b8c1e-5a4d-4c8e-9b1a-7d6e2f0a1b34';
const DATE = '2026-12-19T12:28:45.113Z';
const ORDER_STATUSES = ['CART', 'NEW', 'COOKING', 'DELIVERING', 'DELIVERED', 'CANCELED'];

export class UserResponse {
  @ApiProperty({ example: ID }) id: string;
  @ApiProperty({ example: 'ivan@mail.ru' }) email: string;
  @ApiProperty({ enum: ['CLIENT', 'COMPANY'] }) role: string;
  @ApiProperty({ example: DATE }) createdAt: string;
}

export class ClientResponse {
  @ApiProperty({ example: ID }) id: string;
  @ApiProperty({ example: ID }) userId: string;
  @ApiProperty({ example: 'Иван Петров' }) name: string;
}

export class CompanyResponse {
  @ApiProperty({ example: ID }) id: string;
  @ApiProperty({ example: ID }) userId: string;
  @ApiProperty({ example: 'Пицца Рим' }) name: string;
  @ApiProperty({ type: String, nullable: true, example: 'Итальянская пицца и паста' })
  description: string | null;
  @ApiProperty({ type: String, nullable: true, example: 'https://example.com/pizza.png' })
  imageUrl: string | null;
}

export class RegisterClientResponse {
  @ApiProperty({ type: () => UserResponse }) user: UserResponse;
  @ApiProperty({ type: () => ClientResponse }) client: ClientResponse;
}

export class RegisterCompanyResponse {
  @ApiProperty({ type: () => UserResponse }) user: UserResponse;
  @ApiProperty({ type: () => CompanyResponse }) company: CompanyResponse;
}

export class LoginResponse {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }) accessToken: string;
  @ApiProperty({ example: ID }) userId: string;
  @ApiProperty({ example: 'ivan@mail.ru' }) email: string;
  @ApiProperty({ enum: ['CLIENT', 'COMPANY'] }) role: string;
}

export class ProfileDetails {
  @ApiProperty({ example: ID }) id: string;
  @ApiProperty({ example: ID }) userId: string;
  @ApiProperty({ example: 'Иван Петров' }) name: string;
  @ApiProperty({ type: String, nullable: true, required: false }) description?: string | null;
  @ApiProperty({ type: String, nullable: true, required: false }) imageUrl?: string | null;
}

export class ProfileResponse extends UserResponse {
  @ApiProperty({ type: () => ProfileDetails }) profile: ProfileDetails;
}

export class DeletedResponse {
  @ApiProperty({ example: true }) deleted: boolean;
}

export class CategoryResponse {
  @ApiProperty({ example: ID }) id: string;
  @ApiProperty({ example: 'Пицца' }) name: string;
}

export class ProductResponse {
  @ApiProperty({ example: ID }) id: string;
  @ApiProperty({ example: ID }) companyId: string;
  @ApiProperty({ example: ID }) categoryId: string;
  @ApiProperty({ example: 'Пицца Маргарита' }) name: string;
  @ApiProperty({ example: 590 }) cost: number;
  @ApiProperty({ example: 30 }) amount: number;
  @ApiProperty({ type: String, nullable: true, example: 'https://example.com/margherita.png' })
  imageUrl: string | null;
  @ApiProperty({ example: true }) isAvailable: boolean;
}

export class ProductWithCompanyResponse extends ProductResponse {
  @ApiProperty({ type: () => CompanyResponse }) company: CompanyResponse;
}

export class OrderPositionResponse {
  @ApiProperty({ example: ID }) id: string;
  @ApiProperty({ example: ID }) orderId: string;
  @ApiProperty({ example: ID }) productId: string;
  @ApiProperty({ example: 2 }) amount: number;
  @ApiProperty({ example: 450 }) cost: number;
}

export class OrderResponse {
  @ApiProperty({ example: ID }) id: string;
  @ApiProperty({ example: ID }) clientId: string;
  @ApiProperty({ enum: ORDER_STATUSES }) status: string;
  @ApiProperty({ type: String, nullable: true, example: 'K7F-29Q' }) number: string | null;
  @ApiProperty({ type: String, nullable: true, example: 'г. Москва, ул. Ленина, 10, кв. 5' })
  address: string | null;
  @ApiProperty({ example: DATE }) createdAt: string;
}

export class OrderWithPositionsResponse extends OrderResponse {
  @ApiProperty({ type: () => [OrderPositionResponse] }) positions: OrderPositionResponse[];
}

export class ReviewResponse {
  @ApiProperty({ example: ID }) id: string;
  @ApiProperty({ example: ID }) clientId: string;
  @ApiProperty({ example: ID }) companyId: string;
  @ApiProperty({ type: String, nullable: true, example: 'Привезли горячим, очень вкусно' })
  text: string | null;
  @ApiProperty({ example: 5 }) rate: number;
  @ApiProperty({ example: DATE }) createdAt: string;
}

export class ReviewWithClientResponse extends ReviewResponse {
  @ApiProperty({ type: () => ClientResponse }) client: ClientResponse;
}
