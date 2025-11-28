import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Swiss street names and addresses
const streetNames = [
  'Bahnhofstrasse', 'Limmatstrasse', 'Seestrasse', 'Zürichstrasse', 'Hauptstrasse',
  'Bahnhofplatz', 'Seefeldstrasse', 'Mühlenstrasse', 'Dufourstrasse', 'Rämistrasse',
  'Langstrasse', 'Badenerstrasse', 'Albisstrasse', 'Sihlstrasse', 'Werdstrasse',
  'Bleicherweg', 'Münsterhof', 'Paradeplatz', 'Bellevue', 'Stadelhofen',
  'Oerlikonstrasse', 'Schaffhauserstrasse', 'Milchbuckstrasse', 'Glattalstrasse', 'Wallisellenstrasse',
  'Usterstrasse', 'Dübendorfstrasse', 'Winterthurstrasse', 'Schwyzstrasse', 'Luzernstrasse',
  'Bernstrasse', 'Baselstrasse', 'Genfstrasse', 'Lausannestrasse', 'St. Gallenstrasse',
  'Thurgauerstrasse', 'Aargauerstrasse', 'Solothurnstrasse', 'Freiburgstrasse', 'Neuenburgstrasse',
  'Bielstrasse', 'Schaffhauserstrasse', 'Appenzellerstrasse', 'Graubündenstrasse', 'Valaisstrasse',
  'Tessinstrasse', 'Jurastrasse', 'Vaudstrasse', 'Genèvestrasse', 'Zugstrasse',
];

const cities = [
  'Zürich', 'Bern', 'Basel', 'Genf', 'Lausanne', 'Winterthur', 'St. Gallen',
  'Luzern', 'Biel', 'Thun', 'Köniz', 'La Chaux-de-Fonds', 'Schaffhausen',
  'Fribourg', 'Chur', 'Neuchâtel', 'Vernier', 'Uster', 'Sitten', 'Lancy',
  'Emmen', 'Kriens', 'Rapperswil-Jona', 'Dübendorf', 'Montreux', 'Zug',
  'Frauenfeld', 'Wil', 'Wetzikon', 'Baden', 'Allschwil', 'Dietikon', 'Carouge',
];

// Swiss first names
const firstNames = [
  'Anna', 'Hans', 'Maria', 'Thomas', 'Sarah', 'Michael', 'Julia', 'Peter',
  'Lisa', 'Andreas', 'Nicole', 'Markus', 'Sandra', 'Daniel', 'Claudia', 'Stefan',
  'Sabrina', 'Christian', 'Melanie', 'Martin', 'Nadine', 'David', 'Jessica', 'Simon',
  'Laura', 'Tobias', 'Vanessa', 'Florian', 'Jennifer', 'Sebastian', 'Kathrin', 'Raphael',
  'Stephanie', 'Lukas', 'Nina', 'Jan', 'Caroline', 'Fabian', 'Michelle', 'Philipp',
  'Patricia', 'Alexander', 'Sylvia', 'Benjamin', 'Tanja', 'Matthias', 'Andrea', 'Nicolas',
  'Monika', 'Oliver', 'Christina', 'Dominik', 'Stefanie', 'Marco', 'Karin', 'Timo',
];

// Swiss last names
const lastNames = [
  'Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker',
  'Schulz', 'Hoffmann', 'Schäfer', 'Koch', 'Bauer', 'Richter', 'Klein', 'Wolf',
  'Schröder', 'Neumann', 'Schwarz', 'Zimmermann', 'Braun', 'Krüger', 'Hofmann', 'Hartmann',
  'Lange', 'Schmitt', 'Werner', 'Schmitz', 'Krause', 'Meier', 'Lehmann', 'Schmid',
  'Schulze', 'Maier', 'Köhler', 'Herrmann', 'König', 'Walter', 'Mayer', 'Huber',
  'Kaiser', 'Fuchs', 'Peters', 'Lang', 'Scholz', 'Möller', 'Weiß', 'Jung',
  'Hahn', 'Schubert', 'Vogel', 'Friedrich', 'Keller', 'Günther', 'Berger', 'Winkler',
];

