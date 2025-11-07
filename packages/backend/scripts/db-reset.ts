#!/usr/bin/env ts-node

import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';
import * as readline from 'readline';

const prisma = new PrismaClient();

async function askConfirmation(question: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y');
    });
  });
}

async function resetDatabase() {
  console.log('⚠️  Database Reset Utility');
  console.log('This will completely reset your database and all data will be lost!');

  // Safety check for production
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ Database reset is not allowed in production environment!');
    process.exit(1);
  }

  // Confirmation prompt
  const confirmed = await askConfirmation('Are you sure you want to reset the database? (yes/no): ');
  
  if (!confirmed) {
    console.log('❌ Database reset cancelled');
    process.exit(0);
  }

  try {
    console.log('🧹 Resetting database...');

    // Reset database using Prisma
    execSync('npx prisma migrate reset --force', { stdio: 'inherit' });

    // Generate client
    console.log('🔧 Generating Prisma client...');
    execSync('npx prisma generate', { stdio: 'inherit' });

    // Run seeding
    console.log('🌱 Seeding database with fresh data...');
    execSync('npx ts-node prisma/seed.ts', { stdio: 'inherit' });

    console.log('✅ Database reset completed successfully!');

  } catch (error) {
    console.error('❌ Database reset failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Handle command line execution
if (require.main === module) {
  resetDatabase();
}

export { resetDatabase };