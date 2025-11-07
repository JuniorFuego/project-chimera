-- CreateTable
CREATE TABLE "players" (
    "id" TEXT NOT NULL,
    "passportId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "games" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contractAddress" TEXT NOT NULL,
    "metadata" JSONB NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stamps" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "achievementType" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "metadata" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "blockHeight" BIGINT,
    "txHash" TEXT,

    CONSTRAINT "stamps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_schemas" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "assetType" TEXT NOT NULL,
    "schema" JSONB NOT NULL,
    "rarityLevels" JSONB NOT NULL,
    "categories" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "asset_schemas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rules" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "conditions" JSONB NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_history" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "firstPlayed" TIMESTAMP(3) NOT NULL,
    "lastPlayed" TIMESTAMP(3) NOT NULL,
    "totalStamps" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "game_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blockchain_events" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "blockHeight" BIGINT NOT NULL,
    "txHash" TEXT NOT NULL,
    "eventData" JSONB NOT NULL,
    "processed" BOOLEAN NOT NULL DEFAULT false,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blockchain_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_config" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_config_pkey" PRIMARY KEY ("id")
);

-- CreateUniqueIndex
CREATE UNIQUE INDEX "players_passportId_key" ON "players"("passportId");

-- CreateUniqueIndex
CREATE UNIQUE INDEX "games_gameId_key" ON "games"("gameId");

-- CreateUniqueIndex
CREATE UNIQUE INDEX "games_contractAddress_key" ON "games"("contractAddress");

-- CreateUniqueIndex
CREATE UNIQUE INDEX "asset_schemas_gameId_assetType_version_key" ON "asset_schemas"("gameId", "assetType", "version");

-- CreateUniqueIndex
CREATE UNIQUE INDEX "rules_ruleId_key" ON "rules"("ruleId");

-- CreateUniqueIndex
CREATE UNIQUE INDEX "game_history_playerId_gameId_key" ON "game_history"("playerId", "gameId");

-- CreateUniqueIndex
CREATE UNIQUE INDEX "system_config_key_key" ON "system_config"("key");

-- CreateIndex
CREATE INDEX "players_passportId_idx" ON "players"("passportId");

-- CreateIndex
CREATE INDEX "players_createdAt_idx" ON "players"("createdAt");

-- CreateIndex
CREATE INDEX "games_gameId_idx" ON "games"("gameId");

-- CreateIndex
CREATE INDEX "games_contractAddress_idx" ON "games"("contractAddress");

-- CreateIndex
CREATE INDEX "games_active_idx" ON "games"("active");

-- CreateIndex
CREATE INDEX "games_createdAt_idx" ON "games"("createdAt");

-- CreateIndex
CREATE INDEX "stamps_playerId_gameId_idx" ON "stamps"("playerId", "gameId");

-- CreateIndex
CREATE INDEX "stamps_achievementType_idx" ON "stamps"("achievementType");

-- CreateIndex
CREATE INDEX "stamps_timestamp_idx" ON "stamps"("timestamp");

-- CreateIndex
CREATE INDEX "stamps_verified_idx" ON "stamps"("verified");

-- CreateIndex
CREATE INDEX "stamps_gameId_achievementType_idx" ON "stamps"("gameId", "achievementType");

-- CreateIndex
CREATE INDEX "stamps_playerId_timestamp_idx" ON "stamps"("playerId", "timestamp");

-- CreateIndex
CREATE INDEX "asset_schemas_gameId_idx" ON "asset_schemas"("gameId");

-- CreateIndex
CREATE INDEX "asset_schemas_assetType_idx" ON "asset_schemas"("assetType");

-- CreateIndex
CREATE INDEX "asset_schemas_active_idx" ON "asset_schemas"("active");

-- CreateIndex
CREATE INDEX "asset_schemas_version_idx" ON "asset_schemas"("version");

-- CreateIndex
CREATE INDEX "rules_ruleId_idx" ON "rules"("ruleId");

-- CreateIndex
CREATE INDEX "rules_gameId_idx" ON "rules"("gameId");

-- CreateIndex
CREATE INDEX "rules_active_idx" ON "rules"("active");

-- CreateIndex
CREATE INDEX "rules_gameId_active_idx" ON "rules"("gameId", "active");

-- CreateIndex
CREATE INDEX "game_history_playerId_idx" ON "game_history"("playerId");

-- CreateIndex
CREATE INDEX "game_history_gameId_idx" ON "game_history"("gameId");

-- CreateIndex
CREATE INDEX "game_history_lastPlayed_idx" ON "game_history"("lastPlayed");

-- CreateIndex
CREATE INDEX "game_history_totalStamps_idx" ON "game_history"("totalStamps");

-- CreateIndex
CREATE INDEX "blockchain_events_eventType_idx" ON "blockchain_events"("eventType");

-- CreateIndex
CREATE INDEX "blockchain_events_blockHeight_idx" ON "blockchain_events"("blockHeight");

-- CreateIndex
CREATE INDEX "blockchain_events_processed_idx" ON "blockchain_events"("processed");

-- CreateIndex
CREATE INDEX "blockchain_events_txHash_idx" ON "blockchain_events"("txHash");

-- CreateIndex
CREATE INDEX "blockchain_events_createdAt_idx" ON "blockchain_events"("createdAt");

-- AddForeignKey
ALTER TABLE "stamps" ADD CONSTRAINT "stamps_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stamps" ADD CONSTRAINT "stamps_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("gameId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_schemas" ADD CONSTRAINT "asset_schemas_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("gameId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rules" ADD CONSTRAINT "rules_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("gameId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_history" ADD CONSTRAINT "game_history_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_history" ADD CONSTRAINT "game_history_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("gameId") ON DELETE CASCADE ON UPDATE CASCADE;