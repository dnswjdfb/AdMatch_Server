import { Body, Controller, Delete, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import { AuthUserPayload, CurrentAuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminService } from './admin.service';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('dashboard')
  dashboard() {
    return this.admin.dashboard();
  }

  @Get('users')
  findUsers() {
    return this.admin.findUsers();
  }

  @Patch('users/:userId/role')
  updateUserRole(
    @CurrentAuthUser() user: AuthUserPayload,
    @Param('userId') userId: string,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.admin.updateUserRole(user.userId, userId, dto);
  }

  @Patch('users/:userId/status')
  updateUserStatus(
    @CurrentAuthUser() user: AuthUserPayload,
    @Param('userId') userId: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.admin.updateUserStatus(user.userId, userId, dto);
  }

  @Delete('profiles/:userId')
  deleteProfile(@Param('userId') userId: string) {
    return this.admin.deleteProfile(userId);
  }

  @Delete('reviews/:reviewId')
  deleteReview(@Param('reviewId') reviewId: string) {
    return this.admin.deleteReview(reviewId);
  }
}
