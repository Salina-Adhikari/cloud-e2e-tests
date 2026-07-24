// @ts-check
import { defineConfig, devices } from '@playwright/test';

import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '.env') });

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: process.env.BASE_URL,
    trace: 'on-first-retry',
  },

  projects: [
    // --- employer: safe tests only (no payments/refunds/etc.) ---
    {
      name: 'employer-safe',
      testDir: './tests/employer',
      grepInvert: /@restricted/,
      use: { ...devices['Desktop Chrome'], storageState: { cookies: [], origins: [] } },
    },
    // --- employer: restricted tests only (payments, wallet, etc.) ---
    {
      name: 'employer-restricted',
      testDir: './tests/employer',
      grep: /@restricted/,
      use: { ...devices['Desktop Chrome'], storageState: { cookies: [], origins: [] } },
    },

    // --- seeker: safe tests only ---
    {
      name: 'seeker-safe',
      testDir: './tests/seeker',
      grepInvert: /@restricted/,
      use: { ...devices['Desktop Chrome'], storageState: { cookies: [], origins: [] } },
    },
    // --- seeker: restricted tests only ---
    {
      name: 'seeker-restricted',
      testDir: './tests/seeker',
      grep: /@restricted/,
      use: { ...devices['Desktop Chrome'], storageState: { cookies: [], origins: [] } },
    },
  ],
});