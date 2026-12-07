import relay from "vite-plugin-relay";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { msw } from "msw/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [relay, react(), msw({ mode: "worker-only" })],
});
