import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { toReviewDto } from '../common/mappers';
import { ModelProfileEntity } from '../profiles/entities/model-profile.entity';
import { User } from '../user/entities/user.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewEntity } from './entities/review.entity';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(ReviewEntity)
    private readonly reviews: Repository<ReviewEntity>,
    @InjectRepository(ModelProfileEntity)
    private readonly profiles: Repository<ModelProfileEntity>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  async create(authorId: string, authorRole: string, dto: CreateReviewDto) {
    if (authorRole !== 'ADVERTISER') {
      throw new ForbiddenException('Only advertisers can write reviews.');
    }

    const model = await this.users.findOne({
      where: { id: Number(dto.modelId), role: 'MODEL' },
    });
    if (!model) throw new NotFoundException('Model not found.');

    const author = await this.users.findOne({ where: { id: Number(authorId) } });
    if (!author) throw new NotFoundException('Author not found.');

    const existing = await this.reviews.findOne({
      where: { modelId: dto.modelId, authorId },
    });
    if (existing) {
      throw new ConflictException(
        'You already wrote a review for this model. Edit or delete the existing review.',
      );
    }

    const row = this.reviews.create({
      modelId: dto.modelId,
      authorId,
      authorName: author.username,
      rating: dto.rating,
      comment: dto.comment,
    });
    let saved: ReviewEntity;
    try {
      saved = await this.reviews.save(row);
    } catch (e) {
      // 위의 중복 확인과 저장 사이에 같은 요청이 먼저 들어온 경우 (동시 요청)
      // PostgreSQL unique_violation = 23505
      if ((e as { code?: string })?.code === '23505') {
        throw new ConflictException(
          'You already wrote a review for this model. Edit or delete the existing review.',
        );
      }
      throw e;
    }

    await this.recalculateModelRating(dto.modelId);

    return toReviewDto(saved);
  }

  async update(authorId: string, reviewId: string, dto: UpdateReviewDto) {
    const review = await this.reviews.findOne({ where: { id: reviewId } });
    if (!review) throw new NotFoundException('Review not found.');
    if (review.authorId !== authorId) {
      throw new ForbiddenException('You can only edit your own review.');
    }

    review.rating = dto.rating;
    review.comment = dto.comment;
    const saved = await this.reviews.save(review);

    await this.recalculateModelRating(saved.modelId);

    return toReviewDto(saved);
  }

  async remove(authorId: string, reviewId: string) {
    const review = await this.reviews.findOne({ where: { id: reviewId } });
    if (!review) throw new NotFoundException('Review not found.');
    if (review.authorId !== authorId) {
      throw new ForbiddenException('You can only delete your own review.');
    }

    const modelId = review.modelId;
    await this.reviews.remove(review);
    await this.recalculateModelRating(modelId);

    return { ok: true };
  }

  async listForModel(modelId: string) {
    const rows = await this.reviews.find({
      where: { modelId },
      order: { createdAt: 'DESC' },
    });
    return rows.map(toReviewDto);
  }

  async listMine(modelId: string) {
    return this.listForModel(modelId);
  }

  private async recalculateModelRating(modelId: string) {
    const stats = await this.reviews
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'avg')
      .addSelect('COUNT(*)', 'cnt')
      .where('r.model_id = :modelId', { modelId })
      .getRawOne<{ avg: string | null; cnt: string }>();

    const cnt = parseInt(stats?.cnt ?? '0', 10);
    const avg = cnt === 0 ? 0 : parseFloat(stats?.avg ?? '0');
    if (!Number.isFinite(avg)) {
      throw new BadRequestException();
    }

    const profile = await this.profiles.findOne({
      where: { userId: Number(modelId) },
    });
    if (!profile) return;

    profile.rating = cnt === 0 ? 0 : Math.round(avg * 10) / 10;
    profile.reviewCount = cnt;
    await this.profiles.save(profile);
  }
}
