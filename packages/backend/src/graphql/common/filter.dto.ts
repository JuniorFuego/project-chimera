import { Field, InputType } from '@nestjs/graphql';
import { IsOptional, IsString, IsBoolean, IsDateString } from 'class-validator';

@InputType()
export class StringFilter {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  equals?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  contains?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  startsWith?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  endsWith?: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  in?: string[];

  @Field(() => [String], { nullable: true })
  @IsOptional()
  notIn?: string[];
}

@InputType()
export class BooleanFilter {
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  equals?: boolean;
}

@InputType()
export class DateTimeFilter {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsDateString()
  equals?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsDateString()
  gt?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsDateString()
  gte?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsDateString()
  lt?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsDateString()
  lte?: string;
}

@InputType()
export class IntFilter {
  @Field(() => Number, { nullable: true })
  @IsOptional()
  equals?: number;

  @Field(() => Number, { nullable: true })
  @IsOptional()
  gt?: number;

  @Field(() => Number, { nullable: true })
  @IsOptional()
  gte?: number;

  @Field(() => Number, { nullable: true })
  @IsOptional()
  lt?: number;

  @Field(() => Number, { nullable: true })
  @IsOptional()
  lte?: number;

  @Field(() => [Number], { nullable: true })
  @IsOptional()
  in?: number[];

  @Field(() => [Number], { nullable: true })
  @IsOptional()
  notIn?: number[];
}