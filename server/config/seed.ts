import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { PickupLocation } from '../models/PickupLocation';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { NeedRequest } from '../models/NeedRequest';
import { Order } from '../models/Order';
import { Review } from '../models/Review';

export async function seedDatabaseIfEmpty(): Promise<void> {
  const pickupCount = await PickupLocation.countDocuments();
  let locations = await PickupLocation.find().sort({ name: 1 });

  if (pickupCount === 0) {
    locations = await PickupLocation.insertMany([
      {
        name: 'AB-1 Central Courtyard',
        zone: 'Academic Block 1',
        landmarks: 'Near the main stone steps and notice board plaza opposite the fountain.',
        timings: '08:30 AM – 06:30 PM',
        safetyNote: 'CCTV covered · High student footfall · Security post 20m away',
        isActive: true,
      },
      {
        name: 'Central Library Atrium',
        zone: 'Library Wing',
        landmarks: 'Ground floor reading lounge entrance beside the ID turnstiles.',
        timings: '09:00 AM – 08:30 PM',
        safetyNote: 'CCTV covered · Quiet inspection table for laptops & books',
        isActive: true,
      },
      {
        name: 'KC Ground Gazebo',
        zone: 'Student Commons',
        landmarks: 'East pavilion seating near the cricket practice nets and kiosk.',
        timings: '07:30 AM – 07:30 PM',
        safetyNote: 'Open daylight spot · Ideal for bicycle test rides',
        isActive: true,
      },
      {
        name: 'Hostel Block-C Gate',
        zone: 'Residential Wing',
        landmarks: 'Main warden desk portico and visitor waiting bench.',
        timings: '08:00 AM – 09:30 PM',
        safetyNote: '24x7 guard booth · Convenient for hostel furniture & lamps',
        isActive: true,
      },
      {
        name: 'AB-3 Innovation Lobby',
        zone: 'Engineering & Labs',
        landmarks: 'Ground floor glass atrium near the robotics notice wall.',
        timings: '09:00 AM – 06:00 PM',
        safetyNote: 'Power outlets available to test electronics & calculators',
        isActive: true,
      },
      {
        name: 'Campus Food Court Patio',
        zone: 'Central Plaza',
        landmarks: 'Outdoor shaded concrete tables facing the coffee counter.',
        timings: '09:30 AM – 08:00 PM',
        safetyNote: 'Public campus commons · Great for quick book & gear handovers',
        isActive: true,
      },
    ]);
  }

  const productCount = await Product.countDocuments();
  if (productCount > 0) {
    return;
  }

  // Seed initial campus sellers with distinct, non-predictable random password hashes
  // (never reused for sign-in; students register their own unique accounts)
  const makeSeedHash = () => bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);

  let sellers = await User.find({
    email: {
      $in: [
        'aarav.sharma_cs25@gla.ac.in',
        'diya.verma_ec26@gla.ac.in',
        'kabir.mehta_me25@gla.ac.in',
      ],
    },
  });

  if (sellers.length === 0) {
    sellers = await User.insertMany([
      {
        name: 'Aarav Sharma',
        email: 'aarav.sharma_cs25@gla.ac.in',
        passwordHash: makeSeedHash(),
        universityId: '2315000412',
        department: 'B.Tech CSE',
        year: '4th Year',
        hostelOrBlock: 'Krishna Hostel Wing-B',
        bio: 'Final year CS student graduating soon — passing along well-kept study tech and reference textbooks.',
        ratingAverage: 4.9,
        ratingCount: 2,
      },
      {
        name: 'Diya Verma',
        email: 'diya.verma_ec26@gla.ac.in',
        passwordHash: makeSeedHash(),
        universityId: '2415001189',
        department: 'B.Tech ECE',
        year: '3rd Year',
        hostelOrBlock: 'Gargi Residence Block',
        bio: 'Robotics club lead. Selling lab kits, drafting tools, and hostel desk essentials.',
        ratingAverage: 4.8,
        ratingCount: 1,
      },
      {
        name: 'Kabir Mehta',
        email: 'kabir.mehta_me25@gla.ac.in',
        passwordHash: makeSeedHash(),
        universityId: '2315000874',
        department: 'B.Tech Mechanical',
        year: '4th Year',
        hostelOrBlock: 'Day Scholar (Mathura)',
        bio: 'Commuter & photography enthusiast. Happy to trade gear or meet near KC Ground.',
        ratingAverage: 5.0,
        ratingCount: 1,
      },
    ]);
  }

  const [aarav, diya, kabir] = sellers;
  const loc = (idx: number) => locations[idx % locations.length]._id;

  const createdProducts = await Product.insertMany([
    {
      seller: aarav._id,
      title: 'Dell XPS 13 Ultrabook (i7, 16GB RAM, 512GB SSD)',
      description:
        'Silver aluminum chassis in immaculate condition. Used for two semesters of coding labs and placements. Includes original 65W USB-C charger, wireless mouse, and padded sleeve. Battery holds 6+ hours of lecture use.',
      price: 42500,
      originalPrice: 88000,
      category: 'Electronics',
      condition: 'Like New',
      imageUrl: '/src/assets/images/product_macbook_desk_1796813507183.jpg',
      pickupLocation: loc(4),
      allowSwap: true,
      swapPreferences: 'Open to iPad Air or Sony WH-1000XM5 + cash difference',
      status: 'available',
    },
    {
      seller: aarav._id,
      title: 'Core CS Semester Pack (CLRS, OS, Computer Architecture, Linear Algebra)',
      description:
        'Complete 7-book hardcover and paperback reference bundle for 2nd & 3rd year CSE. Zero torn pages, light pencil margin notes only in CLRS. Save over 65% compared to buying individual editions.',
      price: 1850,
      originalPrice: 5400,
      category: 'Books & Notes',
      condition: 'Good',
      imageUrl: '/src/assets/images/product_engineering_books_1796813506266.jpg',
      pickupLocation: loc(1),
      allowSwap: true,
      swapPreferences: 'Happy to swap for GATE CS 2027 prep volumes or mechanical keyboard',
      status: 'available',
    },
    {
      seller: kabir._id,
      title: 'Firefox Matte Charcoal Hybrid Campus Bicycle + Rear Pannier',
      description:
        'Lightweight alloy frame, 7-speed Shimano gears, tan-wall commuter tires, and removable waterproof rear saddlebag. Serviced last month at the campus cycle bay. Perfect for quick hostel-to-AB3 rides.',
      price: 8900,
      originalPrice: 17500,
      category: 'Cycles & Mobility',
      condition: 'Like New',
      imageUrl: '/src/assets/images/product_bicycle_campus_1796813506451.jpg',
      pickupLocation: loc(2),
      allowSwap: false,
      swapPreferences: '',
      status: 'available',
    },
    {
      seller: diya._id,
      title: 'Casio Graphing Calculator + Arduino Uno R3 & Vernier Caliper Kit',
      description:
        'Everything needed for first- and second-year ECE/MECH labs: Casio fx-CG50 graphing calculator, complete breadboard microcontroller box with sensors/LEDs, and 150mm stainless steel vernier caliper.',
      price: 3400,
      originalPrice: 7200,
      category: 'Lab & Drafting',
      condition: 'Like New',
      imageUrl: '/src/assets/images/product_scientific_kit_1796813509277.jpg',
      pickupLocation: loc(4),
      allowSwap: true,
      swapPreferences: 'Open to Raspberry Pi 4 or 3D-printer filament spools',
      status: 'available',
    },
    {
      seller: diya._id,
      title: 'Minimalist Matte Black Architect LED Study Lamp',
      description:
        'Three-hinge adjustable aluminum task lamp with warm-to-cool dimming touch bar. Zero flicker for late-night exam prep in hostel rooms. Includes braided power cable.',
      price: 950,
      originalPrice: 2299,
      category: 'Hostel Essentials',
      condition: 'Brand New',
      imageUrl: '/src/assets/images/product_hostel_lamp_1796813508249.jpg',
      pickupLocation: loc(3),
      allowSwap: true,
      swapPreferences: 'Open to desk organizer, electric kettle, or physics textbooks',
      status: 'available',
    },
    {
      seller: kabir._id,
      title: 'Mechanical 75% Tactile Keyboard & Felt Desk Mat Bundle',
      description:
        'Hot-swappable Gateron Brown switches with dual-tone PBT keycaps and charcoal wool desk mat. Quiet enough for library study rooms and super responsive for coding.',
      price: 2600,
      originalPrice: 4999,
      category: 'Electronics',
      condition: 'Good',
      imageUrl: '/src/assets/images/hero_campus_marketplace_1796813507151.jpg',
      pickupLocation: loc(0),
      allowSwap: true,
      swapPreferences: 'Open to Logitech MX Master mouse or drafting board',
      status: 'available',
    },
  ]);

  await NeedRequest.insertMany([
    {
      requester: diya._id,
      title: 'Need TI-84 Plus or Casio fx-991EX Scientific Calculator',
      description:
        'Looking for a non-programmable or standard engineering calculator before mid-semester exams next Thursday. Prefer clean screen without dead pixels.',
      category: 'Lab & Drafting',
      maxBudget: 950,
      urgency: 'Urgent (48h)',
      preferredPickup: loc(0),
      status: 'open',
      offers: [
        {
          seller: aarav._id,
          offerPrice: 800,
          message: 'Have an fx-991EX with protective slide cover, fresh battery. Can hand over at AB-1 steps tomorrow at 1 PM.',
          status: 'pending',
        },
      ],
    },
    {
      requester: kabir._id,
      title: 'Looking for 3rd Sem Mechanical Fluid Mechanics & SOM Textbooks',
      description:
        'Prefer Bansal or Yunus Cengel editions. Light highlighting is totally fine—just trying not to buy brand new for a single semester.',
      category: 'Books & Notes',
      maxBudget: 700,
      urgency: 'This Week',
      preferredPickup: loc(1),
      status: 'open',
      offers: [],
    },
    {
      requester: aarav._id,
      title: 'Need Mini Electric Kettle (1L+) for Hostel Wing-B',
      description:
        'Looking for a working stainless-steel electric kettle (Prestige/Pigeon preferred) for late-night tea and noodles.',
      category: 'Hostel Essentials',
      maxBudget: 650,
      urgency: 'Flexible',
      preferredPickup: loc(3),
      status: 'open',
      offers: [],
    },
  ]);

  // Seed one historical completed order & verified review for Aarav so trust profiles display real DB data
  const sampleOrder = await Order.create({
    buyer: kabir._id,
    seller: aarav._id,
    product: createdProducts[1]._id,
    amount: 1850,
    pickupLocation: loc(1),
    preferredSlot: 'Mon 04:15 PM',
    buyerNote: 'Will check edition ISBNs at the library desk.',
    sellerNote: 'Confirmed, bringing all volumes in a tote.',
    status: 'completed',
    meetupCode: '4829',
  });

  await Review.create({
    reviewer: kabir._id,
    reviewee: aarav._id,
    order: sampleOrder._id,
    product: createdProducts[1]._id,
    rating: 5,
    comment: 'Books were spotless and Aarav arrived right on time at the Central Library entrance.',
    tags: ['Punctual', 'Item as Described', 'Fair Price'],
  });
}
