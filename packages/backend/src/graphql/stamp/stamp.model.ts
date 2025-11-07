import { ObjectType, Field, Int } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import { Game } from '../game/game.model';
import { Player } from '../player/player.model';

@ObjectType()
export class Stamp {
  @Field(() => String)
  id: string;

  @Field(() => String)
  playerId: string;

  @Field(() => String)
  gameId: string;

  @Field(() => String)
  achievementType: string;

  @Field(() => String)
  value: string;

  @Field(() => String, { nullable: true })
  metadata?: string;

  @Field(() => String)
  timestamp: string;

  @Field(() => Boolean)
  verified: boolean;

  @Field(() => String, { nullable: true })
  blockHeight?: string;

  @Field(() => String, { nullable: true })
  txHash?: string;

  @Field(() => Player, { nullable: true })
  player?: Player;

  @Field(() => Game, { nullable: true })
  game?: Game;
}