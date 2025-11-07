import { InputType, Field, ObjectType } from '@nestjs/graphql';
import { IsOptional, IsString } from 'class-validator';
import { StringFilter, DateTimeFilter } from '../common/filter.dto';
import { SortOrder } from '../common/sort.dto';
import { Connection, Edge } from '../common/pagination.dto';
import { Player } from './player.model';

@InputType()
export class PlayerFilter {
  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  id?: StringFilter;

  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  passportId?: StringFilter;

  @Field(() => DateTimeFilter, { nullable: true })
  @IsOptional()
  createdAt?: DateTimeFilter;

  @Field(() => DateTimeFilter, { nullable: true })
  @IsOptional()
  updatedAt?: DateTimeFilter;
}

@InputType()
export class PlayerSort {
  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  createdAt?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  updatedAt?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  totalAchievements?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  gamesPlayed?: SortOrder;
}

@InputType()
export class PlayerSearchInput {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  query?: string;

  @Field(() => PlayerFilter, { nullable: true })
  @IsOptional()
  filter?: PlayerFilter;

  @Field(() => PlayerSort, { nullable: true })
  @IsOptional()
  sort?: PlayerSort;
}

@ObjectType()
export class PlayerEdge extends Edge<Player> {
  @Field(() => Player)
  node: Player;
}

@ObjectType()
export class PlayerConnection extends Connection<Player> {
  @Field(() => [PlayerEdge])
  edges: PlayerEdge[];
}