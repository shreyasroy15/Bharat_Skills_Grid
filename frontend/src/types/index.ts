export type UserRole = 'worker' | 'client' | 'admin';
export type SupportedLanguage = 'en' | 'bn' | 'hi';
export type ProjectType = 'digital' | 'physical' | 'hybrid';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  activeViewRole: UserRole;
  preferredLanguage: SupportedLanguage;
  avatarUrl?: string;
  isEmailVerified?: boolean;
}

export interface Category {
  id: number;
  slug: string;
  nameEn: string;
  nameBn: string;
  nameHi: string;
  description?: string;
  icon?: string;
  projectMode?: string;
}

export interface Skill {
  id: number;
  slug: string;
  nameEn: string;
  nameBn?: string;
  nameHi?: string;
  categoryId?: number;
}

export interface Gig {
  id: number;
  clientId: number;
  categoryId: number;
  title: string;
  titleBn?: string;
  titleHi?: string;
  description: string;
  descriptionBn?: string;
  descriptionHi?: string;
  projectType: ProjectType;
  budgetMinInr: number;
  budgetMaxInr: number;
  state: string;
  district: string;
  city?: string;
  pincode?: string;
  locationAddress?: string;
  lat?: number;
  lng?: number;
  deadline: string;
  status: string;
  applicantsCount: number;
  isFeatured?: boolean;
  milestoneTemplates?: Array<{
    title: string;
    deliverables: string;
    amountInr: number;
    dueDate?: string;
  }>;
  createdAt: string;
  category?: { id: number; nameEn: string; nameBn: string; nameHi: string };
  client?: { id: number; name: string; avgRating: number; isVerified: boolean; bio?: string; district?: string };
  skills?: Array<{ id?: number; skillId?: number; nameEn: string; nameBn?: string; nameHi?: string }>;
}

export const INDIAN_DISTRICTS = [
  { district: 'Bankura', state: 'West Bengal', lat: 23.2324, lng: 87.0716 },
  { district: 'Birbhum', state: 'West Bengal', lat: 23.8402, lng: 87.6186 },
  { district: 'Purulia', state: 'West Bengal', lat: 23.3322, lng: 86.3616 },
  { district: 'Murshidabad', state: 'West Bengal', lat: 24.1759, lng: 88.2802 },
  { district: 'Nadia', state: 'West Bengal', lat: 23.471, lng: 88.5565 },
  { district: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  { district: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739 },
  { district: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { district: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
  { district: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { district: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { district: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { district: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362 },
  { district: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 },
];
