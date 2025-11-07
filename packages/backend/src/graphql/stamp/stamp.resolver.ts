import { Resolver, Query, Args, ResolveField, Parent } from '@nestjs/graphql';
import { Stamp } from './stamp.model';
import { StampService } from './stamp.service';
import { StampSearchInput, StampConnection } from './stamp.dto';
import { PaginationInput } from '../common/pagination.dto';
import { Player } from '../player/player.model';
import { Game } from '../game/game.model';

@Resolver(() => Stamp)
export class StampResolver {
  constructor(private readonly stampService: StampService) {}

  @Query(() => Stamp, { nullable: true })
  async stamp(@Args('id') id: string): Promise<Stamp | null> {
    return this.stampService.findById(id);
  }

  @Query(() => StampConnection)
  async stamps(
    @Args('pagination', { nullable: true }) pagination: PaginationInput = {},
    @Args('search', { nullable: true }) search?: StampSearchInput,
  ): Promise<StampConnection> {
    return this.stampService.findMany(pagination, search);
  }

  @Query(() => [Stamp])
  async searchStamps(
    @Args('criteria') criteria: StampSearchInput,
  ): Promise<Stamp[]> {
    return this.stampService.searchStamps(criteria);
  }

  @Query(() => [String])
  async achievementTypes(
    @Args('gameId', { nullable: true }) gameId?: string,
  ): Promise<string[]> {
    return this.stampService.getAchievementTypes(gameId);
  }

  @Query(() => [Stamp])
  async stampsByAchievementType(
    @Args('achievementType') achievementType: string,
    @Args('gameId', { nullable: true }) gameId?: string,
    @Args('limit', { nullable: true }) limit?: number,
  ): Promise<Stamp[]> {
    return this.stampService.getStampsByAchievementType(achievementType, gameId, limit);
  }

  @Query(() => [Stamp])
  async playerStamps(
    @Args('playerId') playerId: string,
    @Args('gameId', { nullable: true }) gameId?: string,
    @Args('limit', { nullable: true }) limit?: number,
  ): Promise<Stamp[]> {
    return this.stampService.findByPlayer(playerId, gameId, limit);
  }

  @Query(() => [Stamp])
  async gameStamps(
    @Args('gameId') gameId: string,
    @Args('limit', { nullable: true }) limit?: number,
  ): Promise<Stamp[]> {
    return this.stampService.findByGame(gameId, limit);
  }
}