// Ticket titles
const ticketTitles = [
  'Leaking faucet', 'Broken heating', 'Window lock issue', 'Electrical outlet not working',
  'Water pressure low', 'Door handle loose', 'Light fixture broken', 'Toilet not flushing',
  'Shower drain clogged', 'Kitchen sink leaking', 'Balcony door stuck', 'Intercom not working',
  'Elevator making noise', 'Parking gate broken', 'Mailbox lock broken', 'Garbage chute blocked',
  'Radiator not heating', 'Air conditioning not working', 'Smoke detector beeping', 'Key card not working',
  'WiFi connection issues', 'Water heater not working', 'Washing machine broken', 'Dryer not working',
  'Oven not heating', 'Refrigerator not cooling', 'Dishwasher leaking', 'Garbage disposal broken',
  'Ceiling fan not working', 'Blinds not opening', 'Window won\'t close', 'Door lock jammed',
  'Water leak in ceiling', 'Mold in bathroom', 'Pest infestation', 'Noise from neighbors',
  'Parking space issue', 'Bike storage access', 'Package delivery issue', 'Building entrance code',
];

// Ticket descriptions
const ticketDescriptions = [
  'The issue has been ongoing for several days and needs immediate attention.',
  'This problem started recently and is affecting daily use.',
  'The issue is urgent and requires prompt maintenance.',
  'This has been reported multiple times and needs to be fixed.',
  'The problem is getting worse over time.',
  'This is a safety concern that should be addressed quickly.',
  'The issue is causing inconvenience to daily activities.',
  'This problem needs professional maintenance.',
  'The issue is affecting multiple units in the building.',
  'This requires immediate attention to prevent further damage.',
];

// Ticket statuses
const statuses = ['open', 'in_progress', 'resolved'] as const;

function getRandomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getRandomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

