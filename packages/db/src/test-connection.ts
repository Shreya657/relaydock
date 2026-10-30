import { prisma } from "./index.js";

async function main() {
  try {
    await prisma.$connect();

    const result = await prisma.$queryRaw<
      { now: Date }[]
    >`SELECT NOW() AS now`;

    console.log("✅ Database connected successfully!");
    console.log("Database time:", result[0]?.now);
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();