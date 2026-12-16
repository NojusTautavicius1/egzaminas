import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const server = "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
  // Naršyklei viskas yra vienas adresas, todėl serveryje nereikia CORS
  server: { proxy: { "/api": server, "/uploads": server } },
});
