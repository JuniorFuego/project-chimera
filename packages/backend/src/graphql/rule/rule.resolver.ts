import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { CScriptRule } from '@/shared-types/src/rules';
import { RuleService } from './rule.service';

@Resolver(() => CScriptRule)
export class RuleResolver {
  constructor(private readonly ruleService: RuleService) {}

  @Query(() => [CScriptRule], { name: 'rules' })
  async findAll(): Promise<CScriptRule[]> {
    return this.ruleService.findAll();
  }

  @Query(() => CScriptRule, { name: 'rule' })
  async findOne(@Args('id') id: string): Promise<CScriptRule> {
    return this.ruleService.findOne(id);
  }

  @Mutation(() => CScriptRule)
  async createRule(@Args('input') input: CScriptRule): Promise<CScriptRule> {
    return this.ruleService.create(input);
  }

  @Mutation(() => CScriptRule)
  async updateRule(
    @Args('id') id: string,
    @Args('input') input: CScriptRule
  ): Promise<CScriptRule> {
    return this.ruleService.update(id, input);
  }

  @Mutation(() => Boolean)
  async deleteRule(@Args('id') id: string): Promise<boolean> {
    await this.ruleService.delete(id);
    return true;
  }
}