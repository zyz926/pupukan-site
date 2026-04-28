module.exports = {
  apps: [
    {
      name: "pupukan-site",
      cwd: "/www/wwwroot/pupukan-site",
      script: "npm",
      args: "start",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      autorestart: true,
      max_memory_restart: "1G",
      out_file: "/www/wwwlogs/pupukan-site.out.log",
      error_file: "/www/wwwlogs/pupukan-site.err.log",
      merge_logs: true,
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
    },
  ],
};
