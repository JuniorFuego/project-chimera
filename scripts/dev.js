#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Project Chimera development servers...\n');

const services = [
  {
    name: 'Backend',
    command: 'npm',
    args: ['run', 'start:dev'],
    cwd: path.join(__dirname, '../packages/backend'),
    color: '\x1b[32m', // Green
  },
  {
    name: 'Frontend',
    command: 'npm',
    args: ['run', 'dev'],
    cwd: path.join(__dirname, '../packages/frontend'),
    color: '\x1b[34m', // Blue
  },
];

const processes = [];

function startService(service) {
  console.log(`${service.color}Starting ${service.name}...\x1b[0m`);
  
  const proc = spawn(service.command, service.args, {
    cwd: service.cwd,
    stdio: 'pipe',
  });

  proc.stdout.on('data', (data) => {
    process.stdout.write(`${service.color}[${service.name}]\x1b[0m ${data}`);
  });

  proc.stderr.on('data', (data) => {
    process.stderr.write(`${service.color}[${service.name}]\x1b[0m ${data}`);
  });

  proc.on('close', (code) => {
    console.log(`${service.color}[${service.name}] exited with code ${code}\x1b[0m`);
  });

  processes.push(proc);
  return proc;
}

// Start all services
services.forEach(startService);

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down development servers...');
  processes.forEach(proc => {
    proc.kill('SIGINT');
  });
  process.exit(0);
});

console.log('\n✅ Development servers started!');
console.log('Press Ctrl+C to stop all servers');
console.log('\nServices:');
console.log('  • Backend: http://localhost:3001');
console.log('  • Frontend: http://localhost:3000');