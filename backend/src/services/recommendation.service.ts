import { eq, inArray } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';

export interface GigRecommendationItem {
  gigId: number;
  score: number;
  scoringModel: 'heuristic_v1';
  disclaimer: string;
  breakdown: {
    districtMatch: number;
    categoryMatch: number;
    skillsMatch: number;
    projectTypeMatch: number;
    budgetCompatibility: number;
    verifiedClient: number;
  };
  matchingSkills: string[];
  reasons: string[];
  gig: typeof schema.gigs.$inferSelect & {
    categoryNameEn?: string;
    categoryNameBn?: string;
    categoryNameHi?: string;
    clientName?: string;
    clientVerified?: boolean;
    skills: string[];
  };
}

export async function getRecommendedGigsForWorker(userId: number, limit = 10): Promise<GigRecommendationItem[]> {
  const db = getDb();

  const [workerProfile] = await db
    .select()
    .from(schema.workerProfiles)
    .where(eq(schema.workerProfiles.userId, userId))
    .limit(1);

  const workerSkillRows = await db
    .select({
      skillId: schema.userSkills.skillId,
      nameEn: schema.skills.nameEn,
    })
    .from(schema.userSkills)
    .innerJoin(schema.skills, eq(schema.userSkills.skillId, schema.skills.id))
    .where(eq(schema.userSkills.userId, userId));

  const workerSkillIds = new Set(workerSkillRows.map((s) => s.skillId));

  const openGigs = await db
    .select()
    .from(schema.gigs)
    .where(eq(schema.gigs.status, 'open'));

  if (openGigs.length === 0) return [];

  const gigIds = openGigs.map((g) => g.id);
  const clientIds = Array.from(new Set(openGigs.map((g) => g.clientId)));

  const [allCategories, allGigSkills, allClients, allClientProfiles] = await Promise.all([
    db.select().from(schema.categories),
    db
      .select({
        gigId: schema.gigSkills.gigId,
        skillId: schema.gigSkills.skillId,
        skillName: schema.skills.nameEn,
      })
      .from(schema.gigSkills)
      .innerJoin(schema.skills, eq(schema.gigSkills.skillId, schema.skills.id))
      .where(inArray(schema.gigSkills.gigId, gigIds)),
    db
      .select({ id: schema.users.id, name: schema.users.name })
      .from(schema.users)
      .where(inArray(schema.users.id, clientIds)),
    db
      .select()
      .from(schema.clientProfiles)
      .where(inArray(schema.clientProfiles.userId, clientIds)),
  ]);

  const catMap = Object.fromEntries(allCategories.map((c) => [c.id, c]));
  const clientMap = Object.fromEntries(allClients.map((c) => [c.id, c]));
  const clientProfileMap = Object.fromEntries(allClientProfiles.map((c) => [c.userId, c]));

  const skillsByGig = new Map<number, Array<{ skillId: number; skillName: string }>>();
  for (const gs of allGigSkills) {
    const arr = skillsByGig.get(gs.gigId) ?? [];
    arr.push({ skillId: gs.skillId, skillName: gs.skillName });
    skillsByGig.set(gs.gigId, arr);
  }

  const recommendations: GigRecommendationItem[] = openGigs.map((gig) => {
    const gigSkillList = skillsByGig.get(gig.id) ?? [];
    const cat = catMap[gig.categoryId];
    const clientUser = clientMap[gig.clientId];
    const clientProf = clientProfileMap[gig.clientId];

    // 1. District match (+15)
    const districtMatch =
      workerProfile?.district &&
      gig.district.toLowerCase() === workerProfile.district.toLowerCase()
        ? 15
        : workerProfile?.state && gig.state.toLowerCase() === workerProfile.state.toLowerCase()
          ? 7
          : 0;

    // 2. Preferred category match (+20)
    const categoryMatch =
      workerProfile?.preferredCategoryId && workerProfile.preferredCategoryId === gig.categoryId
        ? 20
        : 0;

    // 3. Skills match (+25 max)
    const matchingSkills = gigSkillList
      .filter((s) => workerSkillIds.has(s.skillId))
      .map((s) => s.skillName);

    let skillsMatch = 0;
    if (gigSkillList.length > 0 && matchingSkills.length > 0) {
      skillsMatch = Math.round((matchingSkills.length / gigSkillList.length) * 25);
    }

    // 4. Project type match (+15)
    let projectTypeMatch = 0;
    if (workerProfile?.preferredProjectType) {
      if (workerProfile.preferredProjectType === gig.projectType) {
        projectTypeMatch = 15;
      } else if (workerProfile.preferredProjectType === 'hybrid' || gig.projectType === 'hybrid') {
        projectTypeMatch = 10;
      }
    }

    // 5. Budget compatibility (+15)
    let budgetCompatibility = 0;
    const minW = workerProfile?.minBudgetInr ?? 500;
    const maxW = workerProfile?.maxBudgetInr ?? 50000;
    if (gig.budgetMaxInr >= minW && gig.budgetMinInr <= maxW) {
      budgetCompatibility = 15;
    }

    // 6. Verified client (+10)
    const verifiedClient = clientProf?.isVerifiedClient ? 10 : 0;

    const totalScore = Math.min(
      100,
      districtMatch + categoryMatch + skillsMatch + projectTypeMatch + budgetCompatibility + verifiedClient
    );

    const reasons: string[] = [];
    if (districtMatch === 15) reasons.push(`Located in your district (${gig.district})`);
    else if (districtMatch > 0) reasons.push(`In your state (${gig.state})`);
    if (categoryMatch > 0 && cat) reasons.push(`Matches your preferred category (${cat.nameEn})`);
    if (matchingSkills.length > 0) reasons.push(`Matches ${matchingSkills.length} of your skills: ${matchingSkills.join(', ')}`);
    if (projectTypeMatch > 0) reasons.push(`Compatible ${gig.projectType} work mode`);
    if (budgetCompatibility > 0) reasons.push(`Budget ₹${gig.budgetMinInr}–₹${gig.budgetMaxInr} fits your target range`);
    if (verifiedClient > 0) reasons.push('Posted by a verified client');

    return {
      gigId: gig.id,
      score: totalScore,
      scoringModel: 'heuristic_v1',
      disclaimer: 'Transparent heuristic match score based on stored profile preferences and gig attributes.',
      breakdown: {
        districtMatch,
        categoryMatch,
        skillsMatch,
        projectTypeMatch,
        budgetCompatibility,
        verifiedClient,
      },
      matchingSkills,
      reasons,
      gig: {
        ...gig,
        categoryNameEn: cat?.nameEn,
        categoryNameBn: cat?.nameBn,
        categoryNameHi: cat?.nameHi,
        clientName: clientProf?.organizationName || clientUser?.name || 'Client',
        clientVerified: Boolean(clientProf?.isVerifiedClient),
        skills: gigSkillList.map((s) => s.skillName),
      },
    };
  });

  recommendations.sort((a, b) => b.score - a.score);
  return recommendations.slice(0, limit);
}
