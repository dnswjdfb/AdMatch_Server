import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

@Entity('reviews')
@Unique('uq_reviews_model_author', ['modelId', 'authorId'])
export class ReviewEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'model_id' })
  modelId: string;

  @Column({ name: 'author_id' })
  authorId: string;

  @Column({ name: 'author_name', length: 100 })
  authorName: string;

  @Column({ type: 'int' })
  rating: number;

  @Column('text')
  comment: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
