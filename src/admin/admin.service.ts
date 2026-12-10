import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ModelProfileEntity } from '../profiles/entities/model-profile.entity';
import { avatarUrl } from '../common/mappers';
import { ReviewEntity } from '../reviews/entities/review.entity';
import { ReviewsService } from '../reviews/reviews.service';
import { User } from '../user/entities/user.entity';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(ModelProfileEntity)
    private readonly profiles: Repository<ModelProfileEntity>,
    @InjectRepository(ReviewEntity)
    private readonly reviews: Repository<ReviewEntity>,
    private readonly reviewsService: ReviewsService,
  ) {}

  async dashboard() {
    const [users, admins, models, reviews] = await Promise.all([
      this.users.count(),
      this.users.count({ where: { role: 'ADMIN' } }),
      this.profiles.count(),
      this.reviews.count(),
    ]);

    const rating = await this.reviews
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'average')
      .getRawOne<{ average: string | null }>();

    return {
      users,
      admins,
      models,
      reviews,
      averageRating: rating?.average == null ? null : Number(Number(rating.average).toFixed(2)),
    };
  }

  async findUsers() {
    const users = await this.users.find({ order: { createdAt: 'DESC' } });

    return {
      users: users.map((user) => this.toUser(user)),
    };
  }

  async updateUserRole(currentUserId: string, userId: string, dto: UpdateUserRoleDto) {
    const user = await this.findUserOrThrow(userId);

    if (currentUserId === userId && dto.role !== 'ADMIN') {
      throw new BadRequestException('You cannot remove your own admin role.');
    }

    user.role = dto.role;
    const saved = await this.users.save(user);

    // 모델로 바꾸면 모델 목록·리뷰에 필요한 프로필이 있어야 한다
    // (다른 역할로 바꿀 때 남는 프로필은 목록 쿼리가 role = 'MODEL'로 거르므로 그대로 둔다)
    if (dto.role === 'MODEL') {
      const profile = await this.profiles.findOne({ where: { userId: user.id } });
      if (!profile) {
        await this.profiles.save(
          this.profiles.create({
            userId: user.id,
            name: user.username,
            category: [],
            rating: 0,
            reviewCount: 0,
            images: [avatarUrl(user.username)],
            description: '',
          }),
        );
      }
    }

    return { user: this.toUser(saved) };
  }

  async updateUserStatus(currentUserId: string, userId: string, dto: UpdateUserStatusDto) {
    const user = await this.findUserOrThrow(userId);

    if (currentUserId === userId && dto.status !== 'ACTIVE') {
      throw new BadRequestException('You cannot suspend your own account.');
    }

    user.status = dto.status;
    const saved = await this.users.save(user);
    return { user: this.toUser(saved) };
  }

  async deleteProfile(userId: string) {
    const profile = await this.profiles.findOne({ where: { userId: Number(userId) } });
    if (!profile) {
      throw new NotFoundException('Profile not found.');
    }

    await this.profiles.remove(profile);
    return { ok: true };
  }

  async deleteReview(reviewId: string) {
    const review = await this.reviews.findOne({ where: { id: reviewId } });
    if (!review) {
      throw new NotFoundException('Review not found.');
    }

    const modelId = review.modelId;
    await this.reviews.remove(review);
    // 일반 삭제 경로와 같이 모델 평점·리뷰 수를 다시 계산
    await this.reviewsService.recalculateModelRating(modelId);
    return { ok: true };
  }

  private async findUserOrThrow(userId: string) {
    const user = await this.users.findOne({ where: { id: Number(userId) } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    return user;
  }

  private toUser(user: User) {
    return {
      id: String(user.id),
      username: user.username,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    };
  }
}
