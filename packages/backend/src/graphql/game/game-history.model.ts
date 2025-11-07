import { ObjectType, Field, Int } from '@nestjs/graphql';
import { Game } from './game.model';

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