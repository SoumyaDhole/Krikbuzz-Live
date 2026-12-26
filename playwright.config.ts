import {defineConfig} from '@playwright/test'
export default defineConfig({testMatch:'client.spec.ts',workers:1})
