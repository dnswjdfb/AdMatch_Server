import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CurrentAuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from '../user/entities/user.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewsService } from './reviews.service';

@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviews: ReviewsService,
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @CurrentAuthUser() u: { userId: string },
    @Body() dto: CreateReviewDto,
  ) {
    const user = await this.users.findOne({ where: { id: Number(u.userId) } });
    if (!user) throw new NotFoundException();
    return this.reviews.create(u.userId, user.role, dto);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  async mine(@CurrentAuthUser() u: { userId: string }) {
    const user = await this.users.findOne({ where: { id: Number(u.userId) } });
    if (!user) throw new NotFoundException();
    if (user.role !== 'MODEL') {
      return [];
    }
    return this.reviews.listMine(u.userId);
  }

  @Get('model/:modelId')
  listForModel(@Param('modelId') modelId: string) {
    return this.reviews.listForModel(modelId);
  }

  @Put(':reviewId')
  @UseGuards(JwtAuthGuard)
  update(
    @CurrentAuthUser() u: { userId: string },
    @Param('reviewId') reviewId: string,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviews.update(u.userId, reviewId, dto);
  }

  @Delete(':reviewId')
  @UseGuards(JwtAuthGuard)
  remove(
    @CurrentAuthUser() u: { userId: string },
    @Param('reviewId') reviewId: string,
  ) {
    return this.reviews.remove(u.userId, reviewId);
  }
}
