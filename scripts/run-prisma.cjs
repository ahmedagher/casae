#!/usr/bin/env node

require('dotenv').config();
const { execSync } = require('child_process');

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node scripts/run-prisma.cjs <prisma command> [default|test]');
  process.exit(1);
}

let target = 'default';
const lastArg = args[args.length - 1];
if (lastArg === 'default' || lastArg === 'test') {
  target = lastArg;
  args.pop();
}

if (args.length === 0) {
  console.error('No Prisma command specified.');
  process.exit(1);
}

const command = args.join(' ');
const env = { ...process.env };

if (target === 'test') {
  if (!process.env.TEST_DATABASE_URL) {
    console.error('TEST_DATABASE_URL is not set in your environment.');
    process.exit(1);
  }
  env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  console.log('Running Prisma command against TEST_DATABASE_URL...');
} else {
  console.log('Running Prisma command against default DATABASE_URL...');
}

try {
  execSync(`npx prisma ${command}`, {
    stdio: 'inherit',
    env,
  });
} catch (error) {
  process.exitCode = error.status || 1;
}

