import { fsAllow } from "./bootstrap";
export const debugServer = (VITE_BASE_URL: string, VITE_PORT: number) => {

  return {
    port: VITE_PORT,
    host: "0.0.0.0",
    allowedHosts: [".bitlabs.test"],
    fs: {
      allow: fsAllow
    },
    proxy: {
      "/api": {
        target: VITE_BASE_URL,
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api/, "/api/")
      },
      "/storage": {
        target: VITE_BASE_URL,
        changeOrigin: true,
        rewrite: path => path.replace(/^\/storage/, "/storage/")
      },
      "/oauth2": {
        target: VITE_BASE_URL,
        changeOrigin: true,
        rewrite: path => path.replace(/^\/oauth2/, "/oauth2/")
      }
    }
  }
}