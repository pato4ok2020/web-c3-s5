import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { JwtService } from '@nestjs/jwt';
import {
  hashPassword,
  verifyPassword,
  withoutPassword,
} from '../../common/password.js';
import { db } from '../../prisma/db.js';
import { LoginDto, RegisterDto } from './auth.dto.js';

@Injectable()
export class AuthService {
  constructor(
    @Inject('EMAIL_SERVICE') private readonly emailClient: ClientProxy,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await db.orm.public.User.where({
      email: dto.email,
    }).first();
    if (existingUser) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    const passwordHash = await hashPassword(dto.password);

    const result = await db.transaction(async (tx) => {
      const user = await tx.orm.public.User.create({
        email: dto.email,
        password: passwordHash,
        role: dto.role,
      });

      if (dto.role === 'CLIENT') {
        const client = await tx.orm.public.Client.create({
          userId: user.id,
          name: dto.name,
        });
        return { user, client };
      }

      const company = await tx.orm.public.Company.create({
        userId: user.id,
        name: dto.name,
        description: dto.description ?? null,
        imageUrl: dto.imageUrl ?? null,
      });
      return { user, company };
    });

    this.emailClient
      .emit('user_registered', {
        email: dto.email,
        name: dto.name,
        role: dto.role,
      })
      .subscribe({
        error: (error) =>
          console.error('Ошибка отправки события в RabbitMQ:', error),
      });

    return { ...result, user: withoutPassword(result.user) };
  }

  async login(dto: LoginDto) {
    const user = await db.orm.public.User.where({ email: dto.email }).first();
    if (!user || !(await verifyPassword(dto.password, user.password))) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    return {
      accessToken: await this.jwtService.signAsync({ sub: user.id }),
      userId: user.id,
      email: user.email,
      role: user.role,
    };
  }
}
