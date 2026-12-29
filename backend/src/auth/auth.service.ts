import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import { sessionFingerprint } from './session-fingerprint';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const token = this.jwt.sign({
      sub: user.id,
      sv: sessionFingerprint(user.password),
    });
    return { access_token: token };
  }
}
