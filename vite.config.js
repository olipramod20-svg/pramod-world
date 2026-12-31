import { defineConfig } from 'vite';
export default defineConfig({base: process.env.GITHUB_ACTIONS ? '/pramod-world/' : './',server:{host:'0.0.0.0'},build:{target:'es2022'}});
