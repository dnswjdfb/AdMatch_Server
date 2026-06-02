import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AppUserRole } from '../user/entities/user.entity';

export type AuthUserPayload = {
  userId: string;
  username: string;
  role: AppUserRole;
};

export const CurrentAuthUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUserPayload => {
    const req = ctx.switchToHttp().getRequest<{ user: AuthUserPayload }>();
    return req.user;
  },
);
