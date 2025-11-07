import { ObjectType, Field, Int, registerEnumType } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import { Game } from '../game/game.model';

export enum TraitType {
  STRING = 'string',
  NUMBER = 'number',
  BOOLEAN = 'boolean',
  ENUM = 'enum',
  ARRAY = 'array',
}

registerEnumType(TraitType, {
  name: 'TraitType',
  description: 'Type of trait in asset schema',
});

@ObjectType()
export class TraitDefinition {
  @Field(() => String)
  name: string;

  @Field(() => TraitType)
  traitType: TraitType;

  @Field(() => [String], { nullable: true })
  possibleValues?: string[];

  @Field(() => String, { nullable: true })
  description?: string;

  @Field(() => Boolean)
  universal: boolean;
}

@ObjectType()
export class AssetSchema {
  @Field(() => String)
  id: string;

  @Field(() => String)
  gameId: string;

  @Field(() => String)
  assetType: string;

  @Field(() => [TraitDefinition])
  schema: TraitDefinition[];

  @Field(() => [String])
  rarityLevels: string[];

  @Field(() => [String])
  categories: string[];

  @Field(() => Int)
  version: number;

  @Field(() => Boolean)
  active: boolean;

  @Field(() => String)
  createdAt: string;

  @Field(() => String)
  updatedAt: string;

  @Field(() => Game, { nullable: true })
  game?: Game;
}