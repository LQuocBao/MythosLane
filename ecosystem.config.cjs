module.exports = {
  apps: [
    {
      name: "mythoslane",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000 -H 127.0.0.1",
      cwd: "/var/www/mythoslane",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
        UPLOAD_DIR: "/var/www/mythoslane/uploads",
      },
    },
  ],
};
