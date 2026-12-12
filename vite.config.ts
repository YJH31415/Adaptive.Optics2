import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ plugins:[react()], base:'/Adaptive.Optics2/', build:{sourcemap:true,assetsInlineLimit:4096}, worker:{format:'es'} })