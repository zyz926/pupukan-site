import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? "zyzgfh").trim();
  const adminPassword = (process.env.SEED_ADMIN_PASSWORD ?? "").trim();

  if (process.env.NODE_ENV === "production" && !adminPassword) {
    throw new Error(
      "Production seed requires SEED_ADMIN_PASSWORD; refusing to use default admin password.",
    );
  }

  const safeDefaultPassword = "ChangeMe-Local-Only-Admin-Password";
  const passwordHash = await bcrypt.hash(
    adminPassword || safeDefaultPassword,
    10,
  );

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash, role: "ADMIN", name: "管理员" },
    create: {
      email: adminEmail,
      passwordHash,
      name: "管理员",
      role: "ADMIN",
    },
  });

  const product = await prisma.product.upsert({
    where: { slug: "quilt-bed-cover" },
    update: {},
    create: {
      name: "绗缝床盖（1.5×2m）",
      slug: "quilt-bed-cover",
      description: "可定制花型，亲肤面料，支持 3D 预览。",
      basePriceCents: 129900,
      published: true,
    },
  });

  const patternDefs = [
    {
      name: "暖金菱格",
      imageUrl: "/patterns/quilt-1.svg",
      thumbUrl: "/patterns/quilt-1.svg",
      sortOrder: 0,
      priceCents: 129900,
    },
    {
      name: "雾蓝条纹",
      imageUrl: "/patterns/quilt-2.svg",
      thumbUrl: "/patterns/quilt-2.svg",
      sortOrder: 1,
      priceCents: 129900,
    },
    {
      name: "粉韵圆点",
      imageUrl: "/patterns/quilt-3.svg",
      thumbUrl: "/patterns/quilt-3.svg",
      sortOrder: 2,
      priceCents: 134900,
    },
  ];

  await prisma.sku.deleteMany({ where: { productId: product.id } });
  await prisma.pattern.deleteMany({ where: { productId: product.id } });

  for (const p of patternDefs) {
    const pattern = await prisma.pattern.create({
      data: {
        productId: product.id,
        name: p.name,
        imageUrl: p.imageUrl,
        thumbUrl: p.thumbUrl,
        sortOrder: p.sortOrder,
      },
    });
    await prisma.sku.create({
      data: {
        productId: product.id,
        patternId: pattern.id,
        priceCents: p.priceCents,
        stock: 99,
      },
    });
  }

  console.log(
    `Seed OK: 后台账号 ${adminEmail}（密码来自 SEED_ADMIN_PASSWORD；本地未设置时使用仅限开发默认密码）`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
