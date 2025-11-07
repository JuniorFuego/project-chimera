import { InputType, Field, ObjectType } from '@nestjs/graphql';
import { IsOptional, IsString, IsBoolean } from 'class-validator';
import { StringFilter, BooleanFilter, DateTimeFilter } from '../common/filter.dto';
import { SortOrder } from '../common/sort.dto';
import { Connection, Edge } from '../common/pagination.dto';
import { Stamp } from './stamp.model';

@InputType()
export class StampFilter {
  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  playerId?: StringFilter;

  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  gameId?: StringFilter;

  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  achievementType?: StringFilter;

  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  value?: StringFilter;

  @Field(() => BooleanFilter, { nullable: true })
  @IsOptional()
  verified?: BooleanFilter;

  @Field(() => DateTimeFilter, { nullable: true })
  @IsOptional()
  timestamp?: DateTimeFilter;

  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  txHash?: StringFilter;
}

@InputType()
export class StampSort {
  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  timestamp?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  achievementType?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  value?: SortOrder;
}

@InputType()
export class StampSearchInput {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  query?: string;

  @Field(() => StampFilter, { nullable: true })
  @IsOptional()
  filter?: StampFilter;

  @Field(() => StampSort, { nullable: true })
  @IsOptional()
  sort?: StampSort;
}

@ObjectType()
export class StampEdge extends Edge<Stamp> {
  @Field(() => Stamp)
  node: Stamp;
}

@ObjectType()
export class StampConnection extends Connection<Stamp> {
  @Field(() => [StampEdge])
  edges: StampEdge[];
}