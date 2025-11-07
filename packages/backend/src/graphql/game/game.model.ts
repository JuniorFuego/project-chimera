import { ObjectType, Field, Int } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import { Stamp } from '../stamp/stamp.model';
import { AssetSchema } from '../asset-schema/asset-schema.model';
import { Rule } from '../rule/rule.model';

@ObjectType()
export class GameMetadata {
  @Field(() => String, { nullable: true })
  name?: string;

  @Field(() => String, { nullable: true })
  description?: string;

  @Field(() => String, { nullable: true })
  website?: string;

  @Field(() => String, { nullable: true })
  logo?: string;

  @Field(() => [String], { nullable: true })
  tags?: string[];

  @Field(() => GraphQLJSON, { nullable: true })
  additional?: any;
}

@ObjectType()
export class Game {
  @Field(() => String)
  id: string;

  @Field(() => String)
  gameId: string;

  @Field(() => String)
  name: string;

  @Field(() => String)
  contractAddress: string;

  @Field(() => GameMetadata)
  metadata: GameMetadata;

  @Field(() => Boolean)
  active: boolean;

  @Field(() => [Stamp])
  stamps: Stamp[];

  @Field(() => [AssetSchema])
  assetSchemas: AssetSchema[];

  @Field(() => [Rule])
  rules: Rule[];

  @Field(() => [GameHistory])
  gameHistory: GameHistory[];

  @Field(() => Int)
  totalPlayers: number;

  @Field(() => Int)
  totalStamps: number;

  @Field(() => String)
  createdAt: string;

  @Field(() => String)
  updatedAt: string;
}

@ObjectType()
export class GameHistory {
  @Field(() => String)
  id: string;

  @Field(() => String)
  playerId: string;

  @Field(() => String)
  gameId: string;

  @Field(() => String)
  firstPlayed: string;

  @Field(() => String)
  lastPlayed: string;

  @Field(() => Int)
  totalStamps: number;

  @Field(() => Game, { nullable: true })
  game?: Game;
}