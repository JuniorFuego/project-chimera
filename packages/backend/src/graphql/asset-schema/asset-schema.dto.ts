import { InputType, Field, ObjectType } from '@nestjs/graphql';
import { IsOptional, IsString, IsBoolean } from 'class-validator';
import { StringFilter, BooleanFilter, DateTimeFilter, IntFilter } from '../common/filter.dto';
import { SortOrder } from '../common/sort.dto';
import { Connection, Edge } from '../common/pagination.dto';
import { AssetSchema } from './asset-schema.model';

@InputType()
export class AssetSchemaFilter {
  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  gameId?: StringFilter;

  @Field(() => StringFilter, { nullable: true })
  @IsOptional()
  assetType?: StringFilter;

  @Field(() => IntFilter, { nullable: true })
  @IsOptional()
  version?: IntFilter;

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
export class AssetSchemaSort {
  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  assetType?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  version?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  createdAt?: SortOrder;

  @Field(() => SortOrder, { nullable: true })
  @IsOptional()
  updatedAt?: SortOrder;
}

@InputType()
export class AssetSchemaSearchInput {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  query?: string;

  @Field(() => AssetSchemaFilter, { nullable: true })
  @IsOptional()
  filter?: AssetSchemaFilter;

  @Field(() => AssetSchemaSort, { nullable: true })
  @IsOptional()
  sort?: AssetSchemaSort;
}

@ObjectType()
export class AssetSchemaEdge extends Edge<AssetSchema> {
  @Field(() => AssetSchema)
  node: AssetSchema;
}

@ObjectType()
export class AssetSchemaConnection extends Connection<AssetSchema> {
  @Field(() => [AssetSchemaEdge])
  edges: AssetSchemaEdge[];
}