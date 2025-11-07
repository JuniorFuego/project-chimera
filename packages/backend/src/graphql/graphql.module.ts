import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { PlayerModule } from './player/player.module';
import { GameModule } from './game/game.module';
import { StampModule } from './stamp/stamp.module';
import { RuleModule } from './rule/rule.module';
import { AssetSchemaModule } from './asset-schema/asset-schema.module';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'packages/backend/src/graphql/schema.gql'),
      sortSchema: true,
      playground: process.env.NODE_ENV === 'development',
      introspection: true,
      context: ({ req, res }) => ({ req, res }),
      formatError: (error) => {
        console.error('GraphQL Error:', error);
        return {
          message: error.message,
          code: error.extensions?.code,
          path: error.path,
        };
      },
      // Enable caching
      cache: 'bounded',
      plugins: [],
    }),
    PlayerModule,
    GameModule,
    StampModule,
    RuleModule,
    AssetSchemaModule,
  ],
})
export class ChimeraGraphQLModule {}