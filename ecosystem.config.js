module.exports = {
  apps: [
    {
      name: "hamburguesa-api",
      cwd: "/home/ubuntu/mrh-api",
      script: "dist/index.js",
      exec_mode: "fork",           // simple y estable por ahora
      instances: 1,
      env: {
        NODE_ENV: "production",
        PORT: "3000"               // coincide con tu config.ts y Nginx
      }
    }
  ]
}

