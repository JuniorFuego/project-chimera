import { Resolver, Query, Args, ResolveField, Parent } from '@nestjs/graphql';
import { Game } from './game.model';
import { GameService } from './game.service';
import { GameSearchInput, GameConnection } from './game.dto';
import { PaginationInput } from '../common/pagination.dto';
import { StampService } from '../stamp/stamp.service';
import { AssetSchemaService } from '../asset-schema/asset-schema.service';
import { RuleService } from '../rule/rule.service';
import { Stamp } from '../stamp/stamp.model';
import { AssetSchema } from '../asset-schema/asset-schema.model';
import { Rule } from '../rule/rule.model';

@Resolver(() => Game)
export class GameResolver {
  constructor(
    private readonly gameService: GameService,
    private readonly stampService: StampService,
    private readonly assetSchemaService: AssetSchemaService,
    private readonly ruleService: RuleService,
  ) {}

  @Query(() => Game, { nullable: true })
  async game(@Args('id') id: string): Promise<Game | null> {
    return this.gameService.findById(id);
  }

  @Query(() => Game, { nullable: true })
  async gameByGameId(@Args('gameId') gameId: string): Promise<Game | null> {
    return this.gameService.findByGameId(gameId);
  }

  @Query(() => GameConnection)
  async games(
    @Args('pagination', { nullable: true }) pagination: PaginationInput = {},
    @Args('search', { nullable: true }) search?: GameSearchInput,
  ): Promise<GameConnection> {
    return this.gameService.findMany(pagination, search);
  }

  @Query(() => [Game])
  async searchGames(
    @Args('criteria') criteria: GameSearchInput,
  ): Promise<Game[]> {
    return this.gameService.searchGames(criteria);
  }

  @ResolveField(() => [Stamp])
  async stamps(
    @Parent() game: Game,
    @Args('limit', { nullable: true }) limit?: number,
  ): Promise<Stamp[]> {
    return this.stampService.findByGame(game.gameId, limit);
  }

  @ResolveField(() => [AssetSchema])
  async assetSchemas(
    @Parent() game: Game,
    @Args('assetType', { nullable: true }) assetType?: string,
  ): Promise<AssetSchema[]> {
    return this.assetSchemaService.findByGame(game.gameId, assetType);
  }

  @ResolveField(() => [Rule])
  async rules(
    @Parent() game: Game,
    @Args('active', { nullable: true }) active?: boolean,
  ): Promise<Rule[]> {
    return this.ruleService.findByGame(game.gameId, active);
  }
}