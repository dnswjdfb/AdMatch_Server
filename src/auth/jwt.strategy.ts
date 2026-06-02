import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { AuthUserPayload } from './current-user.decorator';
import { AppUserRole, User } from '../user/entities/user.entity';

type JwtPayload = { sub: number; username: string; role?: AppUserRole };

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET', 'admatch-dev-secret-change-me'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUserPayload> {
    if (payload.sub == null || !payload.username) {
      throw new UnauthorizedException();
    }
    const user = await this.users.findOne({ where: { id: payload.sub } });
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException();
    }
    return { userId: String(user.id), username: user.username, role: user.role };
  }
}
