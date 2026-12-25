import { LoginResponse, RegisterClientResponse, RegisterCompanyResponse } from '../../common/responses.js';
import { errorSchema } from '../../common/error-schema.js';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiExtraModels, ApiOperation, ApiResponse, ApiTags, getSchemaPath } from '@nestjs/swagger';
import { LoginDto, RegisterDto } from './auth.dto.js';
import { AuthService } from './auth.service.js';

@ApiExtraModels(RegisterClientResponse, RegisterCompanyResponse)
@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Регистрация пользователя (CLIENT или COMPANY)' })
  @ApiResponse({
    status: 201,
    description: 'Пользователь успешно зарегистрирован',
    content: {
      'application/json': {
        schema: {
          oneOf: [
            { $ref: getSchemaPath(RegisterClientResponse) },
            { $ref: getSchemaPath(RegisterCompanyResponse) },
          ],
        },
        examples: {
          client: {
            summary: 'Клиент (role: CLIENT)',
            value: {
              user: {
                id: '3f2b8c1e-5a4d-4c8e-9b1a-7d6e2f0a1b34',
                email: 'ivan@mail.ru',
                role: 'CLIENT',
                createdAt: '2026-12-19T12:28:45.113Z',
              },
              client: {
                id: '5a1c9d2e-7b3f-4e6a-8c0d-1f2e3a4b5c6d',
                userId: '3f2b8c1e-5a4d-4c8e-9b1a-7d6e2f0a1b34',
                name: 'Иван Петров',
              },
            },
          },
          company: {
            summary: 'Компания (role: COMPANY)',
            value: {
              user: {
                id: '9e8d7c6b-5a4f-4321-b0a9-8c7d6e5f4a3b',
                email: 'pizza@rome.ru',
                role: 'COMPANY',
                createdAt: '2026-12-19T12:28:45.113Z',
              },
              company: {
                id: '2b4d6f8a-1c3e-4a5b-9d7f-0e1a2b3c4d5e',
                userId: '9e8d7c6b-5a4f-4321-b0a9-8c7d6e5f4a3b',
                name: 'Пицца Рим',
                description: 'Итальянская пицца и паста',
                imageUrl: 'https://example.com/pizza.png',
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректные данные запроса'), description: 'Некорректные данные запроса' })
  @ApiResponse({
    status: 409, schema: errorSchema(409, 'Пользователь с таким email уже существует'),
    description: 'Пользователь с таким email уже существует',
  })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Авторизация пользователя' })
  @ApiResponse({
    status: 200,
    description: 'Успешная авторизация, возвращён JWT-токен',
    type: LoginResponse,
  })
  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректные данные запроса'), description: 'Некорректные данные запроса' })
  @ApiResponse({ status: 401, schema: errorSchema(401, 'Неверный email или пароль'), description: 'Неверный email или пароль' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
