module.exports = {
  apps: [
    {
      name: "hamburguesa-api",
      cwd: "/home/ubuntu/mrh-api",
      script: "dist/index.js",
      exec_mode: "fork",
      instances: 1,
      env: {
        NODE_ENV: "production",
        PORT: "3000",
        DATABASE_URL: "postgresql://mrh-api:SuperPassword123@51.79.54.8:5432/mrh?schema=public",
        JWT_SECRET: "Rociomagalivazquezteamoportodalavida"
      }
    }
  ]
}

