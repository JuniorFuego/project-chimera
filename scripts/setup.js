#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Project Chimera development environment...\n');

// Check if required tools are installed
function checkTool(command, name) {
    try {
        execSync(command, { stdio: 'ignore' });
        console.log(`✅ ${name} is installed`);
        return true;
    } catch (error) {
        console.log(`❌ ${name} is not installed`);
        return false;
    }
}

console.log('Checking required tools:');
const nodeInstalled = checkTool('node --version', 'Node.js');
const npmInstalled = checkTool('npm --version', 'npm');
const rustInstalled = checkTool('cargo --version', 'Rust/Cargo');

if (!nodeInstalled || !npmInstalled) {
    console.log('\n❌ Node.js and npm are required. Please install them first.');
    process.exit(1);
}

if (!rustInstalled) {
    console.log('\n⚠️  Rust is not installed. Smart contract development will not be available.');
    console.log('   Install Rust from: https://rustup.rs/');
}

console.log('\n📦 Installing dependencies...');
try {
    execSync('npm install', { stdio: 'inherit' });
    console.log('✅ Dependencies installed successfully');
} catch (error) {
    console.log('❌ Failed to install dependencies');
    process.exit(1);
}

console.log('\n🔨 Building shared types...');
try {
    execSync('npm run build -w @chimera/shared-types', { stdio: 'inherit' });
    console.log('✅ Shared types built successfully');
} catch (error) {
    console.log('❌ Failed to build shared types');
    process.exit(1);
}

console.log('\n🔨 Building SDK...');
try {
    execSync('npm run build -w @chimera/sdk', { stdio: 'inherit' });
    console.log('✅ SDK built successfully');
} catch (error) {
    console.log('❌ Failed to build SDK');
    process.exit(1);
}

console.log('\n🧪 Running tests...');
const testPackages = ['@chimera/shared-types', '@chimera/sdk', '@chimera/backend', '@chimera/frontend'];

for (const pkg of testPackages) {
    try {
        console.log(`Testing ${pkg}...`);
        execSync(`npm run test -w ${pkg}`, { stdio: 'pipe' });
        console.log(`✅ ${pkg} tests passed`);
    } catch (error) {
        console.log(`❌ ${pkg} tests failed`);
    }
}

if (rustInstalled) {
    console.log('\n🦀 Building Rust contracts...');
    try {
        execSync('cargo build', { cwd: 'packages/contracts', stdio: 'inherit' });
        console.log('✅ Rust contracts built successfully');
    } catch (error) {
        console.log('❌ Failed to build Rust contracts');
    }
}

console.log('\n🎉 Project Chimera setup complete!');
console.log('\nNext steps:');
console.log('  • Run `npm run dev` to start development servers');
console.log('  • Check the README.md for detailed documentation');
console.log('  • Review the task list in .kiro/specs/project-chimera/tasks.md');

if (!rustInstalled) {
    console.log('\n⚠️  Remember to install Rust for smart contract development');
}