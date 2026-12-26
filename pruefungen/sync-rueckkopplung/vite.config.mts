import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
const mock = fileURLToPath(new URL('./mock.ts', import.meta.url));
export default defineConfig({plugins:[react()],resolve:{alias:[{find:/^firebase\/(app|auth|firestore)$/,replacement:mock}]},server:{host:'127.0.0.1',port:5188,strictPort:true}});
