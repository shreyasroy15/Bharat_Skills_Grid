import bcrypt from 'bcryptjs';
import { count } from 'drizzle-orm';
import { initDb, closeDb, schema } from './index.js';

export async function seedDatabase(overrideUrl?: string): Promise<{ seeded: boolean }> {
  const db = await initDb(overrideUrl);

  const [{ value: existingUsers }] = await db.select({ value: count() }).from(schema.users);
  if (existingUsers > 0) {
    return { seeded: false };
  }

  const passwordHashAdmin = await bcrypt.hash('Admin@1234', 10);
  const passwordHashWorker = await bcrypt.hash('Worker@1234', 10);
  const passwordHashClient = await bcrypt.hash('Client@1234', 10);

  // 1. Categories
  const insertedCategories = await db
    .insert(schema.categories)
    .values([
      {
        slug: 'digital-services',
        nameEn: 'Digital Services',
        nameBn: 'ডিজিটাল সেবা',
        nameHi: 'डिजिटल सेवाएं',
        description: 'Websites, social media, digital marketing, Tally bookkeeping and catalog setup for local businesses.',
        icon: 'Laptop',
        projectMode: 'digital',
      },
      {
        slug: 'handicrafts-and-art',
        nameEn: 'Handicrafts and Art',
        nameBn: 'হস্তশিল্প ও কারুকলা',
        nameHi: 'हस्तशिल्प और कला',
        description: 'Terracotta, dokra, bamboo craft, handloom weaving and traditional art commissions.',
        icon: 'Palette',
        projectMode: 'physical',
      },
      {
        slug: 'agriculture',
        nameEn: 'Agriculture',
        nameBn: 'কৃষি ও খামার',
        nameHi: 'कृषि सेवाएं',
        description: 'Crop advisory support, farm digitization, organic certification assistance and rural agri-ops.',
        icon: 'Sprout',
        projectMode: 'hybrid',
      },
      {
        slug: 'field-surveys',
        nameEn: 'Field Surveys',
        nameBn: 'ক্ষেত্র সমীক্ষা',
        nameHi: 'क्षेत्रीय सर्वेक्षण',
        description: 'Household surveys, market audits, shop onboarding and verified on-ground data collection.',
        icon: 'ClipboardList',
        projectMode: 'physical',
      },
      {
        slug: 'soil-testing',
        nameEn: 'Soil Testing',
        nameBn: 'মাটি পরীক্ষা',
        nameHi: 'मिट्टी परीक्षण',
        description: 'Soil sample collection, pH/moisture kit testing and lab delivery across farming blocks.',
        icon: 'FlaskConical',
        projectMode: 'physical',
      },
      {
        slug: 'voice-over',
        nameEn: 'Voice-over',
        nameBn: 'ভয়েস-ওভার',
        nameHi: 'वॉयस-ओवर',
        description: 'Regional voice-overs in Bengali, Hindi, Maithili, Bhojpuri and Marathi for explainers and IVR.',
        icon: 'Mic',
        projectMode: 'digital',
      },
      {
        slug: 'content-writing',
        nameEn: 'Content Writing',
        nameBn: 'কন্টেন্ট রাইটিং',
        nameHi: 'कंटेंट लेखन',
        description: 'Bilingual product descriptions, regional scripts, educational notes and translations.',
        icon: 'FileText',
        projectMode: 'digital',
      },
      {
        slug: 'data-entry',
        nameEn: 'Data Entry',
        nameBn: 'ডেটা এন্ট্রি',
        nameHi: 'डेटा एंट्री',
        description: 'Digitizing handwritten registers, invoice entry, spreadsheet cleanup and bilingual typing.',
        icon: 'Database',
        projectMode: 'digital',
      },
      {
        slug: 'local-research',
        nameEn: 'Local Research',
        nameBn: 'স্থানীয় গবেষণা',
        nameHi: 'स्थानीय अनुसंधान',
        description: 'Mandi price tracking, festival retail research and district-level vendor verification.',
        icon: 'Search',
        projectMode: 'hybrid',
      },
      {
        slug: 'product-sourcing',
        nameEn: 'Product Sourcing',
        nameBn: 'পণ্য সংগ্রহ',
        nameHi: 'उत्पाद सोर्सिंग',
        description: 'Connecting D2C brands with rural artisans, packaging inspection and sample dispatch.',
        icon: 'Package',
        projectMode: 'hybrid',
      },
      {
        slug: 'photography',
        nameEn: 'Photography',
        nameBn: 'ফটোগ্রাফি',
        nameHi: 'फोटोग्राफी',
        description: 'Artisan catalog shoots, local event coverage and field verification photography.',
        icon: 'Camera',
        projectMode: 'physical',
      },
      {
        slug: 'regional-services',
        nameEn: 'Regional Services',
        nameBn: 'আঞ্চলিক পরিষেবা',
        nameHi: 'क्षेत्रीय सेवाएं',
        description: 'Local language training, community workshop coordination and hyperlocal logistics.',
        icon: 'MapPin',
        projectMode: 'hybrid',
      },
    ])
    .returning();

  const catBySlug = Object.fromEntries(insertedCategories.map((c) => [c.slug, c]));

  // 2. Skills
  const insertedSkills = await db
    .insert(schema.skills)
    .values([
      { slug: 'bengali-typing', nameEn: 'Bengali Typing', nameBn: 'বাংলা টাইপিং', nameHi: 'बंगाली टाइपिंग', categoryId: catBySlug['data-entry'].id },
      { slug: 'hindi-translation', nameEn: 'Hindi Translation', nameBn: 'হিন্দি অনুবাদ', nameHi: 'हिंदी अनुवाद', categoryId: catBySlug['content-writing'].id },
      { slug: 'terracotta-craft', nameEn: 'Terracotta Craft', nameBn: 'টেরাকোটা শিল্প', nameHi: 'टेराकोटा शिल्प', categoryId: catBySlug['handicrafts-and-art'].id },
      { slug: 'soil-sampling', nameEn: 'Soil Sampling', nameBn: 'মাটির নমুনা সংগ্রহ', nameHi: 'मिट्टी नमूना संग्रह', categoryId: catBySlug['soil-testing'].id },
      { slug: 'field-data-collection', nameEn: 'Field Data Collection', nameBn: 'ক্ষেত্র তথ্য সংগ্রহ', nameHi: 'फील्ड डेटा संग्रह', categoryId: catBySlug['field-surveys'].id },
      { slug: 'voice-acting-bengali', nameEn: 'Bengali Voice-over', nameBn: 'বাংলা ভয়েস-ওভার', nameHi: 'बंगाली वॉयस-ओवर', categoryId: catBySlug['voice-over'].id },
      { slug: 'voice-acting-hindi', nameEn: 'Hindi Voice-over', nameBn: 'হিন্দি ভয়েস-ওভার', nameHi: 'हिंदी वॉयस-ओवर', categoryId: catBySlug['voice-over'].id },
      { slug: 'catalog-photography', nameEn: 'Catalog Photography', nameBn: 'ক্যাটালগ ফটোগ্রাফি', nameHi: 'कैटलॉग फोटोग्राफी', categoryId: catBySlug['photography'].id },
      { slug: 'excel-data-entry', nameEn: 'Excel & Spreadsheets', nameBn: 'এক্সেল ও স্প্রেডশিট', nameHi: 'एक्सेल और स्प्रेडशीट', categoryId: catBySlug['data-entry'].id },
      { slug: 'web-development', nameEn: 'Web Development', nameBn: 'ওয়েব ডেভেলপমেন্ট', nameHi: 'वेब डेवलपमेंट', categoryId: catBySlug['digital-services'].id },
      { slug: 'artisan-sourcing', nameEn: 'Artisan Sourcing', nameBn: 'কারিগর ও পণ্য সংগ্রহ', nameHi: 'कारीगर सोर्सिंग', categoryId: catBySlug['product-sourcing'].id },
      { slug: 'market-research', nameEn: 'Local Market Research', nameBn: 'স্থানীয় বাজার গবেষণা', nameHi: 'स्थानीय बाजार अनुसंधान', categoryId: catBySlug['local-research'].id },
      { slug: 'social-media', nameEn: 'Social Media Management', nameBn: 'সোশ্যাল মিডিয়া', nameHi: 'सोशल मीडिया प्रबंधन', categoryId: catBySlug['digital-services'].id },
      { slug: 'agri-advisory', nameEn: 'Agri Field Support', nameBn: 'কৃষি সহায়তা', nameHi: 'कृषि क्षेत्र सहायता', categoryId: catBySlug['agriculture'].id },
    ])
    .returning();

  const skillBySlug = Object.fromEntries(insertedSkills.map((s) => [s.slug, s]));

  // 3. Users
  const [adminUser, workerArjun, workerPriya, workerRamesh, workerKavita, clientSaurav, clientMeera, clientVikram] =
    await db
      .insert(schema.users)
      .values([
        {
          name: 'Ananya Chatterjee',
          email: 'admin@bharatskillgrid.in',
          phone: '+91-9830011223',
          passwordHash: passwordHashAdmin,
          role: 'admin',
          activeViewRole: 'admin',
          preferredLanguage: 'en',
          isEmailVerified: true,
        },
        {
          name: 'Arjun Mondal',
          email: 'arjun.worker@bharatskillgrid.in',
          phone: '+91-9434012345',
          passwordHash: passwordHashWorker,
          role: 'worker',
          activeViewRole: 'worker',
          preferredLanguage: 'bn',
          isEmailVerified: true,
        },
        {
          name: 'Priya Das',
          email: 'priya.worker@bharatskillgrid.in',
          phone: '+91-9434067890',
          passwordHash: passwordHashWorker,
          role: 'worker',
          activeViewRole: 'worker',
          preferredLanguage: 'bn',
          isEmailVerified: true,
        },
        {
          name: 'Ramesh Yadav',
          email: 'ramesh.worker@bharatskillgrid.in',
          phone: '+91-9415012345',
          passwordHash: passwordHashWorker,
          role: 'worker',
          activeViewRole: 'worker',
          preferredLanguage: 'hi',
          isEmailVerified: true,
        },
        {
          name: 'Kavita Sharma',
          email: 'kavita.worker@bharatskillgrid.in',
          phone: '+91-9829012345',
          passwordHash: passwordHashWorker,
          role: 'worker',
          activeViewRole: 'worker',
          preferredLanguage: 'hi',
          isEmailVerified: true,
        },
        {
          name: 'Saurav Sen',
          email: 'saurav.client@bharatskillgrid.in',
          phone: '+91-9831098765',
          passwordHash: passwordHashClient,
          role: 'client',
          activeViewRole: 'client',
          preferredLanguage: 'bn',
          isEmailVerified: true,
        },
        {
          name: 'Meera Patel',
          email: 'meera.client@bharatskillgrid.in',
          phone: '+91-9822098765',
          passwordHash: passwordHashClient,
          role: 'client',
          activeViewRole: 'client',
          preferredLanguage: 'en',
          isEmailVerified: true,
        },
        {
          name: 'Vikram Nair',
          email: 'vikram.client@bharatskillgrid.in',
          phone: '+91-9845098765',
          passwordHash: passwordHashClient,
          role: 'client',
          activeViewRole: 'client',
          preferredLanguage: 'en',
          isEmailVerified: true,
        },
      ])
      .returning();

  // 4. Worker & Client Profiles
  await db.insert(schema.workerProfiles).values([
    {
      userId: workerArjun.id,
      headline: 'Bishnupur Terracotta Artisan & Rural Sourcing Specialist',
      bio: 'Third-generation terracotta artisan from Bankura helping D2C brands source handcrafted clayware, capture product photos, and verify local craft clusters.',
      state: 'West Bengal',
      district: 'Bankura',
      city: 'Bishnupur',
      pincode: '722122',
      lat: 23.0736,
      lng: 87.3199,
      serviceRadiusKm: 45,
      preferredCategoryId: catBySlug['handicrafts-and-art'].id,
      preferredProjectType: 'hybrid',
      hourlyRateInr: 350,
      minBudgetInr: 1500,
      maxBudgetInr: 30000,
      experienceYears: 6,
      languagesSpoken: ['bn', 'en', 'hi'],
      portfolioItems: [
        {
          id: 'p-1',
          title: 'Bankura Terracotta Horse Collection',
          description: 'Hand-fired 18-inch Panchmura terracotta horses packaged for export.',
          imageUrl: 'https://images.unsplash.com/photo-1590422749897-47036da0b0ff?auto=format&fit=crop&w=800&q=80',
          category: 'Handicrafts and Art',
        },
      ],
      identityVerified: true,
      skillVerified: true,
      trustTier: 'gold',
      avgRating: 4.9,
      totalReviews: 1,
      completedProjectsCount: 1,
      onTimeCompletionRate: 100,
      avgResponseHours: 2,
    },
    {
      userId: workerPriya.id,
      headline: 'B.Sc. Student | Bengali Voice-over & Bilingual Digital Content',
      bio: 'Final-year university student in Santiniketan offering clean Bengali & English voice-overs, rural edtech script writing, and accurate spreadsheet digitization.',
      state: 'West Bengal',
      district: 'Birbhum',
      city: 'Bolpur',
      pincode: '731204',
      lat: 23.6687,
      lng: 87.6828,
      serviceRadiusKm: 30,
      preferredCategoryId: catBySlug['voice-over'].id,
      preferredProjectType: 'digital',
      hourlyRateInr: 250,
      minBudgetInr: 800,
      maxBudgetInr: 15000,
      experienceYears: 2,
      languagesSpoken: ['bn', 'en'],
      portfolioItems: [
        {
          id: 'p-2',
          title: 'Krishi Helpline Bengali IVR Pack',
          description: 'Recorded 24 clear audio prompts in natural Rarh Bengali dialect.',
          imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80',
          category: 'Voice-over',
        },
      ],
      identityVerified: true,
      skillVerified: false,
      trustTier: 'silver',
      avgRating: 4.8,
      totalReviews: 0,
      completedProjectsCount: 0,
      onTimeCompletionRate: 100,
      avgResponseHours: 1,
    },
    {
      userId: workerRamesh.id,
      headline: 'Agri-Field Technician | Soil Sampling & Rural Survey Lead',
      bio: 'Trained field surveyor covering Varanasi and nearby blocks for soil sample collection, farmer onboarding, and mobile-app field audits.',
      state: 'Uttar Pradesh',
      district: 'Varanasi',
      city: 'Ramnagar',
      pincode: '221008',
      lat: 25.2749,
      lng: 83.0258,
      serviceRadiusKm: 50,
      preferredCategoryId: catBySlug['soil-testing'].id,
      preferredProjectType: 'physical',
      hourlyRateInr: 300,
      minBudgetInr: 1200,
      maxBudgetInr: 20000,
      experienceYears: 4,
      languagesSpoken: ['hi', 'en'],
      portfolioItems: [],
      identityVerified: false,
      skillVerified: true,
      trustTier: 'silver',
      avgRating: 4.7,
      totalReviews: 0,
      completedProjectsCount: 0,
      onTimeCompletionRate: 96,
      avgResponseHours: 3,
    },
    {
      userId: workerKavita.id,
      headline: 'Artisan Catalog Photographer & Block-Print Sourcing Coordinator',
      bio: 'Helping Jaipur and Bagru craft cooperatives photograph products and ship verified sample boxes to buyers.',
      state: 'Rajasthan',
      district: 'Jaipur',
      city: 'Sanganer',
      pincode: '302029',
      lat: 26.8206,
      lng: 75.7945,
      serviceRadiusKm: 40,
      preferredCategoryId: catBySlug['photography'].id,
      preferredProjectType: 'hybrid',
      hourlyRateInr: 400,
      minBudgetInr: 2000,
      maxBudgetInr: 35000,
      experienceYears: 5,
      languagesSpoken: ['hi', 'en'],
      portfolioItems: [],
      identityVerified: true,
      skillVerified: true,
      trustTier: 'gold',
      avgRating: 4.9,
      totalReviews: 0,
      completedProjectsCount: 0,
      onTimeCompletionRate: 98,
      avgResponseHours: 2,
    },
  ]);

  await db.insert(schema.clientProfiles).values([
    {
      userId: clientSaurav.id,
      organizationName: 'Bengal Roots Collective',
      clientType: 'startup',
      bio: 'Curated Bengal handicrafts marketplace partnering directly with Bankura, Birbhum, and Nadia craft clusters.',
      state: 'West Bengal',
      district: 'Kolkata',
      city: 'Kolkata',
      pincode: '700029',
      website: 'https://bengalroots.example.in',
      isVerifiedClient: true,
      avgRating: 4.9,
      totalReviews: 1,
      totalSpentInr: 6500,
    },
    {
      userId: clientMeera.id,
      organizationName: 'KrishiPulse AgriTech',
      clientType: 'business',
      bio: 'Precision agriculture advisory startup running district soil health drives and farmer surveys across India.',
      state: 'Maharashtra',
      district: 'Pune',
      city: 'Pune',
      pincode: '411004',
      website: 'https://krishipulse.example.in',
      isVerifiedClient: true,
      avgRating: 4.8,
      totalReviews: 0,
      totalSpentInr: 0,
    },
    {
      userId: clientVikram.id,
      organizationName: 'GramVani Media Studio',
      clientType: 'business',
      bio: 'Produces vernacular audio lessons, voice-overs, and training modules for rural micro-entrepreneurs.',
      state: 'Karnataka',
      district: 'Bengaluru',
      city: 'Bengaluru',
      pincode: '560038',
      website: 'https://gramvani.example.in',
      isVerifiedClient: true,
      avgRating: 4.7,
      totalReviews: 0,
      totalSpentInr: 0,
    },
  ]);

  // 5. User Skills
  await db.insert(schema.userSkills).values([
    { userId: workerArjun.id, skillId: skillBySlug['terracotta-craft'].id, proficiency: 'expert', yearsExperience: 6 },
    { userId: workerArjun.id, skillId: skillBySlug['artisan-sourcing'].id, proficiency: 'expert', yearsExperience: 5 },
    { userId: workerArjun.id, skillId: skillBySlug['catalog-photography'].id, proficiency: 'intermediate', yearsExperience: 3 },
    { userId: workerPriya.id, skillId: skillBySlug['voice-acting-bengali'].id, proficiency: 'expert', yearsExperience: 2 },
    { userId: workerPriya.id, skillId: skillBySlug['bengali-typing'].id, proficiency: 'expert', yearsExperience: 3 },
    { userId: workerPriya.id, skillId: skillBySlug['excel-data-entry'].id, proficiency: 'intermediate', yearsExperience: 2 },
    { userId: workerRamesh.id, skillId: skillBySlug['soil-sampling'].id, proficiency: 'expert', yearsExperience: 4 },
    { userId: workerRamesh.id, skillId: skillBySlug['field-data-collection'].id, proficiency: 'expert', yearsExperience: 4 },
    { userId: workerRamesh.id, skillId: skillBySlug['agri-advisory'].id, proficiency: 'intermediate', yearsExperience: 3 },
    { userId: workerKavita.id, skillId: skillBySlug['catalog-photography'].id, proficiency: 'expert', yearsExperience: 5 },
    { userId: workerKavita.id, skillId: skillBySlug['artisan-sourcing'].id, proficiency: 'expert', yearsExperience: 4 },
  ]);

  // 6. Badges & Awards
  const insertedBadges = await db
    .insert(schema.workerBadges)
    .values([
      {
        slug: 'reliable-worker',
        nameEn: 'Reliable Worker',
        nameBn: 'নির্ভরযোগ্য কর্মী',
        nameHi: 'विश्वसनीय कार्यकर्ता',
        description: 'Maintains >= 95% on-time milestone delivery with zero unresolved disputes.',
        criteriaSummary: 'On-time completion >= 95% and >= 1 completed project',
        tier: 'silver',
        icon: 'ShieldCheck',
      },
      {
        slug: 'fast-responder',
        nameEn: 'Fast Responder',
        nameBn: 'দ্রুত প্রতিক্রিয়াশীল',
        nameHi: 'तेज प्रतिक्रिया देने वाला',
        description: 'Responds to client messages and bid inquiries within 4 hours on average.',
        criteriaSummary: 'Average response time <= 4 hours',
        tier: 'silver',
        icon: 'Zap',
      },
      {
        slug: 'top-artisan',
        nameEn: 'Top Artisan',
        nameBn: 'সেরা কারিগর',
        nameHi: 'शीर्ष कारीगर',
        description: 'Recognized for verified handicraft quality and buyer ratings >= 4.8.',
        criteriaSummary: 'Verified craft portfolio + client rating >= 4.8',
        tier: 'gold',
        icon: 'Sparkles',
      },
      {
        slug: 'field-verified',
        nameEn: 'Field Verified',
        nameBn: 'ফিল্ড ভেরিফায়েড',
        nameHi: 'फील्ड सत्यापित',
        description: 'Passed admin review for on-ground survey and physical project verification.',
        criteriaSummary: 'Admin-reviewed identity and field evidence',
        tier: 'gold',
        icon: 'MapPinCheck',
      },
      {
        slug: 'escrow-veteran',
        nameEn: 'Milestone Veteran',
        nameBn: 'মাইলস্টোন অভিজ্ঞ',
        nameHi: 'माइलस्टोन अनुभवी',
        description: 'Completed multiple milestone-backed contracts cleanly through BharatSkill-Grid.',
        criteriaSummary: 'Multiple approved milestones with verified payout history',
        tier: 'gold',
        icon: 'Award',
      },
      {
        slug: 'student-star',
        nameEn: 'Student Star',
        nameBn: 'স্টুডেন্ট স্টার',
        nameHi: 'स्टूडेंट स्टार',
        description: 'College or rural student delivering high-quality digital & regional tasks.',
        criteriaSummary: 'Verified student ID + active skill badges',
        tier: 'diamond',
        icon: 'GraduationCap',
      },
    ])
    .returning();

  const badgeBySlug = Object.fromEntries(insertedBadges.map((b) => [b.slug, b]));

  await db.insert(schema.badgeAwards).values([
    {
      workerId: workerArjun.id,
      badgeId: badgeBySlug['top-artisan'].id,
      awardedReason: 'Completed Bankura Terracotta catalog shoot with 5-star client feedback.',
      awardedByAdminId: adminUser.id,
    },
    {
      workerId: workerArjun.id,
      badgeId: badgeBySlug['reliable-worker'].id,
      awardedReason: '100% on-time completion on completed project.',
      awardedByAdminId: adminUser.id,
    },
    {
      workerId: workerPriya.id,
      badgeId: badgeBySlug['fast-responder'].id,
      awardedReason: 'Average response time of 1 hour across client inquiries.',
      awardedByAdminId: adminUser.id,
    },
    {
      workerId: workerPriya.id,
      badgeId: badgeBySlug['student-star'].id,
      awardedReason: 'Verified Visva-Bharati student contributor.',
      awardedByAdminId: adminUser.id,
    },
    {
      workerId: workerKavita.id,
      badgeId: badgeBySlug['field-verified'].id,
      awardedReason: 'Passed identity and Jaipur craft cluster verification.',
      awardedByAdminId: adminUser.id,
    },
  ]);

  // 7. Gigs
  const now = new Date();
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 86400 * 1000);

  const insertedGigs = await db
    .insert(schema.gigs)
    .values([
      {
        clientId: clientSaurav.id,
        categoryId: catBySlug['product-sourcing'].id,
        title: 'Source & Photograph 25 Panchmura Terracotta Home Decor Pieces',
        titleBn: 'পাঁচমুড়ার ২৫টি টেরাকোটা ঘর সাজানোর সামগ্রী সংগ্রহ ও ফটোগ্রাফি',
        titleHi: 'पंचमुरा के 25 टेराकोटा होम डेकोर उत्पादों की सोर्सिंग और फोटोग्राफी',
        description:
          'Need a local specialist in Bankura/Bishnupur to visit 3 artisan workshops, shortlist 25 terracotta pieces, take daylight catalog photos, and coordinate sample packaging.',
        descriptionBn:
          'বাঁকুড়া/বিষ্ণুপুরে ৩টি কারিগর কর্মশালা পরিদর্শন করে ২৫টি টেরাকোটা সামগ্রী বাছাই, দিনের আলোয় ক্যাটালগ ছবি তোলা এবং নমুনা প্যাকেজিং সমন্বয় করতে হবে।',
        projectType: 'hybrid',
        budgetMinInr: 4500,
        budgetMaxInr: 7500,
        state: 'West Bengal',
        district: 'Bankura',
        city: 'Bishnupur',
        pincode: '722122',
        locationAddress: 'Panchmura & Bishnupur Craft Cluster, Bankura',
        lat: 23.0736,
        lng: 87.3199,
        deadline: daysFromNow(14),
        status: 'open',
        applicantsCount: 1,
        isFeatured: true,
        milestoneTemplates: [
          { title: 'Artisan Shortlist & Workshop Photos', deliverables: '15 workshop photos & price sheet', amountInr: 2500 },
          { title: 'Catalog Shoot & Sample Dispatch', deliverables: 'High-res product photos + courier receipt', amountInr: 3500 },
        ],
      },
      {
        clientId: clientVikram.id,
        categoryId: catBySlug['voice-over'].id,
        title: 'Record 15 Conversational Bengali Audio Lessons for Rural Micro-Entrepreneurs',
        titleBn: 'গ্রামীণ ক্ষুদ্র উদ্যোক্তাদের জন্য ১৫টি বাংলা অডিও পাঠ রেকর্ড করুন',
        titleHi: 'ग्रामीण सूक्ष्म उद्यमियों के लिए 15 संवादात्मक बंगाली ऑडियो पाठ रिकॉर्ड करें',
        description:
          'Looking for a clear, warm Bengali voice artist (studio or quiet room) to record 15 short scripts (3 minutes each) covering UPI safety, bookkeeping, and customer service.',
        projectType: 'digital',
        budgetMinInr: 3000,
        budgetMaxInr: 5000,
        state: 'West Bengal',
        district: 'Birbhum',
        city: 'Bolpur',
        pincode: '731204',
        locationAddress: 'Remote / Birbhum Preferred',
        lat: 23.6687,
        lng: 87.6828,
        deadline: daysFromNow(10),
        status: 'open',
        applicantsCount: 1,
        isFeatured: true,
        milestoneTemplates: [
          { title: 'First 5 Audio Modules', deliverables: '5 clean WAV/MP3 recordings', amountInr: 1500 },
          { title: 'Remaining 10 Modules', deliverables: '10 mastered audio files', amountInr: 2500 },
        ],
      },
      {
        clientId: clientMeera.id,
        categoryId: catBySlug['soil-testing'].id,
        title: 'Collect & Tag 40 Farm Soil Samples Across Varanasi Block',
        titleBn: 'বারাণসী ব্লক জুড়ে ৪০টি কৃষি জমির মাটির নমুনা সংগ্রহ',
        titleHi: 'वाराणसी ब्लॉक में 40 खेतों से मिट्टी के नमूने एकत्र और टैग करना',
        description:
          'On-ground field task to collect soil samples from 40 smallholder farms using GPS-tagged bags and log crop history in our mobile form.',
        projectType: 'physical',
        budgetMinInr: 6000,
        budgetMaxInr: 9000,
        state: 'Uttar Pradesh',
        district: 'Varanasi',
        city: 'Varanasi',
        pincode: '221008',
        locationAddress: 'Kashi Vidyapeeth & Chiraigaon Blocks, Varanasi',
        lat: 25.3176,
        lng: 82.9739,
        deadline: daysFromNow(12),
        status: 'open',
        applicantsCount: 0,
        isFeatured: true,
        milestoneTemplates: [
          { title: 'First 20 GPS-Tagged Samples', deliverables: '20 labeled sample kits + app entries', amountInr: 3500 },
          { title: 'Final 20 Samples & Lab Drop-off', deliverables: 'Lab acknowledgement receipt', amountInr: 4000 },
        ],
      },
      {
        clientId: clientSaurav.id,
        categoryId: catBySlug['data-entry'].id,
        title: 'Digitize 300 Handwritten Bengali Weaver Ledger Pages into Excel',
        titleBn: 'তাঁতিদের ৩০০ পাতার হাতে লেখা হিসাব খাতা এক্সেলে ডিজিটাইজ করুন',
        titleHi: 'बुनकरों के 300 हस्तलिखित बहीखाता पन्नों को एक्सेल में डिजिटाइज़ करें',
        description:
          'Convert scanned images of Nadia handloom cooperative ledgers (Bengali script + numbers) into clean structured Excel sheets.',
        projectType: 'digital',
        budgetMinInr: 2200,
        budgetMaxInr: 3800,
        state: 'West Bengal',
        district: 'Nadia',
        city: 'Santipur',
        pincode: '741404',
        locationAddress: 'Remote (Nadia/Birbhum Bengali readers preferred)',
        lat: 23.2528,
        lng: 88.4357,
        deadline: daysFromNow(9),
        status: 'open',
        applicantsCount: 0,
        isFeatured: false,
        milestoneTemplates: [
          { title: 'First 150 Pages', deliverables: 'Verified .xlsx workbook part 1', amountInr: 1500 },
          { title: 'Final 150 Pages', deliverables: 'Complete reconciled workbook', amountInr: 1500 },
        ],
      },
      {
        clientId: clientMeera.id,
        categoryId: catBySlug['field-surveys'].id,
        title: 'Conduct 50 Kirana & Agri-Input Store Digital Readiness Surveys',
        titleBn: '৫০টি কিরানা ও কৃষি-সামগ্রীর দোকানে ডিজিটাল সমীক্ষা',
        titleHi: '50 किराना और कृषि-इनपुट दुकानों का डिजिटल सर्वेक्षण',
        description:
          'Visit local retail stores in Patna district, complete a 10-minute bilingual questionnaire, and capture storefront verification photos.',
        projectType: 'physical',
        budgetMinInr: 5000,
        budgetMaxInr: 8000,
        state: 'Bihar',
        district: 'Patna',
        city: 'Patna',
        pincode: '800001',
        locationAddress: 'Danapur & Phulwari Sharif, Patna',
        lat: 25.5941,
        lng: 85.1376,
        deadline: daysFromNow(18),
        status: 'open',
        applicantsCount: 0,
        isFeatured: false,
      },
      {
        clientId: clientSaurav.id,
        categoryId: catBySlug['photography'].id,
        title: 'Sanganer Block-Print Artisan Portrait & Studio Lookbook Shoot',
        titleBn: 'সাঙ্গানের ব্লক-প্রিন্ট কারিগর ও পণ্যের ফটোশুট',
        titleHi: 'सांगानेर ब्लॉक-प्रिंट कारीगर पोर्ट्रेट और उत्पाद लुकबुक शूट',
        description:
          'Capture 40 natural-light photographs of block-printing artisans and finished cotton stoles for our upcoming exhibition.',
        projectType: 'physical',
        budgetMinInr: 5500,
        budgetMaxInr: 8500,
        state: 'Rajasthan',
        district: 'Jaipur',
        city: 'Sanganer',
        pincode: '302029',
        locationAddress: 'Sanganer Print Cluster, Jaipur',
        lat: 26.8206,
        lng: 75.7945,
        deadline: daysFromNow(15),
        status: 'open',
        applicantsCount: 0,
        isFeatured: true,
      },
      {
        clientId: clientVikram.id,
        categoryId: catBySlug['content-writing'].id,
        title: 'Translate & Adapt 20 Skill-Training Guides from English to Hindi & Bengali',
        titleBn: '২০টি দক্ষতা-প্রশিক্ষণ গাইড ইংরেজি থেকে বাংলা ও হিন্দিতে অনুবাদ',
        titleHi: '20 कौशल-प्रशिक्षण गाइड का अंग्रेजी से हिंदी और बंगाली में अनुवाद',
        description:
          'Simple, easy-to-read translations tailored for rural vocational learners without complex jargon.',
        projectType: 'digital',
        budgetMinInr: 3500,
        budgetMaxInr: 6000,
        state: 'West Bengal',
        district: 'Kolkata',
        city: 'Kolkata',
        pincode: '700029',
        locationAddress: 'Remote',
        lat: 22.5726,
        lng: 88.3639,
        deadline: daysFromNow(20),
        status: 'open',
        applicantsCount: 0,
        isFeatured: false,
      },
      {
        clientId: clientSaurav.id,
        categoryId: catBySlug['handicrafts-and-art'].id,
        title: 'Bankura Dokra Brassware Craft Documentation & Catalog Shoot',
        titleBn: 'বাঁকুড়ার ডোকরা শিল্পের ডকুমেন্টেশন ও ক্যাটালগ',
        titleHi: 'बांकुरा डोकरा पीतल शिल्प प्रलेखन और कैटलॉग शूट',
        description: 'Completed pilot project documenting Dariapur Dokra artisans and producing a 20-item catalog.',
        projectType: 'hybrid',
        budgetMinInr: 5500,
        budgetMaxInr: 7000,
        state: 'West Bengal',
        district: 'Bankura',
        city: 'Bishnupur',
        pincode: '722122',
        locationAddress: 'Bishnupur, Bankura',
        lat: 23.0736,
        lng: 87.3199,
        deadline: daysFromNow(-5),
        status: 'completed',
        applicantsCount: 1,
        isFeatured: false,
      },
    ])
    .returning();

  // Link gig skills
  await db.insert(schema.gigSkills).values([
    { gigId: insertedGigs[0].id, skillId: skillBySlug['terracotta-craft'].id },
    { gigId: insertedGigs[0].id, skillId: skillBySlug['artisan-sourcing'].id },
    { gigId: insertedGigs[0].id, skillId: skillBySlug['catalog-photography'].id },
    { gigId: insertedGigs[1].id, skillId: skillBySlug['voice-acting-bengali'].id },
    { gigId: insertedGigs[2].id, skillId: skillBySlug['soil-sampling'].id },
    { gigId: insertedGigs[2].id, skillId: skillBySlug['field-data-collection'].id },
    { gigId: insertedGigs[3].id, skillId: skillBySlug['bengali-typing'].id },
    { gigId: insertedGigs[3].id, skillId: skillBySlug['excel-data-entry'].id },
    { gigId: insertedGigs[4].id, skillId: skillBySlug['field-data-collection'].id },
    { gigId: insertedGigs[4].id, skillId: skillBySlug['market-research'].id },
    { gigId: insertedGigs[5].id, skillId: skillBySlug['catalog-photography'].id },
    { gigId: insertedGigs[6].id, skillId: skillBySlug['hindi-translation'].id },
    { gigId: insertedGigs[7].id, skillId: skillBySlug['terracotta-craft'].id },
  ]);

  // 8. Bids (1 pending, 1 voice bid, 1 completed)
  const [bidPending, bidVoice, bidCompleted] = await db
    .insert(schema.bids)
    .values([
      {
        gigId: insertedGigs[0].id,
        workerId: workerArjun.id,
        proposedBudgetInr: 6000,
        deliveryDays: 10,
        proposalText:
          'I live 15 minutes from Panchmura terracotta cluster and know the master potter families directly. I can shortlist 25 pieces, shoot daylight photos, and arrange protective straw packaging.',
        inputLanguage: 'en',
        isVoiceBid: false,
        status: 'pending',
        statusHistory: [{ status: 'pending', timestamp: now.toISOString(), note: 'Proposal submitted' }],
      },
      {
        gigId: insertedGigs[1].id,
        workerId: workerPriya.id,
        proposedBudgetInr: 4000,
        deliveryDays: 7,
        proposalText:
          'Namaskar, I am Priya from Bolpur. I have recorded Bengali IVR scripts before using a condenser mic and can deliver all 15 clear audio lessons within 7 days.',
        originalTranscript:
          'নমস্কার, আমি বোলপুর থেকে প্রিয়া বলছি। আমার আগেও বাংলা ভয়েস ওভার করার অভিজ্ঞতা আছে এবং আমি ৭ দিনের মধ্যে ১৫টি পরিষ্কার অডিও লেসন জমা দিতে পারব।',
        translatedProposal:
          'Hello, I am Priya from Bolpur. I have prior experience in Bengali voice-over and can deliver all 15 clean audio lessons within 7 days.',
        inputLanguage: 'bn',
        isVoiceBid: true,
        status: 'in_progress',
        statusHistory: [
          { status: 'pending', timestamp: daysFromNow(-2).toISOString(), note: 'Voice bid submitted in Bengali' },
          { status: 'in_progress', timestamp: daysFromNow(-1).toISOString(), note: 'Shortlisted by client' },
        ],
      },
      {
        gigId: insertedGigs[7].id,
        workerId: workerArjun.id,
        proposedBudgetInr: 6500,
        deliveryDays: 7,
        proposalText: 'Ready to document the Dariapur Dokra cluster and deliver 20 crisp catalog photos.',
        inputLanguage: 'en',
        isVoiceBid: false,
        status: 'completed',
        statusHistory: [
          { status: 'pending', timestamp: daysFromNow(-16).toISOString(), note: 'Proposal submitted' },
          { status: 'accepted', timestamp: daysFromNow(-14).toISOString(), note: 'Accepted by client' },
          { status: 'completed', timestamp: daysFromNow(-4).toISOString(), note: 'Project completed' },
        ],
      },
    ])
    .returning();

  // 9. Completed Project, Milestone, Demo Payment, Payout, Review
  const [completedProject] = await db
    .insert(schema.projects)
    .values([
      {
        gigId: insertedGigs[7].id,
        bidId: bidCompleted.id,
        clientId: clientSaurav.id,
        workerId: workerArjun.id,
        title: 'Bankura Dokra Brassware Craft Documentation & Catalog Shoot',
        agreedBudgetInr: 6500,
        status: 'completed',
        startedAt: daysFromNow(-14),
        completedAt: daysFromNow(-4),
      },
    ])
    .returning();

  const [completedMilestone] = await db
    .insert(schema.milestones)
    .values([
      {
        projectId: completedProject.id,
        title: 'Complete Dokra Artisan Catalog & Artisan Notes',
        deliverables: '20 product photographs + artisan bio sheet',
        amountInr: 6500,
        dueDate: daysFromNow(-5),
        status: 'approved',
        proofOfWorkNote: 'Uploaded 20 daylight photos and verified artisan names/pricing sheet.',
        proofOfWorkUrl: 'https://images.unsplash.com/photo-1590422749897-47036da0b0ff?auto=format&fit=crop&w=800&q=80',
        submittedAt: daysFromNow(-5),
        approvedAt: daysFromNow(-4),
      },
    ])
    .returning();

  const [demoPayment] = await db
    .insert(schema.payments)
    .values([
      {
        projectId: completedProject.id,
        milestoneId: completedMilestone.id,
        clientId: clientSaurav.id,
        workerId: workerArjun.id,
        amountInr: 6500,
        platformFeeInr: 325,
        netWorkerAmountInr: 6175,
        provider: 'demo_gateway',
        isDemoMode: true,
        providerOrderId: 'demo_order_seed_001',
        providerPaymentId: 'demo_pay_seed_001',
        idempotencyKey: 'seed-payment-001',
        status: 'released',
        metadata: { label: 'DEMO MODE TRANSACTION — NOT REAL MONEY' },
      },
    ])
    .returning();

  const [demoPayout] = await db
    .insert(schema.payouts)
    .values([
      {
        workerId: workerArjun.id,
        paymentId: demoPayment.id,
        amountInr: 6175,
        method: 'demo_upi',
        destinationMasked: 'arjun***@okaxis (Demo)',
        isDemoMode: true,
        status: 'completed',
        referenceId: 'demo_payout_seed_001',
      },
    ])
    .returning();

  await db.insert(schema.transactions).values([
    {
      userId: clientSaurav.id,
      paymentId: demoPayment.id,
      type: 'debit',
      amountInr: 6500,
      description: '[DEMO MODE] Milestone payment released for Bankura Dokra Catalog Shoot',
      isDemoMode: true,
      status: 'completed',
    },
    {
      userId: workerArjun.id,
      paymentId: demoPayment.id,
      payoutId: demoPayout.id,
      type: 'credit',
      amountInr: 6175,
      description: '[DEMO MODE] Earnings credited (₹325 platform fee deducted)',
      isDemoMode: true,
      status: 'completed',
    },
  ]);

  await db.insert(schema.reviews).values([
    {
      projectId: completedProject.id,
      reviewerId: clientSaurav.id,
      revieweeId: workerArjun.id,
      rating: 5,
      comment: 'Arjun delivered crystal-clear photos of the Dokra pieces and helped us verify workshop capacity right on schedule.',
    },
  ]);

  // 10. Conversations, Messages, Notifications, Verification Request, Platform Settings
  const [conv] = await db
    .insert(schema.conversations)
    .values([
      {
        participantOneId: clientSaurav.id,
        participantTwoId: workerArjun.id,
        gigId: insertedGigs[0].id,
      },
    ])
    .returning();

  await db.insert(schema.messages).values([
    {
      conversationId: conv.id,
      senderId: clientSaurav.id,
      content: 'Hi Arjun, great to work with you again. Can you visit Panchmura this week for the terracotta pieces?',
      isRead: false,
    },
  ]);

  await db.insert(schema.notifications).values([
    {
      userId: workerArjun.id,
      type: 'new_message',
      title: 'New message from Saurav Sen',
      message: 'Saurav Sen sent you a message about Panchmura Terracotta sourcing.',
      linkUrl: '/worker/messages',
    },
    {
      userId: workerPriya.id,
      type: 'bid_shortlisted',
      title: 'Your Voice Bid was Shortlisted',
      message: 'GramVani Media Studio marked your Bengali voice-over bid as In Progress.',
      linkUrl: '/worker/bids',
    },
    {
      userId: clientSaurav.id,
      type: 'bid_received',
      title: 'New Proposal Received',
      message: 'Arjun Mondal submitted a ₹6,000 proposal on your Panchmura Terracotta gig.',
      linkUrl: '/client/applications',
    },
  ]);

  await db.insert(schema.verificationRequests).values([
    {
      userId: workerRamesh.id,
      verificationType: 'identity',
      documentLabel: 'Varanasi Block Survey Field ID Card',
      evidenceUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
      notes: 'Requesting identity & field surveyor verification for Varanasi soil sampling.',
      status: 'pending',
    },
  ]);

  await db.insert(schema.platformSettings).values([
    {
      key: 'platform_commission_percent',
      value: 5,
      description: 'Platform service fee percentage deducted on completed milestone payments.',
    },
    {
      key: 'voice_bid_max_seconds',
      value: 90,
      description: 'Maximum audio recording duration in seconds for Voice-to-Bid.',
    },
    {
      key: 'demo_mode_banner',
      value: true,
      description: 'Display explicit Demo Mode notices for sandboxed payments and fallback AI responses.',
    },
  ]);

  await db.insert(schema.auditLogs).values([
    {
      actorUserId: adminUser.id,
      action: 'database_seeded',
      entityType: 'system',
      entityId: 'seed',
      details: { message: 'Initial BharatSkill-Grid development seed completed' },
    },
  ]);

  return { seeded: true };
}

const isCli =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  (process.argv[1].endsWith('seed.ts') || process.argv[1].endsWith('seed.js'));

if (isCli) {
  seedDatabase()
    .then(async (res) => {
      console.log(res.seeded ? 'Database seeded successfully.' : 'Database already contains data; skipped seed.');
      await closeDb();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await closeDb();
      process.exit(1);
    });
}
