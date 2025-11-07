import { ObjectType, Field, registerEnumType } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import { Game } from '../game/game.model';

export enum ConditionType {
  ACHIEVEMENT = 'achievement',
  ASSET_TRAIT = 'asset_trait',
  STAMP_COUNT = 'stamp_count',
  GAME_HISTORY = 'game_history',
}

export enum Operator {
  EQUALS = 'equals',
  GREATER_THAN = 'greater_than',
  LESS_THAN = 'less_than',
  CONTAINS = 'contains',
  HAS_ANY = 'has_any',
}

export enum LogicalOperator {
  AND = 'and',
  OR = 'or',
}

registerEnumType(ConditionType, {
  name: 'ConditionType',
  description: 'Type of condition in a rule',
});

registerEnumType(Operator, {
  name: 'Operator',
  description: 'Comparison operator for conditions',
});

registerEnumType(LogicalOperator, {
  name: 'LogicalOperator',
  description: 'Logical operator between conditions',
});

@ObjectType()
export class Condition {
  @Field(() => ConditionType)
  conditionType: ConditionType;

  @Field(() => String)
  target: string;

  @Field(() => Operator)
  operator: Operator;

  @Field(() => String)
  value: string;

  @Field(() => String, { nullable: true })
  sourceGame?: string;

  @Field(() => LogicalOperator, { nullable: true })
  logicalOperator?: LogicalOperator;
}

@ObjectType()
export class Rule {
  @Field(() => String)
  id: string;

  @Field(() => String)
  ruleId: string;

  @Field(() => String)
  gameId: string;

  @Field(() => String)
  name: string;

  @Field(() => String)
  description: string;

  @Field(() => [Condition])
  conditions: Condition[];

  @Field(() => Boolean)
  active: boolean;

  @Field(() => String)
  createdAt: string;

  @Field(() => String)
  updatedAt: string;

  @Field(() => Game, { nullable: true })
  game?: Game;
}