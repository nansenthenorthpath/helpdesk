import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../../infra/database/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';

const userFields = { id: true, email: true, name: true, role: true } as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const found = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (!found || !(await bcrypt.compare(dto.password, found.passwordHash))) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Wrong email or password',
      });
    }

    const { id, email, name, role } = found;
    const accessToken = await this.jwt.signAsync({ sub: id, role });
    return { accessToken, user: { id, email, name, role } };
  }

  me(id: string) {
    return this.prisma.user.findUniqueOrThrow({ where: { id }, select: userFields });
  }
}
