// Optional, non-destructive initial import. Run only against an explicitly approved database.
import { readFile } from 'node:fs/promises';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
try {
  const existing = await prisma.curriculumDocument.findUnique({ where: { id: 'primary' } });
  if (existing) {
    process.stdout.write('Curriculum already exists; no changes made.\n');
  } else {
    const content = JSON.parse(await readFile(new URL('./curriculum-initial.json', import.meta.url), 'utf8'));
    await prisma.curriculumDocument.create({ data: { id: 'primary', content, published: true } });
    process.stdout.write('Initial public curriculum imported.\n');
  }
} finally {
  await prisma.$disconnect();
}
