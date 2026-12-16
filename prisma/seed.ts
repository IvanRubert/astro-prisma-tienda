import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/auth";

async function main() {
  console.log("Sembrando base de datos Fauna Studio...");

  await prisma.user.upsert({
    where: { email: "admin@fauna.es" },
    update: {},
    create: {
      email: "admin@fauna.es",
      name: "Laura Vega",
      password: hashPassword("admin123"),
      role: "ROLE_ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "cliente@fauna.es" },
    update: {},
    create: {
      email: "cliente@fauna.es",
      name: "Carlos Mendoza",
      password: hashPassword("cliente123"),
      role: "ROLE_USER",
    },
  });

  const categoriesData = [
    {
      name: "Nutrición Natural",
      slug: "nutricion-natural",
      description: "Recetas horneadas a baja temperatura y snacks 100% naturales.",
    },
    {
      name: "Accesorios y Paseo",
      slug: "accesorios-paseo",
      description: "Arneses ergonómicos, correas artesanales y equipamiento diario.",
    },
    {
      name: "Descanso y Hogar",
      slug: "descanso-hogar",
      description: "Camas ortopédicas, rascadores de madera noble y comederos.",
    },
    {
      name: "Higiene y Bienestar",
      slug: "higiene-bienestar",
      description: "Cosmética botánica suave respetuosa con su piel y pelaje.",
    },
  ];

  const categories: Record<string, number> = {};
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: cat,
    });
    categories[cat.slug] = record.id;
  }

  const existingProducts = await prisma.product.count();
  if (existingProducts === 0) {
    await prisma.product.createMany({
      data: [
        {
          name: "Pienso Holístico Salmón y Avena",
          description:
            "Alimento completo sin cereales refinados, rico en Omega-3, salmón fresco del Atlántico y prebióticos naturales para una digestión ligera y pelaje brillante.",
          price: 34.9,
          photo: "/images/prod-1.svg",
          stock: 24,
          featured: true,
          categoryId: categories["nutricion-natural"],
        },
        {
          name: "Arnés Ergonómico Bosque",
          description:
            "Diseño antitirones en forma de Y que libera los hombros. Tejido transpirable en verde bosque con hebillas de aluminio ligero.",
          price: 28.5,
          photo: "/images/prod-2.svg",
          stock: 18,
          featured: true,
          categoryId: categories["accesorios-paseo"],
        },
        {
          name: "Cama Nido Lino Orgánico",
          description:
            "Colchón viscoelástico desenfundable con tejido de lino lavado a la piedra. Bordes mullidos para un descanso profundo y reparador.",
          price: 64.0,
          photo: "/images/prod-3.svg",
          stock: 10,
          featured: true,
          categoryId: categories["descanso-hogar"],
        },
        {
          name: "Champú Botánico de Caléndula",
          description:
            "Fórmula vegana con pH equilibrado, extracto de caléndula, manzanilla y avena coloidal para calmar pieles sensibles.",
          price: 16.9,
          photo: "/images/prod-4.svg",
          stock: 35,
          featured: true,
          categoryId: categories["higiene-bienestar"],
        },
        {
          name: "Snacks Liofilizados de Pato",
          description:
            "Premios monodosis de carne de pato deshidratada en frío para conservar todo su sabor y nutrientes. Ideales para adiestramiento.",
          price: 11.5,
          photo: "/images/prod-5.svg",
          stock: 40,
          featured: false,
          categoryId: categories["nutricion-natural"],
        },
        {
          name: "Rascador Torre de Sisal y Roble",
          description:
            "Estructura estable de madera de roble macizo con cuerda de sisal natural y plataforma acolchada lavable para gatos.",
          price: 79.0,
          photo: "/images/prod-6.svg",
          stock: 8,
          featured: false,
          categoryId: categories["descanso-hogar"],
        },
        {
          name: "Correa Trenzada Algodón Terracota",
          description:
            "Correa de 2 metros tejida a mano en algodón orgánico con mosquetón de latón resistente y empuñadura suave.",
          price: 22.0,
          photo: "/images/prod-7.svg",
          stock: 22,
          featured: false,
          categoryId: categories["accesorios-paseo"],
        },
        {
          name: "Fuente Cerámica Agua Fresca",
          description:
            "Bebedero silencioso de cerámica esmaltada con filtro de carbón activo que mantiene el agua oxigenada todo el día.",
          price: 42.5,
          photo: "/images/prod-8.svg",
          stock: 14,
          featured: false,
          categoryId: categories["higiene-bienestar"],
        },
      ],
    });
  }

  const existingTeam = await prisma.team.count();
  if (existingTeam === 0) {
    await prisma.team.createMany({
      data: [
        {
          name: "Dra. Marina Soler",
          designation: "Veterinaria Nutricionista",
          photo: "/images/team-1.svg",
          bio: "Especialista en nutrición clínica y dietas naturales para perros y gatos con sensibilidad digestiva.",
          twitter: "https://twitter.com",
          linkedin: "https://linkedin.com",
        },
        {
          name: "Hugo Navarro",
          designation: "Etólogo y Adiestrador",
          photo: "/images/team-2.svg",
          bio: "Más de 10 años acompañando a familias con educación canina amable y gestión del estrés.",
          twitter: "https://twitter.com",
          linkedin: "https://linkedin.com",
        },
        {
          name: "Clara Estévez",
          designation: "Estilista Canina y Felina",
          photo: "/images/team-3.svg",
          bio: "Experta en dermocosmética botánica, corte a tijera y sesiones sin jaulas ni secadores agresivos.",
          facebook: "https://facebook.com",
          linkedin: "https://linkedin.com",
        },
        {
          name: "Mateo Ríos",
          designation: "Especialista en Bienestar",
          photo: "/images/team-4.svg",
          bio: "Coordinador de alojamiento boutique, enriquecimiento ambiental y paseos en grupo reducido.",
          twitter: "https://twitter.com",
          facebook: "https://facebook.com",
        },
      ],
    });
  }

  const existingServices = await prisma.service.count();
  if (existingServices === 0) {
    await prisma.service.createMany({
      data: [
        {
          title: "Alojamiento Boutique",
          description:
            "Estancias tranquilas sin jaulas, con luz natural, música relajante y seguimiento diario por foto.",
          icon: "home",
          priceLabel: "Desde 28 €/noche",
        },
        {
          title: "Nutrición a Medida",
          description:
            "Planes de alimentación natural y dietas holísticas supervisadas según edad, raza y sensibilidad.",
          icon: "bowl",
          priceLabel: "Consulta gratuita",
        },
        {
          title: "Peluquería Botánica",
          description:
            "Baños terapéuticos con cosmética vegana, corte a tijera, stripping y cuidado de almohadillas.",
          icon: "scissors",
          priceLabel: "Desde 32 €",
        },
        {
          title: "Adiestramiento Positivo",
          description:
            "Sesiones individuales y socialización respetuosa para fortalecer el vínculo con tu compañero.",
          icon: "award",
          priceLabel: "Desde 40 €/sesión",
        },
        {
          title: "Paseos y Ejercicio",
          description:
            "Rutas activas en grupos reducidos por parques y senderos seguros con monitoreo constante.",
          icon: "compass",
          priceLabel: "Desde 15 €/paseo",
        },
        {
          title: "Cuidado Veterinario",
          description:
            "Revisiones preventivas, desparasitación, vacunas y chequeos de bienestar en ambiente calmado.",
          icon: "heart",
          priceLabel: "Cita previa",
        },
      ],
    });
  }

  console.log("Seed completado con éxito.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
