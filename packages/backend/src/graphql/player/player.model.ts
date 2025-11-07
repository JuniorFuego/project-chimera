import { ObjectType, Field, Int } from '@nestjs/graphql';
import { Stamp } from '../stamp/stamp.model';
import { GameHistory } from '../game/game-history.model';

@ObjectType()
export class PlayerStats {
  @Field(() => Int)
  totalAchievements: number;

  @Field(() => Int)
  gamesPlayed: number;

  @Field(() => RarityBreakdown)
  rarityBreakdown: RarityBreakdown;

  @Field(() => [CategoryBreakdown])
  categoryBreakdown: CategoryBreakdown[];

  @Field(() => String, { nullable: true })
  firstAchievement?: string;

  @Field(() => String, { nullable: true })
  lastActivity?: string;
}

@ObjectType()
export class RarityBreakdown {
  @Field(() => Int)
  common: number;

  @Field(() => Int)
  rare: number;

  @Field(() => Int)
  epic: number;

  @Field(() => Int)
  legendary: number;
}

@ObjectType()
export class CategoryBreakdown {
  @Field(() => String)
  category: string;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class Player {
  @Field(() => String)
  id: string;

  @Field(() => String)
  passportId: string;

  @Field(() => [Stamp])
  stamps: Stamp[];

  @Field(() => [GameHistory])
  gameHistory: GameHistory[];

  @Field(() => PlayerStats)
  stats: PlayerStats;

  @Field(() => String)
  createdAt: string;

  @Field(() => String)
  updatedAt: string;
}