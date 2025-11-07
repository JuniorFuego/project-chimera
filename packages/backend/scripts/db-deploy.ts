#!/usr/bin/env ts-node

import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function deployDatabase() {
  console.log('🚀 Starting database deployment...');

  try {
    // Check database connection
    console.log('🔍 Checking database connection...');
    await prisma.$connect();
    console.log('✅ Database connection successful');

    // Generate Prisma client
    console.log('🔧 Generating Prisma client...');
    execSync('npx prisma generate', { stdio: 'inherit' });

    // Deploy migrations
    console.log('📦 Deploying database migrations...');
    execSync('npx prisma migrate deploy', { stdio: 'inherit' });

    // Check if database is empty and needs seeding
    const gameCount = await prisma.game.count();
    const playerCount = await prisma.player.count();

    if (gameCount === 0 && playerCount === 0) {
      console.log('🌱 Database is empty, running seed script...');
      
      if (process.env.NODE_ENV === 'production') {
        console.log('⚠️ Production environment detected - skipping automatic seeding');
        console.log('💡 Run "npm run db:seed" manually if you want to add sample data');
      } else {
        execSync('npx ts-node prisma/seed.ts', { stdio: 'inherit' });
      }
    } else {
      console.log(`📊 Database already contains data (${gameCount} games, ${playerCount} players)`);
    }

    // Verify deployment
    console.log('🔍 Verifying deployment...');
    const tables = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `;
    
    console.log('📋 Database tables:', tables);

    console.log('✅ Database deployment completed successfully!');

  } catch (error) {
    console.error('❌ Database deployment failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Handle command line execution
if (require.main === module) {
  deployDatabase();
}

export { deployDatabase };