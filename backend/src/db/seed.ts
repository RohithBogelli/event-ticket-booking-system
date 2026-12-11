import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';
import { EventRepository } from '../repositories/event.repository.js';
import { UserRepository } from '../repositories/user.repository.js';

/**
 * Seeds default admin/demo user accounts and sample upcoming events idempotently.
 */
export async function seedDatabase(db: DatabaseSync): Promise<void> {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  if (!userRepo.findByEmail('admin@eventbook.com')) {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    userRepo.create({
      name: 'EventBook Admin',
      email: 'admin@eventbook.com',
      passwordHash: adminHash,
      role: 'admin',
    });
  }

  if (!userRepo.findByEmail('alex@eventbook.com')) {
    const userHash = await bcrypt.hash('User@123', 10);
    userRepo.create({
      name: 'Alex Rivera',
      email: 'alex@eventbook.com',
      passwordHash: userHash,
      role: 'user',
    });
  }

  const daysFromNow = (days: number, hour = 19) => {
    const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    d.setUTCHours(hour, 0, 0, 0);
    return d.toISOString();
  };

  const sampleEvents = [
    {
      eventCode: 'CON-2027-01',
      name: 'Midnight Neon Synthwave Live',
      venue: 'Starlight Amphitheatre, Bengaluru',
      category: 'concert',
      dateTime: daysFromNow(7, 19),
      ticketPrice: 65,
      seatsAvailable: 140,
    },
    {
      eventCode: 'TECH-2027-02',
      name: 'Full-Stack & AI Engineering Summit',
      venue: 'Innovation Convention Hall, Hyderabad',
      category: 'conference',
      dateTime: daysFromNow(14, 9),
      ticketPrice: 149,
      seatsAvailable: 250,
    },
    {
      eventCode: 'SPO-2027-03',
      name: 'Premier City Derby Finals',
      venue: 'Metro Olympic Arena, Mumbai',
      category: 'sports',
      dateTime: daysFromNow(21, 17),
      ticketPrice: 95,
      seatsAvailable: 42,
    },
    {
      eventCode: 'THE-2027-04',
      name: 'The Glass Orchestra',
      venue: 'Royal Lyric Theatre, Delhi',
      category: 'theatre',
      dateTime: daysFromNow(28, 18),
      ticketPrice: 80,
      seatsAvailable: 60,
    },
    {
      eventCode: 'CON-2027-05',
      name: 'Acoustic Unplugged Evening',
      venue: 'Velvet Courtyard, Pune',
      category: 'concert',
      dateTime: daysFromNow(35, 20),
      ticketPrice: 45,
      seatsAvailable: 0,
    },
    {
      eventCode: 'TECH-2027-06',
      name: 'Cloud Architecture Workshop',
      venue: 'TechPark Auditorium, Chennai',
      category: 'conference',
      dateTime: daysFromNow(45, 10),
      ticketPrice: 110,
      seatsAvailable: 90,
    },
  ];

  for (const evt of sampleEvents) {
    if (!eventRepo.findByCode(evt.eventCode)) {
      eventRepo.create(evt);
    }
  }
}
