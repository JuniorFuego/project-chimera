import { InputType, Field, ObjectType } from '@nestjs/graphql';
import { IsOptional, IsString, IsBoolean } from 'class-validator';
import { StringFilter, BooleanFilter, DateTimeFilter } from '../common/filter.dto';
import { SortOrder } from '../common/sort.dto';
import { Connection, Edge } from '../common/pagination.dto';
import { Rule } from './rule.model';

@InputType()
export class RuleFilter {
  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  ruleId?: StringFilter;

  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  gameId?: StringFilter;

  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  name?: StringFilter;

  @Field(() => BooleanFilter, { nullable: true })
  @IsOptional()
  active?: BooleanFilter;

  @Field(() => DateTimeFilter, { nullable: true })
  @IsOptional()
  createdAt?: DateTimeFilter;

  @Field(() => DateTimeFilter, { nullable: true })
  @IsOptional()
  updatedAt?: DateTimeFilter;
}

@InputType()
export class RuleSort {
  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  name?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  createdAt?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  updatedAt?: SortOrder;
}

@InputType()
export class RuleSearchInput {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  query?: string;

  @Field(() => RuleFilter, { nullable: true })
  @IsOptional()
  filter?: RuleFilter;

  @Field(() => RuleSort, { nullable: true })
  @IsOptional()
  sort?: RuleSort;
}

@InputType()
export class RuleEvaluationInput {
  @Field(() => String)
  ruleId: string;

  @Field(() => String)
  playerId: string;
}

@ObjectType()
export class RuleEvaluationResult {
  @Field(() => String)
  ruleId: string;

  @Field(() => String)
  playerId: string;

  @Field(() => Boolean)
  result: boolean;

  @Field(() => String, { nullable: true })
  error?: string;

  @Field(() => String)
  evaluatedAt: string;
}

@ObjectType()
export class RuleEdge extends Edge<Rule> {
  @Field(() => Rule)
  node: Rule;
}

@ObjectType()
export class RuleConnection extends Connection<Rule> {
  @Field(() => [RuleEdge])
  edges: RuleEdge[];
}