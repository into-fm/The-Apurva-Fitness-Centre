
import React, { useState, useEffect } from 'react';
import { ClientView } from './components/ClientView';
import { AdminView } from './components/AdminView';
import { AuthPage } from './components/AuthPage';
import { User, ClassSession, Trainer, ClassTemplate, MembershipPlan, Language, ChatMessage, ClassType, ClassStatus, Notification, SystemSettings, CustomFieldDefinition, UserLog } from './types';
import { Button } from './components/Button';

// --- MOCK DATA ---
const MOCK_TRAINERS: Trainer[] = [
  { id: 't1', name: 'Sarah Jenkins', specialties: [ClassType.YOGA, ClassType.PILATES], description: 'Expert in Hatha and Vinyasa yoga with 10 years of experience.', photoUrl: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=200' },
  { id: 't2', name: 'Mike Ross', specialties: [ClassType.HIIT, ClassType.BOXING], description: 'High energy interval training coach focused on strength and conditioning.', photoUrl: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&q=80&w=200' },
  { id: 't3', name: 'Elena Voronina', specialties: [ClassType.GYM], description: 'Personal trainer specializing in functional movement.', photoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200' }
];

const MOCK_TEMPLATES: ClassTemplate[] = [
  { id: 'tmp1', name: 'Morning Flow', type: ClassType.YOGA, defaultDuration: 60, defaultCapacity: 15, description: 'Awaken your body with gentle movements.', photoUrl: 'https://images.unsplash.com/photo-1544367563-12123d8965cd?auto=format&fit=crop&q=80&w=600' },
  { id: 'tmp2', name: 'Power HIIT', type: ClassType.HIIT, defaultDuration: 45, defaultCapacity: 10, description: 'Intense cardio bursts.', photoUrl: 'https://images.unsplash.com/photo-1601422407692-ec4ee6265b5d?auto=format&fit=crop&q=80&w=600' }
];

const MOCK_PLANS: MembershipPlan[] = [
  { id: 'p1', name: 'Casual Pass', durationMonths: 1, maxPeople: 1, price: 1500000, currency: 'IDR', description: 'Access for 1 month' },
  { id: 'p2', name: 'Lifestyle Annual', durationMonths: 12, maxPeople: 1, price: 15000000, currency: 'IDR', description: 'Full access for a year' },
  { id: 'p3', name: 'Couple Retreat', durationMonths: 1, maxPeople: 2, price: 2500000, currency: 'IDR', description: 'For two people' }
];

const MOCK_CLASSES: ClassSession[] = [
  { 
    id: 'c1', name: 'Sunrise Yoga', trainer: 'Sarah Jenkins', type: ClassType.YOGA, 
    startTime: new Date(new Date().setHours(7, 0, 0, 0)).toISOString(), 
    durationMinutes: 60, capacity: 15, attendees: [], pendingAttendees: [], waitlist: [], isPaid: false,
    description: 'Start your day with mindfulness on the ocean deck.',
    photoUrl: 'https://images.unsplash.com/photo-1544367563-12123d8965cd?auto=format&fit=crop&q=80&w=600',
    status: ClassStatus.AVAILABLE,
    location: { name: "Ocean Deck", description: "Open air deck facing the beach" },
    feedback: []
  },
  { 
    id: 'c2', name: 'Boxing Basics', trainer: 'Mike Ross', type: ClassType.BOXING, 
    startTime: new Date(new Date().setHours(10, 0, 0, 0)).toISOString(), 
    durationMinutes: 60, capacity: 8, attendees: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8'], pendingAttendees: [], waitlist: [], isPaid: true,
    description: 'Learn the fundamentals of boxing.',
    photoUrl: 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&q=80&w=600',
    status: ClassStatus.FULL,
    location: { name: "Boxing Ring", description: "Main gym floor area" },
    feedback: []
  },
  { 
    id: 'c3', name: 'Evening HIIT', trainer: 'Mike Ross', type: ClassType.HIIT, 
    startTime: new Date(new Date().setHours(18, 0, 0, 0)).toISOString(), 
    durationMinutes: 45, capacity: 12, attendees: [], pendingAttendees: [], waitlist: [], isPaid: false,
    description: 'Burn calories fast.',
    photoUrl: 'https://images.unsplash.com/photo-1601422407692-ec4ee6265b5d?auto=format&fit=crop&q=80&w=600',
    status: ClassStatus.CANCELLED,
    location: { name: "Studio 1", description: "Air conditioned studio" },
    feedback: []
  }
];

const MOCK_NOTIFICATIONS: Notification[] = [
    { id: 'n1', title: 'Class Cancelled', message: 'Evening HIIT has been cancelled due to weather.', type: 'warning', isRead: false, timestamp: new Date().toISOString() },
    { id: 'n2', title: 'Welcome!', message: 'Thanks for joining The Apurva Fitness.', type: 'success', isRead: true, timestamp: new Date().toISOString() }
];

const MOCK_CUSTOM_FIELDS: CustomFieldDefinition[] = [
    { id: 'cf1', label: 'Room Number', type: 'text' },
    { id: 'cf2', label: 'Dietary Restrictions', type: 'text' },
    { id: 'cf3', label: 'Injury History', type: 'text' }
];

// Base User Template
const BASE_CLIENT: User = {
  id: 'u1', name: 'Alex Guest', email: 'guest@kempinski.com', role: 'client',
  photoUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200', phone: '+62812345678',
  subscription: { id: 'sub1', name: 'Lifestyle Annual', credits: 10, expiryDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(), type: 'hybrid', isUnlimited: false },
  stats: [{ date: '2023-10-01', weight: 75.5 }, { date: '2023-10-15', weight: 74.8 }],
  chatHistory: [{ id: 'm1', sender: 'admin', text: 'Welcome to Apurva Fitness!', timestamp: new Date().toISOString() }],
  notifications: MOCK_NOTIFICATIONS,
  gamification: { streakDays: 3, totalClasses: 12, badges: ['Early Bird', 'Yoga Master'], level: 'Bronze' },
  tags: ['VIP', 'In-House'], customFields: { 'cf1': '1042' }, logs: []
};

const BASE_ADMIN: User = {
    ...BASE_CLIENT, id: 'admin1', name: 'Staff Admin', email: 'staff@kempinski.com', role: 'admin', photoUrl: 'https://ui-avatars.com/api/?name=Admin&background=c5a880&color=000'
};

const MOCK_USERS: User[] = [BASE_CLIENT, { ...BASE_CLIENT, id: 'u2', name: 'Jessica Doe', email: 'jess@test.com' }];

const App: React.FC = () => {
  // Global State (Simulating Database)
  const [currentUser, setCurrentUser] = useState<User | null>(null); // Null = Not Logged In
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [classes, setClasses] = useState<ClassSession[]>(MOCK_CLASSES);
  const [trainers, setTrainers] = useState<Trainer[]>(MOCK_TRAINERS);
  const [templates, setTemplates] = useState<ClassTemplate[]>(MOCK_TEMPLATES);
  const [membershipPlans, setMembershipPlans] = useState<MembershipPlan[]>(MOCK_PLANS);
  const [language, setLanguage] = useState<Language>('en');
  const [customFieldDefs, setCustomFieldDefs] = useState<CustomFieldDefinition[]>(MOCK_CUSTOM_FIELDS);

  const [settings, setSettings] = useState<SystemSettings>({
      bookingWindowDays: 7, cancellationWindowHours: 4, maxNoShows: 3, allowGuestBooking: true, autoPromoteWaitlist: true
  });

  // Authentication Handler
  const handleLogin = (email: string, role: 'client' | 'admin') => {
      // PROTOTYPE LOGIC: 
      // Instead of real backend validation, we accept the email and simulate a user profile
      const userTemplate = role === 'admin' ? BASE_ADMIN : BASE_CLIENT;
      const loggedInUser = { ...userTemplate, email: email, name: email.split('@')[0] };
      
      setCurrentUser(loggedInUser);
      // Ensure this user exists in our "database"
      if (!users.find(u => u.id === loggedInUser.id)) {
          setUsers([...users, loggedInUser]);
      }
  };

  const handleLogout = () => {
      setCurrentUser(null);
  };

  // --- Handlers from ClientView/AdminView ---
  const handleBookClass = (classId: string, guestCount: number = 0) => {
    if(!currentUser) return;
    const targetClassIndex = classes.findIndex(c => c.id === classId);
    if (targetClassIndex === -1) return;
    const targetClass = classes[targetClassIndex];
    if (targetClass.status === ClassStatus.CANCELLED) return alert("Class cancelled.");
    
    const updatedClass = { ...targetClass, attendees: [...targetClass.attendees, currentUser.id] };
    if (updatedClass.attendees.length >= updatedClass.capacity) updatedClass.status = ClassStatus.FULL;
    
    const newClasses = [...classes];
    newClasses[targetClassIndex] = updatedClass;
    setClasses(newClasses);
    alert("Booked successfully!");
  };

  // --- RENDER ---
  
  // 1. Protection: If no user, show Auth Page
  if (!currentUser) {
      return <AuthPage onLoginSuccess={handleLogin} />;
  }

  // 2. Routing: Show Admin or Client view based on role
  return (
    <>
      {currentUser.role === 'client' ? (
        <div className="relative h-full">
            <ClientView 
                currentUser={currentUser} 
                classes={classes} 
                trainers={trainers} 
                language={language}
                setLanguage={setLanguage}
                settings={settings}
                onBook={handleBookClass}
                onCancel={(id) => setClasses(classes.map(c => c.id === id ? {...c, attendees: c.attendees.filter(a => a !== currentUser.id)} : c))} 
                onUpdateStats={(s) => setCurrentUser({...currentUser, stats: [...currentUser.stats, { date: new Date().toISOString().split('T')[0], weight: s.weight }]})}
                onUpdateProfile={(name, photoUrl) => setCurrentUser({...currentUser, name, photoUrl})}
                onSendMessage={() => {}}
                onRateClass={() => {}}
                onJoinWaitlist={() => {}}
                onLeaveWaitlist={() => {}}
                onLogout={handleLogout}
            />
        </div>
      ) : (
        <div className="relative h-full">
            <AdminView 
                currentUser={currentUser}
                users={users} 
                classes={classes} 
                trainers={trainers} 
                templates={templates}
                membershipPlans={membershipPlans}
                language={language}
                settings={settings}
                setSettings={setSettings}
                setLanguage={setLanguage}
                customFieldDefs={customFieldDefs}
                setCustomFieldDefs={setCustomFieldDefs}
                onCheckIn={async () => ({ success: true, message: "Checked In" })}
                onAddClass={(c) => setClasses([...classes, c])}
                onDeleteClass={(id) => setClasses(classes.filter(c => c.id !== id))}
                onAddClient={(u) => setUsers([...users, u])}
                onUpdateClient={(u) => setUsers(users.map(old => old.id === u.id ? u : old))}
                onAddTrainer={(t) => setTrainers([...trainers, t])}
                onUpdateTrainer={(t) => setTrainers(trainers.map(old => old.id === t.id ? t : old))}
                onAddTemplate={(t) => setTemplates([...templates, t])}
                onUpdateTemplate={(t) => setTemplates(templates.map(old => old.id === t.id ? t : old))}
                onAddMembershipPlan={(p) => setMembershipPlans([...membershipPlans, p])}
                onUpdateMembershipPlan={(p) => setMembershipPlans(membershipPlans.map(old => old.id === p.id ? p : old))}
                onApproveRequest={() => {}}
                onRemoveClientFromClass={(cid, uid) => setClasses(classes.map(c => c.id === cid ? {...c, attendees: c.attendees.filter(a => a !== uid)} : c))}
                onSendMessage={() => {}}
                onBroadcast={() => {}}
                onAdminAddClientToClass={() => {}}
                onAdminRescheduleClient={() => {}}
                onLogout={handleLogout}
            />
        </div>
      )}
    </>
  );
};

export default App;
