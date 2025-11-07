#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Project Chimera setup...\n');

const requiredFiles = [
  // Root files
  'package.json',
  'tsconfig.json',
  '.eslintrc.js',
  '.prettierrc',
  '.gitignore',
  'README.md',
  'Makefile',
  
  // Shared types
  'packages/shared-types/package.json',
  'packages/shared-types/tsconfig.json',
  'packages/shared-types/src/index.ts',
  'packages/shared-types/src/passport.ts',
  'packages/shared-types/src/assets.ts',
  'packages/shared-types/src/rules.ts',
  'packages/shared-types/src/games.ts',
  'packages/shared-types/src/contracts.ts',
  'packages/shared-types/src/errors.ts',
  
  // SDK
  'packages/sdk/package.json',
  'packages/sdk/tsconfig.json',
  'packages/sdk/src/index.ts',
  'packages/sdk/src/chimera-sdk.ts',
  'packages/sdk/src/types.ts',
  
  // Backend
  'packages/backend/package.json',
  'packages/backend/tsconfig.json',
  'packages/backend/src/main.ts',
  'packages/backend/src/app.module.ts',
  
  // Frontend
  'packages/frontend/package.json',
  'packages/frontend/tsconfig.json',
  'packages/frontend/next.config.js',
  'packages/frontend/src/app/page.tsx',
  'packages/frontend/src/app/layout.tsx',
  
  // Contracts
  'packages/contracts/Cargo.toml',
  'packages/contracts/chimera-id/Cargo.toml',
  'packages/contracts/chimera-registry/Cargo.toml',
  'packages/contracts/c-script-engine/Cargo.toml',
];

const requiredDirectories = [
  'packages',
  'packages/shared-types',
  'packages/sdk',
  'packages/backend',
  'packages/frontend',
  'packages/contracts',
  'scripts',
];

let allGood = true;

console.log('📁 Checking directories...');
for (const dir of requiredDirectories) {
  if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
    console.log(`✅ ${dir}`);
  } else {
    console.log(`❌ ${dir} (missing)`);
    allGood = false;
  }
}

console.log('\n📄 Checking files...');
for (const file of requiredFiles) {
  if (fs.existsSync(file) && fs.statSync(file).isFile()) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} (missing)`);
    allGood = false;
  }
}

console.log('\n🔧 Checking build artifacts...');
const buildArtifacts = [
  'packages/shared-types/dist',
  'packages/sdk/dist',
];

for (const artifact of buildArtifacts) {
  if (fs.existsSync(artifact)) {
    console.log(`✅ ${artifact}`);
  } else {
    console.log(`⚠️  ${artifact} (not built yet)`);
  }
}

console.log('\n📦 Checking package.json workspaces...');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  if (rootPkg.workspaces && rootPkg.workspaces.includes('packages/*')) {
    console.log('✅ Workspaces configured correctly');
  } else {
    console.log('❌ Workspaces not configured');
    allGood = false;
  }
} catch (error) {
  console.log('❌ Failed to read root package.json');
  allGood = false;
}

console.log('\n🧪 Checking test files...');
const testFiles = [
  'packages/shared-types/src/__tests__/passport.test.ts',
  'packages/sdk/src/__tests__/chimera-sdk.test.ts',
  'packages/backend/src/app.service.spec.ts',
  'packages/frontend/src/__tests__/page.test.tsx',
];

for (const testFile of testFiles) {
  if (fs.existsSync(testFile)) {
    console.log(`✅ ${testFile}`);
  } else {
    console.log(`❌ ${testFile} (missing)`);
    allGood = false;
  }
}

if (allGood) {
  console.log('\n🎉 Project setup verification passed!');
  console.log('\nYour Project Chimera monorepo is properly configured with:');
  console.log('  • Monorepo structure with workspaces');
  console.log('  • Shared TypeScript types package');
  console.log('  • TypeScript SDK package');
  console.log('  • NestJS backend service');
  console.log('  • Next.js frontend application');
  console.log('  • Rust smart contracts structure');
  console.log('  • Testing frameworks for all components');
  console.log('  • Development tooling and scripts');
} else {
  console.log('\n❌ Project setup verification failed!');
  console.log('Some required files or directories are missing.');
  process.exit(1);
}

console.log('\nNext steps:');
console.log('  1. Run `npm run setup` to install dependencies and build');
console.log('  2. Run `npm run test` to verify all tests pass');
console.log('  3. Run `npm run dev` to start development servers');
console.log('  4. Install Rust if you plan to work on smart contracts');