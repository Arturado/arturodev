const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function main() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > 512) throw new Error('Invalid input');
    chunks.push(chunk);
  }
  const parts = Buffer.concat(chunks).toString('utf8').split('\0');
  if (parts.length !== 3 || parts[2] !== '') throw new Error('Invalid input');
  const [email, password] = parts;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      password.length < 12 || password.length > 128 || /[\r\n]/.test(password)) {
    throw new Error('Invalid input');
  }

  const prisma = new PrismaClient();
  try {
    const hash = await bcrypt.hash(password, 12);
    await prisma.user.upsert({
      where: { email },
      create: { email, password: hash },
      update: { password: hash },
    });
    process.stdout.write('Administrador configurado.\n');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  process.stderr.write('No se pudo configurar el administrador. Puede repetir setup.sh.\n');
  process.exitCode = 1;
});
