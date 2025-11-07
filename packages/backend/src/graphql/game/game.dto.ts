import { InputType, Field, ObjectType } from '@nestjs/graphql';
import { IsOptional, IsString, IsBoolean } from 'class-validator';
import { StringFilter, BooleanFilter, DateTimeFilter, IntFilter } from '../common/filter.dto';
import { SortOrder } from '../common/sort.dto';
import { Connection, Edge } from '../common/pagination.dto';
import { Game } from './game.model';

@InputType()
export class GameFilter {
  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  gameId?: StringFilter;

  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  name?: StringFilter;

  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  contractAddress?: StringFilter;

  @Field(() => BooleanFilter, { nullable: true })
  @IsOptional()
  active?: BooleanFilter;

  @Field(() => DateTimeFilter, { nullable: true })
  @IsOptional()
  createdAt?: DateTimeFilter;

  @Field(() => IntFilter, { nullable: true })
  @IsOptional()
  totalPlayers?: IntFilter;

  @Field(() => IntFilter, { nullable: true })
  @IsOptional()
  totalStamps?: IntFilter;
}

@InputType()
export class GameSort {
  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  name?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  createdAt?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  totalPlayers?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  totalStamps?: SortOrder;
}

@InputType()
export class GameSearchInput {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  query?: string;

  @Field(() => GameFilter, { nullable: true })
  @IsOptional()
  filter?: GameFilter;

  @Field(() => GameSort, { nullable: true })
  @IsOptional()
  sort?: GameSort;
}

@ObjectType()
export class GameEdge extends Edge<Game> {
  @Field(() => Game)
  node: Game;
}

@ObjectType()
export class GameConnection extends Connection<Game> {
  @Field(() => [GameEdge])
  edges: GameEdge[];
}