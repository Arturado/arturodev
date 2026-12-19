import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Header,
  HttpCode,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from './jwt-auth.guard';

export class LoginDto {
  email: string;
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('verify')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'private, no-store')
  @HttpCode(204)
  verify(): void {}

  @Post('login')
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  login(@Body() body: { email: string; password: string }) {
    console.log(`[Auth] Intento de login para: ${body.email}`);
    return this.authService.login(body.email, body.password);
  }
}
