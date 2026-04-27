-- 在「已能连上本机 PostgreSQL」的前提下执行（例如用 pgAdmin 查询工具，或 psql）。
-- 默认用超级用户 postgres 连接后再运行本脚本。
-- 与 .env 中 DATABASE_URL 一致：用户 quilt / 库 quiltshop

CREATE USER quilt WITH PASSWORD 'quilt';
CREATE DATABASE quiltshop OWNER quilt;
GRANT ALL PRIVILEGES ON DATABASE quiltshop TO quilt;
