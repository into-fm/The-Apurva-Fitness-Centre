
import React, { useState, useEffect } from 'react';
import { User, ClassSession, ChatMessage, Language, ClassType, Trainer, ClassStatus, Notification, SystemSettings } from '../types';
import { Button } from './Button';
import { MonthCalendar } from './MonthCalendar';
import { getTranslation } from '../translations';
import { 
  QrCode, Calendar, Clock, User as UserIcon, CheckCircle, 
  X, Bell, MessageSquare, Activity, Send, Trash2, Edit2, Camera, CalendarPlus, Globe, Filter, Info, MapPin, Star, Flame, Award, Users, AlertCircle, Download, Share, PlusSquare, LogOut
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface ClientViewProps {
  currentUser: User;
  classes: ClassSession[];
  trainers?: Trainer[]; // New prop
  language: Language;
  settings: SystemSettings;
  setLanguage: (lang: Language) => void;
  onBook: (classId: string, guestCount: number) => void;
  onCancel: (classId: string) => void;
  onUpdateStats: (stats: {weight: number}) => void;
  onUpdateProfile: (name: string, photoUrl: string) => void;
  onSendMessage: (text: string) => void;
  onRateClass: (classId: string, rating: number, comment: string) => void;
  onJoinWaitlist: (classId: string) => void;
  onLeaveWaitlist: (classId: string) => void;
  onLogout: () => void;
}

export const ClientView: React.FC<ClientViewProps> = ({ 
  currentUser, classes, trainers = [], language, settings, setLanguage, onBook, onCancel, onUpdateStats, onUpdateProfile, onSendMessage, onRateClass, onJoinWaitlist, onLeaveWaitlist, onLogout
}) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'schedule' | 'profile' | 'chat'>('dashboard');
  const [msgText, setMsgText] = useState("");
  const [classTypeFilter, setClassTypeFilter] = useState<string>("ALL");
  
  // PWA Install State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);

  // Profile State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(currentUser.name);
  const [editPhoto, setEditPhoto] = useState(currentUser.photoUrl);
  const [weightInput, setWeightInput] = useState("");

  // Booking & Modal State
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedClass, setSelectedClass] = useState<ClassSession | null>(null);
  const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);
  const [bookingGuestCount, setBookingGuestCount] = useState(0);

  // Notification State
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = currentUser.notifications.filter(n => !n.isRead).length;

  // Feedback State
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [ratingClassId, setRatingClassId] = useState<string | null>(null);
  const [ratingValue, setRatingValue] = useState(0);
  const [ratingComment, setRatingComment] = useState("");

  const t = (key: any) => getTranslation(language, key);

  useEffect(() => {
    // Listen for PWA install prompt
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstallBtn(false);
    }
    setDeferredPrompt(null);
  };

  const upcomingBookings = classes.filter(c => 
    c.attendees.includes(currentUser.id) || c.pendingAttendees.includes(currentUser.id) || c.waitlist.includes(currentUser.id)
  );
  
  const visitsThisMonth = upcomingBookings.filter(c => {
      const d = new Date(c.startTime);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && d < now && c.attendees.includes(currentUser.id);
  }).length; 

  const handleStatsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateStats({ weight: Number(weightInput) });
    setWeightInput("");
    alert("Weight updated!");
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(editName, editPhoto);
    setIsEditingProfile(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setEditPhoto(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  const addToGoogleCalendar = (cls: ClassSession) => {
      const startTime = new Date(cls.startTime);
      const endTime = new Date(startTime.getTime() + cls.durationMinutes * 60000);
      const formatTime = (date: Date) => date.toISOString().replace(/-|:|\.\d\d\d/g, "");
      const url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(cls.name)}&dates=${formatTime(startTime)}/${formatTime(endTime)}&details=${encodeURIComponent(`Class with ${cls.trainer}`)}&location=${encodeURIComponent(cls.location?.name || 'The Apurva Kempinski Bali')}`;
      window.open(url, '_blank');
  };

  const downloadICS = (cls: ClassSession) => {
      const startTime = new Date(cls.startTime);
      const endTime = new Date(startTime.getTime() + cls.durationMinutes * 60000);
      
      const formatDate = (date: Date) => {
          return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      };

      const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//ApurvaFitness//EN
BEGIN:VEVENT
UID:${cls.id}@apurvafitness.com
DTSTAMP:${formatDate(new Date())}
DTSTART:${formatDate(startTime)}
DTEND:${formatDate(endTime)}
SUMMARY:${cls.name} with ${cls.trainer}
DESCRIPTION:${cls.description || 'Fitness Class'}
LOCATION:${cls.location?.name || 'The Apurva Kempinski Bali'}
END:VEVENT
END:VCALENDAR`;

      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.setAttribute('download', `${cls.name.replace(/\s+/g, '_')}.ics`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  // Logic to enforce policy
  const canCancel = (startTime: string) => {
      const start = new Date(startTime);
      const now = new Date();
      const diffHours = (start.getTime() - now.getTime()) / (1000 * 60 * 60);
      return diffHours >= settings.cancellationWindowHours;
  };

  const handleAttemptCancel = (cls: ClassSession) => {
      if (canCancel(cls.startTime)) {
          if (confirm("Are you sure you want to cancel?")) {
              onCancel(cls.id);
          }
      } else {
          alert(`${t('policy_restriction')} (${settings.cancellationWindowHours}h)`);
      }
  };

  // Filter classes for the calendar view
  const filteredClasses = classes.filter(c => classTypeFilter === "ALL" || c.type === classTypeFilter);

  const calendarEvents = filteredClasses.map(c => {
      let color = 'bg-gray-700 text-white';
      if (c.status === ClassStatus.FULL) color = 'bg-red-900/50 text-red-200 border border-red-800';
      else if (c.status === ClassStatus.CANCELLED) color = 'bg-gray-800 text-gray-500 line-through';
      else if (c.isPaid) color = 'bg-[#c5a880] text-black';
      
      return {
          date: c.startTime.split('T')[0],
          type: c.name,
          color
      };
  });

  const getClassesForDate = (date: Date) => {
      const dateStr = date.toISOString().split('T')[0];
      return filteredClasses.filter(c => c.startTime.startsWith(dateStr));
  };

  const handleDayClick = (date: Date) => {
      setSelectedDate(date);
  };

  const getTrainerByName = (name: string) => {
      return trainers.find(t => t.name === name);
  };

  const submitRating = () => {
      if(ratingClassId) {
          onRateClass(ratingClassId, ratingValue, ratingComment);
          setFeedbackModalOpen(false);
          setRatingClassId(null);
          setRatingValue(0);
          setRatingComment("");
      }
  };

  return (
    <div className="flex flex-col h-full bg-[#111111] text-gray-100 font-sans">
      {/* Header */}
      <header className="bg-[#1c1c1c] shadow-md border-b border-[#333] p-4 sticky top-0 z-10 safe-area-top">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded bg-[#c5a880] flex items-center justify-center overflow-hidden text-black font-serif font-bold text-lg shadow-lg">
                AK
            </div>
            <div>
              <h1 className="font-serif font-bold text-[#c5a880] leading-tight text-lg">The Apurva</h1>
              <span className="text-xs text-gray-400 tracking-widest uppercase">Kempinski Bali</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
             <div className="relative">
               <Globe size={16} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
               <select 
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Language)}
                  className="bg-[#1c1c1c] border border-gray-700 text-xs text-gray-300 rounded-md pl-8 pr-2 py-1 outline-none focus:border-[#c5a880] appearance-none"
               >
                  <option value="en">EN</option>
                  <option value="id">ID</option>
                  <option value="ru">RU</option>
                  <option value="zh">ZH</option>
               </select>
             </div>
             
             {/* Notification Bell */}
             <div className="relative">
                 <button onClick={() => setShowNotifications(!showNotifications)} className="relative p-2 text-gray-400 hover:text-[#c5a880]">
                    <Bell size={20} />
                    {unreadCount > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>}
                 </button>
                 {showNotifications && (
                     <div className="absolute right-0 mt-2 w-64 bg-[#1c1c1c] border border-[#333] rounded-lg shadow-xl overflow-hidden z-50">
                         <div className="p-2 border-b border-[#333] flex justify-between items-center">
                             <span className="text-xs font-bold text-[#c5a880] uppercase">{t('notifications')}</span>
                             <button className="text-[10px] text-gray-500 hover:text-white">{t('mark_all_read')}</button>
                         </div>
                         <div className="max-h-60 overflow-y-auto">
                             {currentUser.notifications.length === 0 && <p className="text-center text-xs text-gray-500 p-4">No notifications</p>}
                             {currentUser.notifications.map(n => (
                                 <div key={n.id} className={`p-3 border-b border-[#333] hover:bg-[#222] ${!n.isRead ? 'bg-[#222]/50' : ''}`}>
                                     <div className="flex items-start gap-2">
                                         {n.type === 'warning' ? <AlertCircle size={14} className="text-red-400 mt-0.5"/> : <Info size={14} className="text-[#c5a880] mt-0.5"/>}
                                         <div>
                                             <p className="text-xs font-bold text-white">{n.title}</p>
                                             <p className="text-[10px] text-gray-400 leading-tight mt-1">{n.message}</p>
                                             <p className="text-[10px] text-gray-600 mt-1">{new Date(n.timestamp).toLocaleTimeString()}</p>
                                         </div>
                                     </div>
                                 </div>
                             ))}
                         </div>
                     </div>
                 )}
             </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 space-y-6 pb-24">
        
        {/* Install App Banner (Only shows on supported devices that haven't installed yet) */}
        {showInstallBtn && (
           <div className="bg-gradient-to-r from-[#c5a880] to-[#a08865] p-4 rounded-xl shadow-lg flex items-center justify-between text-black mb-4">
              <div>
                 <h3 className="font-bold text-sm">Install App</h3>
                 <p className="text-xs opacity-90">Get easier access to bookings</p>
              </div>
              <button onClick={handleInstallClick} className="bg-black text-[#c5a880] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shadow-md">
                 <PlusSquare size={14} /> Install
              </button>
           </div>
        )}

        {activeTab === 'dashboard' && (
          <>
            {/* Digital Card */}
            <div className="bg-gradient-to-br from-[#2a2a2a] to-[#1a1a1a] text-[#c5a880] rounded-lg p-6 shadow-xl relative overflow-hidden border border-[#444]">
              <div className="absolute top-0 right-0 -mt-8 -mr-8 w-32 h-32 bg-[#c5a880] rounded-full opacity-10 blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-xl font-serif">{t('pass')}</h2>
                    <p className="text-gray-400 text-sm mt-1">{currentUser.subscription?.name}</p>
                  </div>
                  <div className="text-right">
                      <p className="text-xs text-gray-500 uppercase tracking-widest">{t('streak')} (Mock)</p>
                      <div className="flex items-center justify-end text-[#c5a880] font-bold text-lg gap-1">
                          <Flame size={18} fill="#c5a880" /> {currentUser.gamification.streakDays}
                      </div>
                  </div>
                </div>
                <div className="flex justify-center bg-white p-2 rounded-lg mb-4 w-32 h-32 mx-auto shadow-inner">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${currentUser.id}`} 
                    alt="Member QR" 
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex justify-between items-center text-xs text-gray-500 border-t border-gray-700 pt-3 mt-3">
                   <span>{currentUser.subscription?.credits !== undefined ? `${currentUser.subscription.credits} Credits` : 'Unlimited'}</span>
                   <span>Exp: {new Date(currentUser.subscription?.expiryDate || "").toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            {/* Upcoming Section */}
            <div>
              <h3 className="text-lg font-serif text-[#f3f4f6] mb-3">{t('book')}</h3>
              {upcomingBookings.length === 0 ? (
                <div className="text-center p-6 bg-[#1c1c1c] rounded-xl border border-dashed border-[#333]">
                  <p className="text-gray-500 text-sm mb-3">No classes booked yet.</p>
                  <Button 
                    variant="outline" 
                    className="text-sm border-[#c5a880] text-[#c5a880] hover:bg-[#c5a880] hover:text-black"
                    onClick={() => setActiveTab('schedule')}
                  >
                    {t('schedule')}
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingBookings.map(session => {
                      const isPending = session.pendingAttendees.includes(currentUser.id);
                      const isWaitlist = session.waitlist.includes(currentUser.id);
                      // Calculate if class is past based on end time (start + duration)
                      const endTime = new Date(new Date(session.startTime).getTime() + session.durationMinutes * 60000);
                      const isPast = new Date() > endTime;
                      
                      return (
                        <div 
                            key={session.id} 
                            onClick={() => setSelectedClass(session)}
                            className={`bg-[#1c1c1c] p-4 rounded-lg shadow-sm border-l-2 cursor-pointer hover:bg-[#252525] transition-colors ${isWaitlist ? 'border-blue-500' : isPending ? 'border-yellow-600' : 'border-[#c5a880]'} flex justify-between items-center`}
                        >
                        <div>
                            <h4 className="font-bold text-gray-200 font-serif">{session.name}</h4>
                            <div className="flex items-center text-xs text-gray-500 mt-1 space-x-3">
                            <span className="flex items-center"><Clock className="w-3 h-3 mr-1 text-[#c5a880]"/> {new Date(session.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            <span className="flex items-center"><MapPin className="w-3 h-3 mr-1 text-[#c5a880]"/> {session.location?.name}</span>
                            </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <span className={`text-[10px] uppercase tracking-wider px-2 py-1 rounded ${isWaitlist ? 'bg-blue-900/30 text-blue-400' : isPending ? 'bg-yellow-900/30 text-yellow-500' : 'bg-[#c5a880]/20 text-[#c5a880]'}`}>
                                {isWaitlist ? 'Waitlist' : isPending ? 'Pending' : 'Confirmed'}
                            </span>
                            <div className="flex gap-2">
                                {isPast && !isWaitlist && !isPending ? (
                                    <button onClick={(e) => { e.stopPropagation(); setRatingClassId(session.id); setFeedbackModalOpen(true); }} className="text-xs text-[#c5a880] hover:underline flex items-center gap-1">
                                        <Star size={12}/> Rate
                                    </button>
                                ) : (
                                    <>
                                        <button onClick={(e) => { e.stopPropagation(); downloadICS(session); }} title={t('download_ics')} className="text-gray-400 hover:text-[#c5a880]">
                                            <Download size={16} />
                                        </button>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); isWaitlist ? onLeaveWaitlist(session.id) : handleAttemptCancel(session); }}
                                            className="text-xs text-red-500 hover:text-red-400 underline"
                                        >
                                            {t('cancel')}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                        </div>
                      );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ... (Schedule, Profile, Chat tabs remain same) ... */}
        {activeTab === 'schedule' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-serif text-[#f3f4f6]">{t('book')}</h2>
              
              {/* Class Filter */}
              <div className="relative">
                 <select 
                    value={classTypeFilter}
                    onChange={(e) => setClassTypeFilter(e.target.value)}
                    className="appearance-none bg-[#1c1c1c] border border-[#333] text-gray-300 py-1 pl-3 pr-8 rounded text-sm outline-none focus:border-[#c5a880]"
                 >
                     <option value="ALL">All Classes</option>
                     {Object.values(ClassType).map(t => <option key={t} value={t}>{t}</option>)}
                 </select>
                 <Filter size={14} className="absolute right-2 top-2 text-gray-500 pointer-events-none"/>
              </div>
            </div>

            <MonthCalendar 
                currentDate={calendarDate}
                onNavigate={(dir) => {
                    const newDate = new Date(calendarDate);
                    newDate.setMonth(calendarDate.getMonth() + (dir === 'next' ? 1 : -1));
                    setCalendarDate(newDate);
                }}
                onDayClick={handleDayClick}
                events={calendarEvents}
            />
            
            <div className="flex justify-center gap-4 text-[10px] text-gray-500">
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#c5a880]"></div> Paid</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-gray-600"></div> Free</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-800"></div> Full</div>
            </div>
          </div>
        )}
        
        {activeTab === 'profile' && (
             <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <h2 className="text-xl font-serif text-[#f3f4f6]">{t('profile')}</h2>
                    <button onClick={() => setIsEditingProfile(!isEditingProfile)} className="text-[#c5a880] text-sm font-medium flex items-center hover:text-white">
                        <Edit2 size={16} className="mr-1"/> {isEditingProfile ? t('cancel') : t('edit')}
                    </button>
                </div>
                
                {/* Gamification Summary */}
                <div className="bg-[#1c1c1c] border border-[#333] p-4 rounded-lg flex justify-around">
                     <div className="text-center">
                         <div className="flex items-center justify-center text-[#c5a880] gap-1 mb-1"><Flame size={20} fill="#c5a880"/></div>
                         <div className="text-lg font-bold text-white">{currentUser.gamification.streakDays}</div>
                         <div className="text-[10px] uppercase text-gray-500 tracking-wide">{t('streak')}</div>
                     </div>
                     <div className="w-px bg-[#333]"></div>
                     <div className="text-center">
                         <div className="flex items-center justify-center text-[#c5a880] gap-1 mb-1"><Award size={20}/></div>
                         <div className="text-lg font-bold text-white">{currentUser.gamification.badges.length}</div>
                         <div className="text-[10px] uppercase text-gray-500 tracking-wide">{t('badges')}</div>
                     </div>
                </div>

                {isEditingProfile ? (
                    <form onSubmit={handleProfileSubmit} className="bg-[#1c1c1c] p-6 rounded-lg shadow-sm space-y-4 border border-[#333]">
                         <div><label className="block text-xs font-medium text-gray-500 mb-1">{t('name')}</label><input className="w-full p-2 border border-[#444] rounded bg-[#111] text-white focus:border-[#c5a880] outline-none" value={editName} onChange={e => setEditName(e.target.value)} /></div>
                        <div><label className="block text-xs font-medium text-gray-500 mb-1">{t('photo')}</label><input type="file" accept="image/*" className="w-full p-2 border border-[#444] rounded bg-[#111] text-gray-400 text-sm" onChange={handleFileChange} />{editPhoto && (<img src={editPhoto} className="w-16 h-16 rounded-full mt-2 object-cover border border-[#c5a880]" />)}</div>
                        <Button fullWidth type="submit" className="bg-[#c5a880] text-black hover:bg-[#b09670]">{t('save_changes')}</Button>
                    </form>
                ) : (
                    <div className="flex flex-col items-center bg-[#1c1c1c] p-6 rounded-lg shadow-sm border border-[#333] relative">
                        {/* Profile Header Logout Icon */}
                        <button onClick={onLogout} className="absolute top-4 right-4 text-red-500 hover:text-red-400" title="Sign Out">
                            <LogOut size={18} />
                        </button>

                        <img src={currentUser.photoUrl} className="w-24 h-24 rounded-full mb-4 object-cover border-2 border-[#c5a880]" />
                        <h3 className="text-xl font-serif text-[#f3f4f6]">{currentUser.name}</h3>
                        <div className="flex gap-2 mt-2">
                            {currentUser.gamification.badges.map(b => (
                                <span key={b} className="text-[10px] bg-[#333] px-2 py-0.5 rounded text-[#c5a880] border border-[#444]">{b}</span>
                            ))}
                        </div>
                         {/* Display Tags */}
                         <div className="flex flex-wrap gap-1 mt-2 justify-center">
                             {currentUser.tags?.map(tag => (
                                 <span key={tag} className="text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-900/30 text-blue-400 border border-blue-900/50">{tag}</span>
                             ))}
                         </div>
                    </div>
                )}
                
                {/* Stats Summary */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-[#1c1c1c] p-4 rounded-lg shadow-sm border border-[#333]"><p className="text-gray-500 text-xs uppercase tracking-wider">{t('visits_month')}</p><p className="text-2xl font-serif text-[#c5a880] mt-1">{visitsThisMonth}</p></div>
                    <div className="bg-[#1c1c1c] p-4 rounded-lg shadow-sm border border-[#333]"><p className="text-gray-500 text-xs uppercase tracking-wider">{t('current_weight')}</p><p className="text-2xl font-serif text-white mt-1">{currentUser.stats.length > 0 ? currentUser.stats[currentUser.stats.length - 1].weight : '--'} <span className="text-sm font-sans text-gray-500">kg</span></p></div>
                </div>
                {/* Weight Chart */}
                <div className="bg-[#1c1c1c] p-4 rounded-lg shadow-sm h-64 border border-[#333] flex flex-col">
                    <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-wider">{t('weight_history')}</h3>
                    <div className="flex-1 w-full min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={currentUser.stats}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
                                <XAxis dataKey="date" tick={{fontSize: 12, fill: '#666'}} axisLine={false} tickLine={false} />
                                <YAxis domain={['auto', 'auto']} tick={{fontSize: 12, fill: '#666'}} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{backgroundColor: '#111', border: '1px solid #444', color: '#fff'}} />
                                <Line type="monotone" dataKey="weight" stroke="#c5a880" strokeWidth={2} dot={{r: 4, fill: '#c5a880'}} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                {/* Update Weight Form */}
                <div className="bg-[#1c1c1c] p-6 rounded-lg shadow-sm border border-[#333]"><h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-wider">{t('update')}</h3><form onSubmit={handleStatsSubmit} className="flex gap-4 items-end"><div className="flex-1"><label className="block text-xs font-medium text-gray-500 mb-1">New Weight (kg)</label><input type="number" step="0.1" required className="w-full p-2 border border-[#444] rounded bg-[#111] text-white focus:border-[#c5a880] outline-none" value={weightInput} onChange={e => setWeightInput(e.target.value)} /></div><Button type="submit" className="bg-[#c5a880] text-black hover:bg-[#b09670]">{t('update')}</Button></form></div>
                
                {/* Sign Out Button (Bottom of Profile) */}
                <div className="pt-4 border-t border-[#333]">
                    <Button 
                        fullWidth 
                        variant="outline" 
                        onClick={onLogout}
                        className="border-red-900/50 text-red-500 hover:bg-red-900/20 hover:border-red-900 flex items-center justify-center gap-2"
                    >
                        <LogOut size={18} /> Sign Out
                    </Button>
                </div>
            </div>
        )}

        {activeTab === 'chat' && (
            <div className="flex flex-col h-full">
                <h2 className="text-xl font-serif text-[#f3f4f6] mb-4">{t('chat')}</h2>
                <div className="flex-1 bg-[#1c1c1c] rounded-lg shadow-sm p-4 overflow-y-auto space-y-4 mb-4 border border-[#333]">
                    {currentUser.chatHistory.map(msg => <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[80%] p-3 rounded-lg text-sm ${msg.sender === 'user' ? 'bg-[#c5a880] text-black rounded-br-none' : 'bg-[#333] text-gray-200 rounded-bl-none'}`}>{msg.text}</div></div>)}
                    {currentUser.chatHistory.length === 0 && <p className="text-center text-gray-500 text-sm mt-10">How can we assist you today?</p>}
                </div>
                <div className="flex gap-2"><input className="flex-1 p-3 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" placeholder="Type a message..." value={msgText} onChange={e => setMsgText(e.target.value)} onKeyDown={e => e.key === 'Enter' && (onSendMessage(msgText), setMsgText(''))} /><Button onClick={() => { onSendMessage(msgText); setMsgText(''); }} className="bg-[#c5a880] text-black hover:bg-[#b09670]"><Send size={18} /></Button></div>
            </div>
        )}
      </main>

      {/* --- MODALS --- */}

      {/* Booking Modal (Client) - Updated with Location, Guests, Capacity */}
      {selectedClass && (
          <div 
             className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
             onClick={() => { setSelectedClass(null); setBookingGuestCount(0); }}
          >
              <div 
                  className="bg-[#1c1c1c] rounded-xl w-full max-w-sm relative border border-[#333] overflow-hidden flex flex-col max-h-[90vh]"
                  onClick={(e) => e.stopPropagation()}
              >
                  {/* Scrollable Content */}
                  <div className="overflow-y-auto">
                    {/* Class Banner Image */}
                    <div className="h-32 w-full bg-gray-800 relative">
                        {selectedClass.photoUrl ? (
                            <img src={selectedClass.photoUrl} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-600">No Image</div>
                        )}
                        <button onClick={() => { setSelectedClass(null); setBookingGuestCount(0); }} className="absolute top-4 right-4 bg-black/50 p-1 rounded-full text-white hover:bg-black/80 transition-colors"><X size={16}/></button>
                    </div>
                    
                    <div className="p-6">
                        <span className="bg-[#c5a880]/20 text-[#c5a880] text-xs font-bold px-2 py-1 rounded">{selectedClass.type}</span>
                        <h2 className="text-2xl font-serif font-bold mt-2 text-white">{selectedClass.name}</h2>
                        
                        <div className="flex items-center text-gray-400 mt-2 space-x-4 text-sm mb-4">
                            <span className="flex items-center"><Clock size={16} className="mr-1 text-[#c5a880]"/> {new Date(selectedClass.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                            <span className="flex items-center"><UserIcon size={16} className="mr-1 text-[#c5a880]"/> {selectedClass.durationMinutes} min</span>
                        </div>

                        {/* Location Mini Map Placeholder */}
                        <div className="bg-[#222] border border-[#333] rounded-lg p-3 mb-4 flex gap-3 items-center">
                            <div className="w-12 h-12 bg-gray-800 rounded flex items-center justify-center text-gray-600 border border border-[#444]">
                                <MapPin size={20} />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-gray-200">{selectedClass.location?.name || "The Gym"}</p>
                                <p className="text-xs text-gray-500">{selectedClass.location?.description}</p>
                            </div>
                        </div>

                        {/* Trainer Section - Clickable */}
                        <div 
                            className="bg-[#222] p-3 rounded-lg flex items-center gap-3 mb-4 cursor-pointer hover:bg-[#333] transition-colors border border-[#333]"
                            onClick={() => {
                                const trainer = getTrainerByName(selectedClass.trainer);
                                if (trainer) {
                                    setSelectedTrainer(trainer);
                                }
                            }}
                        >
                            {(() => {
                                const trainer = getTrainerByName(selectedClass.trainer);
                                return (
                                    <>
                                        {trainer?.photoUrl ? (
                                            <img src={trainer.photoUrl} className="w-10 h-10 rounded-full object-cover border border-[#c5a880]" />
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-[#333] flex items-center justify-center text-[#c5a880] font-bold border border-[#c5a880]">{selectedClass.trainer[0]}</div>
                                        )}
                                        <div className="flex-1">
                                            <p className="text-xs text-gray-500 uppercase tracking-wide">Trainer</p>
                                            <p className="text-sm font-bold text-gray-200">{selectedClass.trainer}</p>
                                        </div>
                                        <Info size={16} className="text-gray-500" />
                                    </>
                                )
                            })()}
                        </div>

                        <div className="mb-6">
                            <h4 className="font-bold text-gray-300 text-sm mb-2 uppercase tracking-wide">About</h4>
                            <p className="text-sm text-gray-400 leading-relaxed">
                                {selectedClass.description || `Join us for an energetic session of ${selectedClass.name}.`}
                            </p>
                        </div>

                        {/* Capacity Bar */}
                        <div className="mb-6">
                            <div className="flex justify-between items-center mb-1 text-xs">
                                <span className="text-gray-500">Capacity</span>
                                <span className={`font-bold ${selectedClass.attendees.length >= selectedClass.capacity ? 'text-red-500' : 'text-green-500'}`}>
                                    {selectedClass.attendees.length} / {selectedClass.capacity}
                                </span>
                            </div>
                            <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
                                <div 
                                    className={`h-full ${selectedClass.attendees.length >= selectedClass.capacity ? 'bg-red-500' : 'bg-[#c5a880]'}`} 
                                    style={{ width: `${Math.min(100, (selectedClass.attendees.length / selectedClass.capacity) * 100)}%` }}
                                ></div>
                            </div>
                            {selectedClass.waitlist.length > 0 && <p className="text-xs text-blue-400 mt-1">{selectedClass.waitlist.length} people on waitlist</p>}
                        </div>

                        {/* Guest Booking Counter (Only if not already booked) */}
                        {!selectedClass.attendees.includes(currentUser.id) && selectedClass.status !== ClassStatus.CANCELLED && selectedClass.status !== ClassStatus.FULL && (
                            <div className="mb-6 border-t border-[#333] pt-4">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-sm font-bold text-white">{t('bring_guests')}</span>
                                    <div className="flex items-center gap-3 bg-[#222] rounded-lg px-2 py-1 border border-[#333]">
                                        <button disabled={bookingGuestCount <= 0} onClick={() => setBookingGuestCount(c => c - 1)} className="text-[#c5a880] disabled:text-gray-600">-</button>
                                        <span className="text-white w-4 text-center">{bookingGuestCount}</span>
                                        <button disabled={(selectedClass.attendees.length + bookingGuestCount + 1) >= selectedClass.capacity} onClick={() => setBookingGuestCount(c => c + 1)} className="text-[#c5a880] disabled:text-gray-600">+</button>
                                    </div>
                                </div>
                                <p className="text-xs text-gray-500">Additional credits may apply.</p>
                            </div>
                        )}

                        {/* Modal Action Buttons */}
                        {(() => {
                            const isBooked = selectedClass.attendees.includes(currentUser.id);
                            const isPending = selectedClass.pendingAttendees.includes(currentUser.id);
                            const isWaitlisted = selectedClass.waitlist.includes(currentUser.id);
                            const isFull = selectedClass.status === ClassStatus.FULL;
                            const isCancelled = selectedClass.status === ClassStatus.CANCELLED;
                            const hasAccess = currentUser.subscription?.isUnlimited || (currentUser.subscription?.credits || 0) > 0;
                            
                            // Check if class has ended (Start time + duration)
                            const classEndTime = new Date(new Date(selectedClass.startTime).getTime() + selectedClass.durationMinutes * 60000);
                            const isPast = new Date() > classEndTime;

                            if (isCancelled) return <Button fullWidth disabled className="bg-gray-800 text-gray-500 line-through">Class Cancelled</Button>;
                            
                            if (isBooked) {
                                // If class is finished, allow rating
                                if (isPast) {
                                    return (
                                        <Button fullWidth onClick={() => { setRatingClassId(selectedClass.id); setFeedbackModalOpen(true); }} className="bg-[#c5a880] text-black hover:bg-[#b09670]">
                                            <Star size={18} className="mr-2 inline" /> {t('rate_class')}
                                        </Button>
                                    );
                                }
                                
                                // If upcoming, allow cancellation and calendar export
                                return (
                                    <div className="space-y-3 pt-2 border-t border-[#333]">
                                        <p className="text-xs text-gray-500 uppercase tracking-widest text-center">Manage Booking</p>
                                        <div className="grid grid-cols-2 gap-2">
                                            <Button onClick={() => addToGoogleCalendar(selectedClass)} variant="outline" className="border-[#333] text-gray-300 hover:text-white hover:border-[#c5a880] flex items-center justify-center gap-2 text-xs">
                                                <CalendarPlus size={14}/> Google Cal
                                            </Button>
                                            <Button onClick={() => downloadICS(selectedClass)} variant="outline" className="border-[#333] text-gray-300 hover:text-white hover:border-[#c5a880] flex items-center justify-center gap-2 text-xs">
                                                <Download size={14}/> Outlook/iCal
                                            </Button>
                                        </div>
                                        <Button fullWidth variant="danger" onClick={() => handleAttemptCancel(selectedClass)}>
                                            {t('cancel')} Booking
                                        </Button>
                                    </div>
                                );
                            }

                            if (isPending) return <Button fullWidth disabled className="bg-yellow-800 text-white">Pending Approval</Button>;
                            
                            if (isWaitlisted) return <Button fullWidth onClick={() => { onLeaveWaitlist(selectedClass.id); setSelectedClass(null); }} className="bg-blue-900 text-blue-200">Leave Waitlist</Button>;

                            if (isFull) return <Button fullWidth onClick={() => { onBook(selectedClass.id, 0); setSelectedClass(null); }} className="bg-blue-600 text-white">Join Waitlist</Button>;

                            // Booking Button
                            return (
                                <Button 
                                    fullWidth 
                                    disabled={(!hasAccess && !selectedClass.isPaid)}
                                    onClick={() => {
                                        onBook(selectedClass.id, bookingGuestCount);
                                        setSelectedClass(null);
                                        setBookingGuestCount(0); 
                                    }}
                                    className="bg-[#c5a880] text-black hover:bg-[#b09670]"
                                >
                                    {selectedClass.isPaid ? 'Request Spot' : (!hasAccess ? 'No Credits' : (bookingGuestCount > 0 ? `Book for ${bookingGuestCount + 1}` : 'Book Now'))}
                                </Button>
                            );
                        })()}
                    </div>
                  </div>
              </div>
          </div>
      )}

      {/* Feedback Modal */}
      {feedbackModalOpen && (
          <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setFeedbackModalOpen(false)}>
              <div className="bg-[#1c1c1c] rounded-xl w-full max-w-sm p-6 border border-[#c5a880]" onClick={e => e.stopPropagation()}>
                  <h3 className="text-xl font-serif font-bold text-[#c5a880] mb-4 text-center">{t('rate_class')}</h3>
                  <div className="flex justify-center gap-2 mb-6">
                      {[1, 2, 3, 4, 5].map(star => (
                          <button key={star} onClick={() => setRatingValue(star)}>
                              <Star size={32} fill={star <= ratingValue ? "#c5a880" : "none"} className={star <= ratingValue ? "text-[#c5a880]" : "text-gray-600"} />
                          </button>
                      ))}
                  </div>
                  <textarea 
                      placeholder="Optional comment..." 
                      className="w-full bg-[#111] border border-[#333] rounded-lg p-3 text-white mb-4 outline-none focus:border-[#c5a880]"
                      rows={3}
                      value={ratingComment}
                      onChange={e => setRatingComment(e.target.value)}
                  />
                  <div className="flex gap-2">
                      <Button variant="secondary" fullWidth onClick={() => setFeedbackModalOpen(false)}>{t('cancel')}</Button>
                      <Button fullWidth onClick={submitRating} className="bg-[#c5a880] text-black">{t('submit_feedback')}</Button>
                  </div>
              </div>
          </div>
      )}

      {/* Trainer Detail Modal */}
      {selectedTrainer && (
          <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4 backdrop-blur-md" onClick={() => setSelectedTrainer(null)}>
              <div className="bg-[#1c1c1c] rounded-xl w-full max-w-sm relative border border-[#c5a880] overflow-hidden" onClick={e => e.stopPropagation()}>
                  <button onClick={() => setSelectedTrainer(null)} className="absolute top-4 right-4 bg-black/50 p-1 rounded-full text-white hover:bg-black/80 transition-colors z-10"><X size={16}/></button>
                  <div className="h-40 bg-gradient-to-b from-[#2a2a2a] to-[#1c1c1c] relative flex items-end justify-center pb-4">
                       <img src={selectedTrainer.photoUrl} className="w-24 h-24 rounded-full object-cover border-4 border-[#1c1c1c] shadow-xl" />
                  </div>
                  <div className="p-6 text-center">
                      <h2 className="text-2xl font-serif font-bold text-[#c5a880]">{selectedTrainer.name}</h2>
                      <div className="flex flex-wrap justify-center gap-2 mt-3 mb-4">
                          {selectedTrainer.specialties.map(s => (
                              <span key={s} className="px-2 py-1 text-[10px] uppercase tracking-wide bg-[#333] text-gray-300 rounded border border-[#444]">{s}</span>
                          ))}
                      </div>
                      <p className="text-gray-400 text-sm leading-relaxed mb-6">
                          {selectedTrainer.description || "No description available for this trainer."}
                      </p>
                      <Button fullWidth onClick={() => setSelectedTrainer(null)} className="bg-[#333] hover:bg-[#444] text-white">Close</Button>
                  </div>
              </div>
          </div>
      )}

      {/* Date Selection Modal */}
      {selectedDate && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setSelectedDate(null)}>
           <div className="bg-[#1c1c1c] rounded-xl w-full max-w-sm p-6 relative border border-[#333] max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
               {/* Header */}
               <div className="flex justify-between items-center mb-4 border-b border-[#333] pb-2">
                   <h3 className="text-lg font-serif font-bold text-[#c5a880]">{selectedDate.toDateString()}</h3>
                   <button onClick={() => setSelectedDate(null)}><X size={20} className="text-gray-400 hover:text-white"/></button>
               </div>
               
               {/* List */}
               <div className="overflow-y-auto space-y-3">
                   {getClassesForDate(selectedDate).length === 0 ? (
                       <p className="text-gray-500 text-center text-sm py-4">No classes scheduled.</p>
                   ) : (
                       getClassesForDate(selectedDate).map(session => (
                           <div key={session.id} onClick={() => { setSelectedClass(session); setSelectedDate(null); }} className="bg-[#111] p-3 rounded-lg border border-[#333] active:bg-[#222] cursor-pointer hover:border-[#c5a880] flex gap-3 relative overflow-hidden">
                               {session.status === ClassStatus.CANCELLED && <div className="absolute inset-0 bg-black/60 z-10 flex items-center justify-center text-xs font-bold text-gray-400 uppercase tracking-widest">Cancelled</div>}
                               {session.photoUrl && <img src={session.photoUrl} className="w-16 h-16 object-cover rounded bg-[#222]" />}
                               <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <span className="text-white font-medium text-sm">{session.name}</span>
                                        <span className="text-xs text-[#c5a880]">{new Date(session.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">{session.trainer} • {session.type}</div>
                                    {session.status === ClassStatus.FULL && <span className="text-[10px] text-red-500 font-bold mt-1 block">FULL</span>}
                               </div>
                           </div>
                       ))
                   )}
               </div>
           </div>
        </div>
      )}

      {/* Mobile Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-[#1c1c1c] border-t border-[#333] px-6 py-3 flex justify-around items-center z-20 safe-area-bottom">
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center ${activeTab === 'dashboard' ? 'text-[#c5a880]' : 'text-gray-500'}`}
        >
          <QrCode className="w-6 h-6 mb-1" />
          <span className="text-xs font-medium">{t('pass')}</span>
        </button>
        <button 
          onClick={() => setActiveTab('schedule')}
          className={`flex flex-col items-center ${activeTab === 'schedule' ? 'text-[#c5a880]' : 'text-gray-500'}`}
        >
          <Calendar className="w-6 h-6 mb-1" />
          <span className="text-xs font-medium">{t('schedule')}</span>
        </button>
        <button 
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center ${activeTab === 'profile' ? 'text-[#c5a880]' : 'text-gray-500'}`}
        >
          <Activity className="w-6 h-6 mb-1" />
          <span className="text-xs font-medium">{t('profile')}</span>
        </button>
        <button 
          onClick={() => setActiveTab('chat')}
          className={`flex flex-col items-center ${activeTab === 'chat' ? 'text-[#c5a880]' : 'text-gray-500'}`}
        >
          <MessageSquare className="w-6 h-6 mb-1" />
          <span className="text-xs font-medium">{t('chat')}</span>
        </button>
      </nav>
    </div>
  );
};
