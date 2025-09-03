const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const cat = await prisma.category.upsert({
    where: { slug: 'burgers' },
    update: {},
    create: { name: 'Hamburguesas', slug: 'burgers', position: 1 }
  });

  await prisma.product.upsert({
    where: { slug: 'triple-cheddar' },
    update: {},
    create: {
      name: 'Triple Cheddar',
      slug: 'triple-cheddar',
      description: 'Tres carnes smash, lluvia de cheddar.',
      priceCents: 65000,
      imageUrl: null,
      categoryId: cat.id,
      active: true
    }
  });

  await prisma.product.upsert({
    where: { slug: 'papas-clasicas' },
    update: {},
    create: {
      name: 'Papas Clásicas',
      slug: 'papas-clasicas',
      description: 'Crocantes y saladas, como deben ser.',
      priceCents: 12000,
      categoryId: cat.id,
      active: true
    }
  });

  console.log('Seed OK');
}

main().finally(async () => prisma.$disconnect());

