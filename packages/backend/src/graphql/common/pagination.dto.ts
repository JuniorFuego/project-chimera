import { Field, InputType, ObjectType, Int } from '@nestjs/graphql';
import { IsOptional, IsPositive, Max, Min } from 'class-validator';

@InputType()
export class PaginationInput {
  @Field(() => Int, { nullable: true, defaultValue: 20 })
  @IsOptional()
  @IsPositive()
  @Max(100)
  first?: number = 20;

  @Field(() => String, { nullable: true })
  @IsOptional()
  after?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsPositive()
  @Max(100)
  last?: number;

  @Field(() => String, { nullable: true })
  @IsOptional()
  before?: string;
}

@ObjectType()
export class PageInfo {
  @Field(() => Boolean)
  hasNextPage: boolean;

  @Field(() => Boolean)
  hasPreviousPage: boolean;

  @Field(() => String, { nullable: true })
  startCursor?: string;

  @Field(() => String, { nullable: true })
  endCursor?: string;
}

@ObjectType()
export abstract class Connection<T> {
  @Field(() => [Object])
  edges: Edge<T>[];

  @Field(() => PageInfo)
  pageInfo: PageInfo;

  @Field(() => Int)
  totalCount: number;
}

@ObjectType()
export abstract class Edge<T> {
  @Field(() => String)
  cursor: string;

  @Field(() => Object)
  node: T;
}