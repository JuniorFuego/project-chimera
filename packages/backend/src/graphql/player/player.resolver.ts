import { Resolver, Query, Args, ResolveField, Parent } from '@nestjs/graphql';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { Player, PlayerStats } from './player.model';
import { PlayerService } from './player.service';
import { PlayerSearchInput, PlayerConnection } from './player.dto';
import { PaginationInput } from '../common/pagination.dto';
import { StampService } from '../stamp/stamp.service';
import { Stamp } from '../stamp/stamp.model';

@Resolver(() => Player)
export class PlayerResolver {
  constructor(
    private readonly playerService: PlayerService,
    private readonly stampService: StampService,
  ) {}

  @Query(() => Player, { nullable: true })
  async player(@Args('id') id: string): Promise<Player | null> {
    return this.playerService.findById(id);
  }

  @Query(() => Player, { nullable: true })
  async playerByPassport(@Args('passportId') passportId: string): Promise<Player | null> {
    return this.playerService.findByPassportId(passportId);
  }

  @Query(() => PlayerConnection)
  async players(
    @Args('pagination', { nullable: true }) pagination: PaginationInput = {},
    @Args('search', { nullable: true }) search?: PlayerSearchInput,
  ): Promise<PlayerConnection> {
    return this.playerService.findMany(pagination, search);
  }

  @Query(() => [Player])
  async searchPlayers(
    @Args('criteria') criteria: PlayerSearchInput,
  ): Promise<Player[]> {
    return this.playerService.searchPlayers(criteria);
  }

  @ResolveField(() => [Stamp])
  async stamps(
    @Parent() player: Player,
    @Args('gameId', { nullable: true }) gameId?: string,
    @Args('limit', { nullable: true }) limit?: number,
  ): Promise<Stamp[]> {
    return this.stampService.findByPlayer(player.id, gameId, limit);
  }

  @ResolveField(() => PlayerStats)
  async stats(@Parent() player: Player): Promise<PlayerStats> {
    // Stats are already calculated in the service, just return them
    return player.stats;
  }
}