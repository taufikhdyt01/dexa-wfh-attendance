import { existsSync } from 'node:fs';

// Imported first by every main.ts so module decorators see the values.
if (existsSync('.env')) process.loadEnvFile('.env');

export function env(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined)
    throw new Error(`Missing environment variable ${name}`);
  return value;
}

export function envInt(name: string, fallback?: number): number {
  return Number(env(name, fallback?.toString()));
}