async function main() {
  console.log('🌱 Seeding database with large dataset...');

  // Clear existing data (optional - comment out if you want to keep existing data)
  console.log('🗑️  Clearing existing data...');
  await prisma.message.deleteMany();
  await prisma.statusHistory.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.tenantUnit.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.property.deleteMany();

  // Create Property Manager user from environment variables
  const adminEmail = process.env.DEMO_ADMIN_EMAIL || 'admin@casae.demo';
  const adminPassword = process.env.DEMO_ADMIN_PASS || 'demo123';

  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  const user = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      password: hashedPassword,
      role: 'PROPERTY_MANAGER',
      name: 'Ahmed Dagher',
    },
    create: {
      email: adminEmail,
      name: 'Ahmed Dagher',
      password: hashedPassword,
      role: 'PROPERTY_MANAGER',
    },
  });

  console.log(`✅ Created/Updated user: ${user.email} (${user.role})`);
  console.log(`   Login credentials: ${adminEmail} / ${adminPassword}`);

  // Create many properties (24 properties)
  console.log('🏢 Creating 24 properties...');
  const properties = [];
  for (let i = 0; i < 24; i++) {
    const streetNumber = getRandomInt(1, 200);
    const streetName = getRandomElement(streetNames);
    const city = getRandomElement(cities);
    const postalCode = getRandomInt(1000, 9999);
    
    const property = await prisma.property.create({
      data: {
        name: `${streetName} ${streetNumber}`,
        address: `${streetName} ${streetNumber}, ${postalCode} ${city}, Switzerland`,
        units: {
          create: Array.from({ length: getRandomInt(3, 8) }, (_, j) => ({
            unitNumber: `${getRandomInt(1, 10)}${String.fromCharCode(65 + j)}`, // 1A, 1B, 2C, etc.
            door_access_code: String(getRandomInt(1000, 9999)), // SENSITIVE
          })),
        },
      },
      include: {
        units: true,
      },
    });
    properties.push(property);
  }

  console.log(`✅ Created ${properties.length} properties with ${properties.reduce((sum, p) => sum + p.units.length, 0)} total units`);

  // Create many tenants (proportional to reduced property count)
  console.log('👥 Creating 100 tenants...');
  const tenants = [];
  for (let i = 0; i < 100; i++) {
    const firstName = getRandomElement(firstNames);
    const lastName = getRandomElement(lastNames);
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`;
    
    const tenant = await prisma.tenant.create({
      data: {
        name: `${firstName} ${lastName}`,
        email: email,
        personal_phone: `+41 79 ${getRandomInt(100, 999)} ${getRandomInt(10, 99)} ${getRandomInt(10, 99)}`, // SENSITIVE
        salary_chf: getRandomInt(60000, 150000), // SENSITIVE
      },
    });
    tenants.push(tenant);
  }

  console.log(`✅ Created ${tenants.length} tenants`);

  // Create tenant-unit relationships (assign tenants to units)
  console.log('🔗 Creating tenant-unit relationships...');
  const allUnits = properties.flatMap(p => p.units);
  let tenantUnitCount = 0;

  for (const unit of allUnits) {
    // Each unit gets 1-3 tenants
    const numTenants = getRandomInt(1, 3);
    const selectedTenants = [];
    
    for (let i = 0; i < numTenants; i++) {
      const tenant = getRandomElement(tenants);
      // Avoid duplicate tenants in same unit
      if (!selectedTenants.includes(tenant.id)) {
        selectedTenants.push(tenant.id);
        await prisma.tenantUnit.create({
          data: {
            tenantId: tenant.id,
            unitId: unit.id,
            isActive: true,
            movedIn: getRandomDate(new Date(2020, 0, 1), new Date()),
          },
        });
        tenantUnitCount++;
      }
    }
  }

  console.log(`✅ Created ${tenantUnitCount} tenant-unit relationships`);

  // Create many tickets (max 500 tickets)
  console.log('🎫 Creating 500 tickets...');
  const statusDistribution = { open: 0.4, in_progress: 0.3, resolved: 0.3 };
  let ticketCount = 0;

  for (let i = 0; i < 500; i++) {
    const unit = getRandomElement(allUnits);
    
    // Get active tenants for this unit
    const activeTenantUnits = await prisma.tenantUnit.findMany({
      where: {
        unitId: unit.id,
        isActive: true,
        movedOut: null,
      },
    });

    if (activeTenantUnits.length === 0) continue;

    const tenantUnit = getRandomElement(activeTenantUnits);
    const tenant = tenants.find(t => t.id === tenantUnit.tenantId);
    if (!tenant) continue;

    // Determine status based on distribution
    const rand = Math.random();
    let status: typeof statuses[number];
    if (rand < statusDistribution.open) {
      status = 'open';
    } else if (rand < statusDistribution.open + statusDistribution.in_progress) {
      status = 'in_progress';
    } else {
      status = 'resolved';
    }

    // Create ticket with random date in the past 6 months (not after NOW)
    const now = new Date();
    const createdAt = getRandomDate(
      new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000), // 6 months ago
      now
    );

    // Random critical level distribution: 40% low, 40% medium, 20% high
    const criticalLevelRand = Math.random();
    let criticalLevel: 'low' | 'medium' | 'high';
    if (criticalLevelRand < 0.4) {
      criticalLevel = 'low';
    } else if (criticalLevelRand < 0.8) {
      criticalLevel = 'medium';
    } else {
      criticalLevel = 'high';
    }

    const ticket = await prisma.ticket.create({
      data: {
        unitId: unit.id,
        tenantId: tenant.id,
        title: getRandomElement(ticketTitles),
        description: getRandomElement(ticketDescriptions),
        status: status,
        criticalLevel: criticalLevel,
        createdAt: createdAt,
        updatedAt: createdAt,
        statusHistory: {
          create: {
            status: 'open',
            createdAt: createdAt,
          },
        },
      },
    });

    // Create initial log entries for status and critical level
    await prisma.ticketLog.create({
      data: {
        ticketId: ticket.id,
        logType: 'status',
        oldValue: null,
        newValue: 'open',
        createdAt: createdAt,
      },
    });

    await prisma.ticketLog.create({
      data: {
        ticketId: ticket.id,
        logType: 'criticalLevel',
        oldValue: null,
        newValue: criticalLevel,
        createdAt: createdAt,
      },
    });

    // Add additional status history entries and log entries for in_progress and resolved tickets
    // Ensure all dates are not after NOW (using the 'now' variable declared above)
    let lastUpdateDate = createdAt;
    
    if (status === 'in_progress' || status === 'resolved') {
      const inProgressDate = new Date(Math.min(
        createdAt.getTime() + getRandomInt(1, 7) * 24 * 60 * 60 * 1000,
        now.getTime()
      ));
      await prisma.statusHistory.create({
        data: {
          ticketId: ticket.id,
          status: 'in_progress',
          createdAt: inProgressDate,
        },
      });

      await prisma.ticketLog.create({
        data: {
          ticketId: ticket.id,
          logType: 'status',
          oldValue: 'open',
          newValue: 'in_progress',
          createdAt: inProgressDate,
        },
      });

      lastUpdateDate = inProgressDate;

      // Randomly change critical level for some in_progress tickets (20% chance)
      if (status === 'in_progress' && Math.random() < 0.2) {
        const criticalLevelChangeDate = new Date(Math.min(
          inProgressDate.getTime() + getRandomInt(1, 3) * 24 * 60 * 60 * 1000,
          now.getTime()
        ));
        const newCriticalLevel = criticalLevel === 'low' ? 'medium' : criticalLevel === 'medium' ? 'high' : 'medium';
        await prisma.ticket.update({
          where: { id: ticket.id },
          data: { 
            criticalLevel: newCriticalLevel,
            updatedAt: criticalLevelChangeDate,
          },
        });
        await prisma.ticketLog.create({
          data: {
            ticketId: ticket.id,
            logType: 'criticalLevel',
            oldValue: criticalLevel,
            newValue: newCriticalLevel,
            createdAt: criticalLevelChangeDate,
          },
        });
        lastUpdateDate = criticalLevelChangeDate;
      }

      if (status === 'resolved') {
        const resolvedDate = new Date(Math.min(
          inProgressDate.getTime() + getRandomInt(1, 14) * 24 * 60 * 60 * 1000,
          now.getTime()
        ));
        await prisma.statusHistory.create({
          data: {
            ticketId: ticket.id,
            status: 'resolved',
            createdAt: resolvedDate,
          },
        });

        await prisma.ticketLog.create({
          data: {
            ticketId: ticket.id,
            logType: 'status',
            oldValue: 'in_progress',
            newValue: 'resolved',
            createdAt: resolvedDate,
          },
        });
        lastUpdateDate = resolvedDate;
      }

      // Update ticket's updatedAt to match the last change (ensure not after NOW)
      const finalUpdatedAt = new Date(Math.min(lastUpdateDate.getTime(), now.getTime()));
      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { updatedAt: finalUpdatedAt },
      });
    }

    ticketCount++;
    if (ticketCount % 50 === 0) {
      console.log(`   Created ${ticketCount} tickets...`);
    }
  }

  console.log(`✅ Created ${ticketCount} tickets`);

  // Summary
  console.log('\n📊 Seeding Summary:');
  console.log(`   ✅ ${properties.length} properties`);
  console.log(`   ✅ ${allUnits.length} units`);
  console.log(`   ✅ ${tenants.length} tenants`);
  console.log(`   ✅ ${tenantUnitCount} tenant-unit relationships`);
  console.log(`   ✅ ${ticketCount} tickets`);
  console.log('\n🎉 Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
