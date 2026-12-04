export type UserRole = 'worker' | 'client' | 'admin';

export type SupportedLanguage = 'en' | 'bn' | 'hi';

export type ProjectType = 'digital' | 'physical' | 'hybrid';

export type GigStatus = 'open' | 'in_progress' | 'completed' | 'cancelled' | 'paused';

export type BidStatus =
  | 'pending'
  | 'in_progress'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'
  | 'completed';

export type MilestoneStatus =
  | 'pending'
  | 'in_progress'
  | 'submitted'
  | 'approved'
  | 'revision_requested'
  | 'disputed';

export type PaymentStatus =
  | 'pending'
  | 'initiated'
  | 'paid'
  | 'held_by_provider'
  | 'released'
  | 'refunded'
  | 'failed'
  | 'disputed';

export type TrustTier = 'silver' | 'gold' | 'diamond';

export type AssistantRole =
  | 'rural_gig_guide'
  | 'contract_project_guide'
  | 'artisan_assistant'
  | 'student_career_assistant';

export const INDIAN_DISTRICTS = [
  { district: 'Bankura', state: 'West Bengal', lat: 23.2324, lng: 87.0716 },
  { district: 'Birbhum', state: 'West Bengal', lat: 23.8402, lng: 87.6186 },
  { district: 'Purulia', state: 'West Bengal', lat: 23.3322, lng: 86.3616 },
  { district: 'Murshidabad', state: 'West Bengal', lat: 24.1759, lng: 88.2802 },
  { district: 'Nadia', state: 'West Bengal', lat: 23.471, lng: 88.5565 },
  { district: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  { district: 'Howrah', state: 'West Bengal', lat: 22.5958, lng: 88.2636 },
  { district: 'Darjeeling', state: 'West Bengal', lat: 27.041, lng: 88.2663 },
  { district: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
  { district: 'Gaya', state: 'Bihar', lat: 24.7914, lng: 85.0002 },
  { district: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739 },
  { district: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { district: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { district: 'Udaipur', state: 'Rajasthan', lat: 24.5854, lng: 73.7125 },
  { district: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { district: 'Nashik', state: 'Maharashtra', lat: 19.9975, lng: 73.7898 },
  { district: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { district: 'Mysuru', state: 'Karnataka', lat: 12.2958, lng: 76.6394 },
  { district: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362 },
  { district: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 }
] as const;

export const GIG_CATEGORIES = [
  'Digital Services',
  'Handicrafts and Art',
  'Agriculture',
  'Field Surveys',
  'Soil Testing',
  'Voice-over',
  'Content Writing',
  'Data Entry',
  'Local Research',
  'Product Sourcing',
  'Photography',
  'Regional Services',
] as const;
