import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type OfferStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED';

@Entity('offers')
export class OfferEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'campaign_id' })
  campaignId: string;

  @Column({ name: 'advertiser_id' })
  advertiserId: string;

  @Column({ name: 'model_id' })
  modelId: string;

  @Column({ length: 80 })
  price: string;

  @Column({ type: 'varchar', length: 12, default: 'PENDING' })
  status: OfferStatus;

  // 누가 만든 건인지: 광고주의 제안(ADVERTISER) 또는 모델의 지원(MODEL).
  // 수락/거절은 만든 쪽이 아닌 상대방만 할 수 있다.
  @Column({ name: 'created_by', type: 'varchar', length: 12, default: 'ADVERTISER' })
  createdBy: 'ADVERTISER' | 'MODEL';

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
