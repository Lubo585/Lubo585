import { defineConfig } from 'vite'
import { resolve } from 'node:path'

// Dve stránky: verejná prezentácia (index.html) a CRM po prihlásení (crm.html).
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        crm: resolve(import.meta.dirname, 'crm.html'),
      },
    },
  },
})
