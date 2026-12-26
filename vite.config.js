import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  base: "./",
  plugins: [vue()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/@firebase/auth/")) return "firebase-auth";
          if (id.includes("node_modules/@firebase/firestore/")) return "firebase-firestore";
          if (id.includes("node_modules/@firebase/")) return "firebase-core";
        }
      }
    }
  },
  css: {
    preprocessorOptions: {
      scss: {
        quietDeps: true,
        silenceDeprecations: ["import"]
      }
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/@firebase/auth/")) return "firebase-auth";
          if (id.includes("node_modules/@firebase/firestore/")) return "firebase-firestore";
          if (id.includes("node_modules/@firebase/")) return "firebase-core";
        }
      }
    }
  }
});
