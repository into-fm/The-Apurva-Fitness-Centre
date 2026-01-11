
export type Role = 'client' | 'admin' | 'manager' | 'trainer' | 'front_desk';
export type Language = 'en' | 'id' | 'ru' | 'zh' | 'ja' | 'ko' | 'fr' | 'de';

export enum ClassType {
  YOGA = 'Yoga',
  HIIT = 'HIIT',
  BOXING = 'Boxing',
  PILATES = 'Pilates',
  GYM = 'Open Gym'
}

export enum ClassStatus {
  AVAILABLE = 'available',
  FULL = 'full',
  WAITLIST = 'waitlist',
  CANCELLED = 'cancelled'
}

export interface SystemSettings {
  bookingWindowDays: number; // How far in advance can they book
  cancellationWindowHours: number; // Hours before class to cancel without penalty
  maxNoShows: number; // Max no-shows before auto-ban
  allowGuestBooking: boolean;
  autoPromoteWaitlist: boolean;
}

export interface MembershipPlan {
  id: string;
  name: string; // e.g. "Individual 1 Month", "Couple 1 Year"
  durationMonths: number;
  maxPeople: number;
  price: number;
  currency: string;
  description?: string;
}

export interface Subscription {
  id: string;
  name: string; 
  credits: number; 
  expiryDate: string;
  type: 'hybrid' | 'gym-only' | 'class-only';
  isUnlimited: boolean;
  planId?: string;
}

export interface UserStats {
  date: string;
  weight: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'admin';
  text: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  isRead: boolean;
  timestamp: string;
}

export interface GamificationProfile {
  streakDays: number;
  totalClasses: number;
  badges: string[]; // e.g., 'Early Bird', 'Warrior'
  level: string;
}

// New: For Activity Logs
export interface UserLog {
  id: string;
  action: 'register' | 'login' | 'booking' | 'check-in' | 'purchase' | 'update' | 'note';
  details: string;
  timestamp: string;
  performedBy?: string; // If null, system or self
}

// New: For Custom Fields Configuration
export interface CustomFieldDefinition {
  id: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean';
}

export interface User {
  id: string;
  name: string;
  role: Role;
  photoUrl: string;
  email: string;
  phone: string;
  password?: string; // Mock password
  subscription?: Subscription;
  stats: UserStats[]; // Progress tracking
  chatHistory: ChatMessage[];
  notifications: Notification[]; 
  gamification: GamificationProfile;
  tags: string[]; // Segmentation tags
  customFields: Record<string, any>; // Key (def id) -> Value
  logs: UserLog[]; // History of events
}

export interface ClassLocation {
  name: string; // e.g. "Yoga Pavilion"
  description: string; // e.g. "Outdoor deck by the cliff"
  lat?: number;
  lng?: number;
}

export interface ClassFeedback {
  userId: string;
  rating: number; // 1-5
  comment?: string;
  difficulty?: 'easy' | 'perfect' | 'hard';
}

export interface ClassSession {
  id: string;
  groupId?: string; // New: To link recurring classes
  name: string;
  description?: string; // New
  photoUrl?: string; // New
  trainer: string;
  type: ClassType;
  startTime: string; 
  durationMinutes: number;
  capacity: number;
  attendees: string[]; 
  pendingAttendees: string[];
  waitlist: string[]; // New: Waitlist array
  isPaid: boolean;
  status: ClassStatus; // New
  location: ClassLocation; // New
  feedback: ClassFeedback[]; // New
}

export interface ClassTemplate {
  id: string;
  name: string;
  description?: string; // New
  photoUrl?: string; // New
  type: ClassType;
  defaultDuration: number;
  defaultCapacity: number;
}

export interface Trainer {
  id: string;
  name: string;
  specialties: ClassType[];
  description?: string; // New
  photoUrl?: string; // New
}

export interface Booking {
  id: string;
  userId: string;
  classId: string;
  status: 'confirmed' | 'pending' | 'waitlist' | 'cancelled';
  guestCount: number; // New: For multi-guest booking
  timestamp: string;
}

export interface SalesReportData {
  date: string;
  revenue: number;
  subscriptionsSold: number;
}
