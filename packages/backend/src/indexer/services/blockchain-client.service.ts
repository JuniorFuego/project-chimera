import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { CosmWasmClient } from '@cosmjs/cosmwasm-stargate';
import { Tendermint37Client } from '@cosmjs/tendermint-rpc';
import WebSocket from 'ws';
import { ChimeraBlockchainEvent } from '../types';

export interface BlockchainClientConfig {
  rpcEndpoint: string;
  wsEndpoint: string;
  contracts: {
    chimeraId: string;
    chimeraRegistry: string;
    cScriptEngine: string;
  };
  startBlock?: bigint;
}

@Injectable()
export class BlockchainClientService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BlockchainClientService.name);
  private cosmWasmClient: CosmWasmClient;
  private tendermintClient: Tendermint37Client;
  private wsClient: WebSocket;
  private isConnected = false;
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 10;
  private readonly reconnectDelay = 5000; // 5 seconds

  constructor(private readonly config: BlockchainClientConfig) {}

  async onModuleInit() {
    await this.connect();
  }

  async onModuleDestroy() {
    await this.disconnect();
  }

  private async connect(): Promise<void> {
    try {
      this.logger.log('Connecting to blockchain...');
      
      // Initialize CosmWasm client
      this.cosmWasmClient = await CosmWasmClient.connect(this.config.rpcEndpoint);
      
      // Initialize Tendermint client for block queries
      this.tendermintClient = await Tendermint37Client.connect(this.config.rpcEndpoint);
      
      // Initialize WebSocket connection for real-time events
      await this.connectWebSocket();
      
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.logger.log('Successfully connected to blockchain');
    } catch (error) {
      this.logger.error('Failed to connect to blockchain:', error);
      await this.handleReconnect();
    }
  }

  private async connectWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.wsClient = new WebSocket(this.config.wsEndpoint);

      this.wsClient.on('open', () => {
        this.logger.log('WebSocket connection established');
        
        // Subscribe to new block events
        this.subscribeToNewBlocks();
        resolve();
      });

      this.wsClient.on('message', (data: Buffer) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleWebSocketMessage(message);
        } catch (error) {
          this.logger.error('Error parsing WebSocket message:', error);
        }
      });

      this.wsClient.on('error', (error) => {
        this.logger.error('WebSocket error:', error);
        reject(error);
      });

      this.wsClient.on('close', () => {
        this.logger.warn('WebSocket connection closed');
        this.isConnected = false;
        this.handleReconnect();
      });
    });
  }

  private subscribeToNewBlocks(): void {
    const subscribeMessage = {
      jsonrpc: '2.0',
      method: 'subscribe',
      id: 1,
      params: {
        query: "tm.event='NewBlock'"
      }
    };

    this.wsClient.send(JSON.stringify(subscribeMessage));
    this.logger.log('Subscribed to new block events');
  }

  private handleWebSocketMessage(message: any): void {
    if (message.result?.events) {
      // Handle new block event
      const blockHeight = BigInt(message.result.data.value.block.header.height);
      this.processNewBlock(blockHeight);
    }
  }

  private async processNewBlock(blockHeight: bigint): Promise<void> {
    try {
      this.logger.debug(`Processing new block: ${blockHeight}`);
      
      // Get block results to check for contract events
      const blockResults = await this.tendermintClient.blockResults(Number(blockHeight));
      
      if (blockResults.results) {
        for (let i = 0; i < blockResults.results.length; i++) {
          const txResult = blockResults.results[i];
          if (txResult.events) {
            const events = await this.extractChimeraEvents(txResult.events, blockHeight, i);
            for (const event of events) {
              await this.emitEvent(event);
            }
          }
        }
      }
    } catch (error) {
      this.logger.error(`Error processing block ${blockHeight}:`, error);
    }
  }

  private async extractChimeraEvents(
    events: any[], 
    blockHeight: bigint, 
    txIndex: number
  ): Promise<ChimeraBlockchainEvent[]> {
    const chimeraEvents: ChimeraBlockchainEvent[] = [];
    
    for (const event of events) {
      if (event.type === 'wasm') {
        const contractAddress = this.getAttributeValue(event.attributes, '_contract_address');
        
        // Check if this event is from one of our contracts
        if (this.isChimeraContract(contractAddress)) {
          const chimeraEvent = await this.parseChimeraEvent(event, blockHeight, txIndex);
          if (chimeraEvent) {
            chimeraEvents.push(chimeraEvent);
          }
        }
      }
    }
    
    return chimeraEvents;
  }

  private isChimeraContract(contractAddress: string): boolean {
    return Object.values(this.config.contracts).includes(contractAddress);
  }

  private async parseChimeraEvent(
    event: any, 
    blockHeight: bigint, 
    txIndex: number
  ): Promise<ChimeraBlockchainEvent | null> {
    const contractAddress = this.getAttributeValue(event.attributes, '_contract_address');
    const action = this.getAttributeValue(event.attributes, 'action');
    
    // Generate transaction hash (simplified - in real implementation, get from block data)
    const txHash = `${blockHeight}-${txIndex}`;
    
    try {
      if (contractAddress === this.config.contracts.chimeraId) {
        return this.parseChimeraIdEvent(event.attributes, blockHeight, txHash, action);
      } else if (contractAddress === this.config.contracts.chimeraRegistry) {
        return this.parseChimeraRegistryEvent(event.attributes, blockHeight, txHash, action);
      } else if (contractAddress === this.config.contracts.cScriptEngine) {
        return this.parseCScriptEngineEvent(event.attributes, blockHeight, txHash, action);
      }
    } catch (error) {
      this.logger.error('Error parsing Chimera event:', error);
    }
    
    return null;
  }

  private parseChimeraIdEvent(
    attributes: any[], 
    blockHeight: bigint, 
    txHash: string, 
    action: string
  ): ChimeraBlockchainEvent | null {
    if (action === 'add_stamp') {
      return {
        type: 'stamp_added',
        player: this.getAttributeValue(attributes, 'player'),
        game_id: this.getAttributeValue(attributes, 'game_id'),
        achievement_type: this.getAttributeValue(attributes, 'achievement_type'),
        value: this.getAttributeValue(attributes, 'value'),
        metadata: this.getAttributeValue(attributes, 'metadata'),
        timestamp: parseInt(this.getAttributeValue(attributes, 'timestamp')),
        blockHeight,
        txHash,
      };
    }
    return null;
  }

  private parseChimeraRegistryEvent(
    attributes: any[], 
    blockHeight: bigint, 
    txHash: string, 
    action: string
  ): ChimeraBlockchainEvent | null {
    if (action === 'register_game') {
      return {
        type: 'game_registered',
        game_id: this.getAttributeValue(attributes, 'game_id'),
        contract_address: this.getAttributeValue(attributes, 'contract_address'),
        metadata: JSON.parse(this.getAttributeValue(attributes, 'metadata') || '{}'),
        blockHeight,
        txHash,
      };
    } else if (action === 'register_asset_schema') {
      return {
        type: 'asset_schema_registered',
        game_id: this.getAttributeValue(attributes, 'game_id'),
        asset_type: this.getAttributeValue(attributes, 'asset_type'),
        schema: JSON.parse(this.getAttributeValue(attributes, 'schema')),
        blockHeight,
        txHash,
      };
    }
    return null;
  }

  private parseCScriptEngineEvent(
    attributes: any[], 
    blockHeight: bigint, 
    txHash: string, 
    action: string
  ): ChimeraBlockchainEvent | null {
    if (action === 'create_rule') {
      return {
        type: 'rule_created',
        rule_id: this.getAttributeValue(attributes, 'rule_id'),
        game_id: this.getAttributeValue(attributes, 'game_id'),
        conditions: JSON.parse(this.getAttributeValue(attributes, 'conditions')),
        description: this.getAttributeValue(attributes, 'description'),
        blockHeight,
        txHash,
      };
    }
    return null;
  }

  private getAttributeValue(attributes: any[], key: string): string {
    const attr = attributes.find(a => a.key === key);
    return attr ? attr.value : '';
  }

  private async emitEvent(event: ChimeraBlockchainEvent): Promise<void> {
    // This will be handled by the event processor
    this.logger.debug(`Emitting event: ${event.type}`);
    // In a real implementation, this would emit to an event bus or queue
  }

  private async handleReconnect(): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.logger.error('Max reconnection attempts reached. Giving up.');
      return;
    }

    this.reconnectAttempts++;
    this.logger.warn(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
    
    setTimeout(async () => {
      await this.connect();
    }, this.reconnectDelay);
  }

  private async disconnect(): Promise<void> {
    this.logger.log('Disconnecting from blockchain...');
    
    if (this.wsClient) {
      this.wsClient.close();
    }
    
    if (this.tendermintClient) {
      this.tendermintClient.disconnect();
    }
    
    this.isConnected = false;
    this.logger.log('Disconnected from blockchain');
  }

  // Public methods for manual queries
  async getBlock(height: number) {
    return this.tendermintClient.block(height);
  }

  async getLatestBlock() {
    return this.tendermintClient.block();
  }

  async queryContract(contractAddress: string, query: any) {
    return this.cosmWasmClient.queryContractSmart(contractAddress, query);
  }

  getConnectionStatus(): boolean {
    return this.isConnected;
  }
}