import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { ModelProfileEntity } from '../profiles/entities/model-profile.entity';
import { ReviewEntity } from '../reviews/entities/review.entity';
import { ReviewsModule } from '../reviews/reviews.module';
import { User } from '../user/entities/user.entity';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [
    AuthModule,
    ReviewsModule,
    TypeOrmModule.forFeature([User, ModelProfileEntity, ReviewEntity]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
