import { IsIn } from 'class-validator';
import { AppUserRole } from '../../user/entities/user.entity';

export class UpdateUserRoleDto {
  @IsIn(['ADVERTISER', 'MODEL', 'ADMIN'])
  role: AppUserRole;
}
