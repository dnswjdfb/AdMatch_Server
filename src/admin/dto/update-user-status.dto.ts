import { IsIn } from 'class-validator';
import { AppUserStatus } from '../../user/entities/user.entity';

export class UpdateUserStatusDto {
  @IsIn(['ACTIVE', 'SUSPENDED'])
  status: AppUserStatus;
}
