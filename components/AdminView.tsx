
import React, { useState, useEffect, useRef } from 'react';
import { User, ClassSession, ClassTemplate, Trainer, ClassType, MembershipPlan, Language, ClassStatus, SystemSettings, CustomFieldDefinition, UserLog } from '../types';
import { Button } from './Button';
import { MonthCalendar } from './MonthCalendar';
import { getTranslation } from '../translations';
import { ImageCropper } from './ImageCropper';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell 
} from 'recharts';
import { 
  LayoutDashboard, Users, Calendar, Scan, 
  Check, X, Camera, Zap, Plus, Clock, Trash2, Dumbbell, BookOpen, Edit2, MessageSquare, Send, CreditCard, Search, ArrowRight, UserPlus, Globe, ArrowUpDown, ArrowUp, ArrowDown, Settings, Megaphone, Tag, Activity, FileText, ClipboardList, LogOut, Menu,
  TrendingUp,
  MoreHorizontal
} from 'lucide-react';

interface AdminViewProps {
  currentUser: User;
  users: User[];
  classes: ClassSession[];
  trainers: Trainer[];
  templates: ClassTemplate[];
  membershipPlans: MembershipPlan[];
  language: Language;
  settings: SystemSettings;
  setSettings: (s: SystemSettings) => void;
  setLanguage: (lang: Language) => void;
  customFieldDefs: CustomFieldDefinition[];
  setCustomFieldDefs: (defs: CustomFieldDefinition[]) => void;
  onCheckIn: (userId: string, type: 'gym' | 'class') => Promise<{ success: boolean; message: string }>;
  onAddClass: (newClass: ClassSession, weeks: number) => void;
  onDeleteClass: (classId: string, deleteSeries: boolean) => void;
  onAddClient: (newUser: User) => void;
  onUpdateClient: (user: User) => void;
  onAddTrainer: (t: Trainer) => void;
  onUpdateTrainer: (t: Trainer) => void;
  onAddTemplate: (t: ClassTemplate) => void;
  onUpdateTemplate: (t: ClassTemplate) => void;
  onAddMembershipPlan: (p: MembershipPlan) => void;
  onUpdateMembershipPlan: (p: MembershipPlan) => void;
  onApproveRequest: (classId: string, userId: string, approve: boolean) => void;
  onRemoveClientFromClass: (classId: string, userId: string) => void;
  onSendMessage: (userId: string, text: string) => void;
  onBroadcast: (tag: string, title: string, message: string) => void;
  onAdminAddClientToClass: (classId: string, userId: string) => void;
  onAdminRescheduleClient: (oldClassId: string, newClassId: string, userId: string) => void;
  onLogout: () => void;
}

const REVENUE_DATA = [
    { name: 'Mon', revenue: 60000 },
    { name: 'Tue', revenue: 45000 },
    { name: 'Wed', revenue: 30000 },
    { name: 'Thu', revenue: 41000 },
    { name: 'Fri', revenue: 28000 },
    { name: 'Sat', revenue: 95000 },
    { name: 'Sun', revenue: 52000 },
];

export const AdminView: React.FC<AdminViewProps> = ({ 
    currentUser, users, classes, trainers, templates, membershipPlans,
    language, settings, setSettings, setLanguage, customFieldDefs, setCustomFieldDefs,
    onCheckIn, onAddClass, onDeleteClass,
    onAddClient, onUpdateClient,
    onAddTrainer, onUpdateTrainer,
    onAddTemplate, onUpdateTemplate,
    onAddMembershipPlan, onUpdateMembershipPlan,
    onApproveRequest, onRemoveClientFromClass,
    onSendMessage, onBroadcast,
    onAdminAddClientToClass,
    onAdminRescheduleClient,
    onLogout
}) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'checkin' | 'schedule' | 'clients' | 'trainers' | 'templates' | 'messages' | 'memberships' | 'settings'>('dashboard');
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const [scanResult, setScanResult] = useState<{status: 'idle' | 'success' | 'error', message?: string, user?: User} | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const t = (key: any) => getTranslation(language, key);

  // Chat State
  const [selectedChatUser, setSelectedChatUser] = useState<User | null>(null);
  const [adminMsgText, setAdminMsgText] = useState("");
  const [messageSearchTerm, setMessageSearchTerm] = useState("");
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastTarget, setBroadcastTarget] = useState("ALL");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcastTitle, setBroadcastTitle] = useState("");

  // Client Management State
  const [clientSearchTerm, setClientSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: 'plan' | 'expiry' | null; direction: 'asc' | 'desc' }>({ key: null, direction: 'asc' });
  const [selectedClient, setSelectedClient] = useState<User | null>(null); // For Client Card
  const [isClientModalOpen, setClientModalOpen] = useState(false); // For Creating New
  const [clientCardTab, setClientCardTab] = useState<'overview' | 'fields' | 'logs'>('overview');
  
  // Tag Management in Client Card
  const [newTagInput, setNewTagInput] = useState("");
  const [isTagDropdownOpen, setIsTagDropdownOpen] = useState(false);

  // Custom Field Management
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldType, setNewFieldType] = useState<'text' | 'number' | 'date'>('text');
  const [showAddField, setShowAddField] = useState(false);

  // Calendar & Schedule State
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedClass, setSelectedClass] = useState<ClassSession | null>(null);
  
  // Reschedule / Add to Class State
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [clientToReschedule, setClientToReschedule] = useState<string | null>(null);
  const [selectedClientToAdd, setSelectedClientToAdd] = useState<string>("");

  // Cropper State
  const [cropperFile, setCropperFile] = useState<File | null>(null);
  const [cropperCallback, setCropperCallback] = useState<((url: string) => void) | null>(null);
  const [cropperAspectRatio, setCropperAspectRatio] = useState(1);

  // Standard Modal States (Trainer, Template, Plan)
  const [isTrainerModalOpen, setTrainerModalOpen] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState<Trainer | null>(null);
  const [isTemplateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ClassTemplate | null>(null);
  const [isPlanModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);
  
  // Trainer Form State
  const [newTrainerName, setNewTrainerName] = useState("");
  const [newTrainerDesc, setNewTrainerDesc] = useState("");
  const [newTrainerPhoto, setNewTrainerPhoto] = useState("");
  const [newTrainerSpecialties, setNewTrainerSpecialties] = useState<ClassType[]>([]);

  // Template Form State
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateCap, setNewTemplateCap] = useState(15);
  const [newTemplateDur, setNewTemplateDur] = useState(60);
  const [newTemplateDesc, setNewTemplateDesc] = useState("");
  const [newTemplatePhoto, setNewTemplatePhoto] = useState("");

  // Plan Form State
  const [newPlanName, setNewPlanName] = useState("");
  const [newPlanPrice, setNewPlanPrice] = useState(0);
  const [newPlanDuration, setNewPlanDuration] = useState(1);
  const [newPlanMaxPeople, setNewPlanMaxPeople] = useState(1);

  // Class Form State
  const [isClassModalOpen, setClassModalOpen] = useState(false);
  const [newClassName, setNewClassName] = useState("Morning Flow");
  const [newClassTrainer, setNewClassTrainer] = useState("");
  const [newClassTime, setNewClassTime] = useState("10:00");
  const [newClassDate, setNewClassDate] = useState("");
  const [newClassIsPaid, setNewClassIsPaid] = useState(false);
  const [newClassCapacity, setNewClassCapacity] = useState(15);
  const [newClassDescription, setNewClassDescription] = useState("");
  const [newClassPhoto, setNewClassPhoto] = useState("");
  const [recurrenceWeeks, setRecurrenceWeeks] = useState(1);

  // Create Client Form State
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientPassword, setNewClientPassword] = useState("");
  const [clientExpiryDate, setClientExpiryDate] = useState("");
  const [clientSelectedPlanId, setClientSelectedPlanId] = useState("");

  const pendingRequests = classes.flatMap(c => 
     c.pendingAttendees.map(uid => ({ classId: c.id, className: c.name, userId: uid, user: users.find(u => u.id === uid) }))
  );

  // Derived Activity Logs for Dashboard (Aggregated)
  const recentActivities = users.flatMap(u => u.logs.map(l => ({ ...l, userName: u.name, userPhoto: u.photoUrl })))
                                .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                                .slice(0, 10);

  // Chart Data preparation
  const classTypeDistribution = Object.values(ClassType).map(type => ({
      name: type,
      value: classes.filter(c => c.type === type).length
  }));
  const COLORS = ['#c5a880', '#887456', '#5e503b', '#3d3426', '#1c1811'];

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (activeTab === 'checkin' && videoRef.current) {
        setCameraActive(true);
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(s => {
            stream = s;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        })
        .catch(err => console.error("Camera error:", err));
    }
    return () => {
        if (stream) stream.getTracks().forEach(track => track.stop());
        setCameraActive(false);
    };
  }, [activeTab]);

  // -- Modal Helpers --
  const openEditTrainer = (t: Trainer) => { 
      setEditingTrainer(t); 
      setNewTrainerName(t.name);
      setNewTrainerDesc(t.description || "");
      setNewTrainerPhoto(t.photoUrl || "");
      setNewTrainerSpecialties(t.specialties || []);
      setTrainerModalOpen(true); 
  };
  const openEditTemplate = (tmpl: ClassTemplate) => { 
      setEditingTemplate(tmpl); 
      setNewTemplateName(tmpl.name);
      setNewTemplateCap(tmpl.defaultCapacity);
      setNewTemplateDur(tmpl.defaultDuration);
      setNewTemplateDesc(tmpl.description || "");
      setNewTemplatePhoto(tmpl.photoUrl || "");
      setTemplateModalOpen(true); 
  };
  const openEditPlan = (p: MembershipPlan) => { 
      setEditingPlan(p); 
      setNewPlanName(p.name);
      setNewPlanPrice(p.price);
      setNewPlanDuration(p.durationMonths);
      setNewPlanMaxPeople(p.maxPeople);
      setPlanModalOpen(true); 
  };
  
  const handleClientCardOpen = (u: User) => {
      setSelectedClient(u);
      setClientCardTab('overview');
  };

  const handleJumpToChat = (u: User) => {
      setSelectedChatUser(u);
      setActiveTab('messages');
  };

  const getClientVisitCount = (userId: string) => {
      return classes.filter(c => c.attendees.includes(userId) && new Date(c.startTime) < new Date()).length;
  };

  // --- Logic Enhancements ---

  const handleSimulateScan = async () => {
    const randomUser = users[Math.floor(Math.random() * users.length)];
    const result = await onCheckIn(randomUser.id, 'class');
    
    if (result.success) {
        setScanResult({ status: 'success', message: result.message, user: randomUser });
    } else {
        setScanResult({ status: 'error', message: result.message, user: randomUser });
    }

    setTimeout(() => setScanResult(null), 3000);
  };

  const handleTemplateSelect = (templateId: string) => {
      const tmpl = templates.find(t => t.id === templateId);
      if (tmpl) {
          setNewClassName(tmpl.name);
          setNewClassCapacity(tmpl.defaultCapacity);
          setNewClassDescription(tmpl.description || "");
          setNewClassPhoto(tmpl.photoUrl || "");
      }
  };

  const handleAddCustomFieldDef = () => {
      if(!newFieldLabel) return;
      const newId = `cf_${Math.random().toString(36).substr(2, 9)}`;
      setCustomFieldDefs([...customFieldDefs, { id: newId, label: newFieldLabel, type: newFieldType }]);
      setNewFieldLabel("");
      setShowAddField(false);
  };

  const handleUpdateCustomFieldValue = (userId: string, fieldId: string, value: any) => {
      const user = users.find(u => u.id === userId);
      if(!user) return;
      
      const updatedUser = {
          ...user,
          customFields: {
              ...user.customFields,
              [fieldId]: value
          }
      };
      onUpdateClient(updatedUser);
      setSelectedClient(updatedUser); // Update local modal state
  };

  const handleAddTag = (tag: string) => {
      if(!selectedClient || !tag.trim()) return;
      if(selectedClient.tags.includes(tag.trim())) return;

      const updatedUser = {
          ...selectedClient,
          tags: [...selectedClient.tags, tag.trim()]
      };
      onUpdateClient(updatedUser);
      setSelectedClient(updatedUser);
      setNewTagInput("");
      setIsTagDropdownOpen(false);
  };

  const handleRemoveTag = (tag: string) => {
      if(!selectedClient) return;
      const updatedUser = {
          ...selectedClient,
          tags: selectedClient.tags.filter(t => t !== tag)
      };
      onUpdateClient(updatedUser);
      setSelectedClient(updatedUser);
  };

  const getAllUniqueTags = () => {
      const tags = new Set<string>();
      users.forEach(u => u.tags?.forEach(t => tags.add(t)));
      return Array.from(tags);
  };

  const toggleTrainerSpecialty = (type: ClassType) => {
      setNewTrainerSpecialties(prev => 
          prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
      );
  };

  // --- Image Handling Wrappers ---
  
  const initiateImageUpload = (e: React.ChangeEvent<HTMLInputElement>, callback: (url: string) => void, aspect: number = 1) => {
      const file = e.target.files?.[0];
      if (file) {
          setCropperFile(file);
          setCropperCallback(() => callback);
          setCropperAspectRatio(aspect);
          e.target.value = "";
      }
  };

  const calendarEvents = classes.map(c => ({
      date: c.startTime.split('T')[0],
      type: c.name,
      color: c.isPaid ? 'bg-[#c5a880] text-black' : 'bg-[#444] text-white'
  }));

  const getClassesForDate = (date: Date) => {
      const dateStr = date.toISOString().split('T')[0];
      return classes.filter(c => c.startTime.startsWith(dateStr));
  };

  const getFutureClasses = () => {
      const now = new Date();
      return classes.filter(c => new Date(c.startTime) > now && c.id !== selectedClass?.id)
                    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  };

  const handleDeleteClassPrompt = (cls: ClassSession) => {
      if (cls.groupId) {
          const choice = window.confirm("This class repeats. Click OK to delete ALL future classes in this series, or Cancel to delete ONLY this one.");
          onDeleteClass(cls.id, choice); 
      } else {
          if (window.confirm("Delete this class?")) {
              onDeleteClass(cls.id, false);
          }
      }
  };

  // Filter users based on search
  const filteredUsers = users.filter(u => 
      u.role === 'client' && 
      (u.name.toLowerCase().includes(clientSearchTerm.toLowerCase()) || 
       u.email.toLowerCase().includes(clientSearchTerm.toLowerCase()))
  );

  const sortedUsers = [...filteredUsers].sort((a, b) => {
      if (!sortConfig.key) return 0;
      let aValue: any = '';
      let bValue: any = '';
      if (sortConfig.key === 'plan') {
          aValue = a.subscription?.name || '';
          bValue = b.subscription?.name || '';
      } else if (sortConfig.key === 'expiry') {
          aValue = a.subscription?.expiryDate || '';
          bValue = b.subscription?.expiryDate || '';
      }
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
  });

  const handleSort = (key: 'plan' | 'expiry') => {
      let direction: 'asc' | 'desc' = 'asc';
      if (sortConfig.key === key && sortConfig.direction === 'asc') {
          direction = 'desc';
      }
      setSortConfig({ key, direction });
  };

  const filteredMessageUsers = users.filter(u => 
    u.role === 'client' && 
    (u.name.toLowerCase().includes(messageSearchTerm.toLowerCase()) || 
     u.email.toLowerCase().includes(messageSearchTerm.toLowerCase()))
  );

  const trainerWorkload = trainers.map(t => ({
      name: t.name,
      classes: classes.filter(c => c.trainer === t.name).length,
      rating: 4.8 
  }));

  const canAccessSettings = currentUser.role === 'admin' || currentUser.role === 'manager';
  const canManageFinancials = currentUser.role === 'admin' || currentUser.role === 'manager';

  const menuItems = [
      { id: 'dashboard', icon: LayoutDashboard, label: t('dashboard') },
      { id: 'checkin', icon: Scan, label: t('checkin') },
      { id: 'schedule', icon: Calendar, label: t('schedule') },
      { id: 'clients', icon: Users, label: t('clients') },
  ];

  const generalItems = [
      { id: 'trainers', icon: Dumbbell, label: t('trainers') },
      { id: 'templates', icon: BookOpen, label: t('templates') },
      { id: 'messages', icon: MessageSquare, label: t('chat') },
  ];

  if(canManageFinancials) generalItems.push({ id: 'memberships', icon: CreditCard, label: t('memberships') });
  if(canAccessSettings) generalItems.push({ id: 'settings', icon: Settings, label: t('settings') });


  return (
    <div className="flex h-screen bg-[#111] text-gray-100 font-sans overflow-hidden">
      {cropperFile && (
          <ImageCropper 
            file={cropperFile}
            aspectRatio={cropperAspectRatio}
            onCancel={() => { setCropperFile(null); setCropperCallback(null); }}
            onCrop={(url) => { if (cropperCallback) cropperCallback(url); setCropperFile(null); setCropperCallback(null); }}
          />
      )}

      {/* Sidebar - Desktop */}
      <aside className="w-64 bg-[#111] hidden md:flex flex-col border-r border-[#222]">
        <div className="p-8">
          <div className="w-10 h-10 rounded bg-[#c5a880] flex items-center justify-center text-black font-bold text-lg mb-2">AK</div>
          <h1 className="text-lg font-serif font-bold text-white">The Apurva</h1>
          <p className="text-xs text-gray-500 uppercase tracking-widest">Kempinski Bali</p>
        </div>
        
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-8 no-scrollbar">
            {/* Menu Group */}
            <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 px-4">Menu</p>
                <nav className="space-y-1">
                {menuItems.map(item => (
                    <button 
                        key={item.id}
                        onClick={() => setActiveTab(item.id as any)} 
                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl transition-all duration-200 ${activeTab === item.id ? 'bg-[#c5a880] text-black font-semibold shadow-lg shadow-[#c5a880]/10' : 'hover:bg-[#1c1c1c] text-gray-400 hover:text-white'}`}
                    >
                        <item.icon size={18} /> <span>{item.label}</span>
                    </button>
                ))}
                </nav>
            </div>

            {/* General Group */}
            <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 px-4">General</p>
                <nav className="space-y-1">
                {generalItems.map(item => (
                    <button 
                        key={item.id}
                        onClick={() => setActiveTab(item.id as any)} 
                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl transition-all duration-200 ${activeTab === item.id ? 'bg-[#c5a880] text-black font-semibold shadow-lg shadow-[#c5a880]/10' : 'hover:bg-[#1c1c1c] text-gray-400 hover:text-white'}`}
                    >
                        <item.icon size={18} /> <span>{item.label}</span>
                    </button>
                ))}
                </nav>
            </div>
        </div>

        <div className="p-4 space-y-2">
             <button 
                onClick={onLogout}
                className="w-full flex items-center space-x-3 px-4 py-3 text-sm text-gray-400 hover:text-white hover:bg-[#1c1c1c] rounded-2xl transition-colors"
             >
                <LogOut size={18} /> <span>Sign Out</span>
             </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-[#111] relative">
        {/* Mobile Header with Menu Button */}
        <header className="bg-[#111]/90 backdrop-blur-md p-4 md:hidden flex justify-between items-center border-b border-[#222] sticky top-0 z-40">
            <div className="flex items-center gap-3">
                 <button onClick={() => setMobileMenuOpen(true)} className="text-gray-300 hover:text-white p-2 rounded-xl hover:bg-[#222]">
                     <Menu size={24} />
                 </button>
                 <h1 className="font-serif font-bold text-[#c5a880] text-lg">The Apurva</h1>
            </div>
            
            <button onClick={onLogout} className="p-2 text-gray-400 hover:text-white"><LogOut size={20}/></button>
        </header>

        {/* Mobile Menu Drawer Overlay */}
        {isMobileMenuOpen && (
            <div className="fixed inset-0 z-50 bg-black/95 flex flex-col p-6 md:hidden animate-in fade-in slide-in-from-left-10 duration-200">
                <div className="flex justify-between items-center mb-8 border-b border-[#222] pb-4">
                    <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded bg-[#c5a880] flex items-center justify-center text-black font-bold">AK</div>
                         <h2 className="text-xl font-serif text-[#c5a880]">Menu</h2>
                    </div>
                    <button onClick={() => setMobileMenuOpen(false)} className="text-gray-400 p-2 hover:bg-[#222] rounded-full"><X size={24} /></button>
                </div>
                
                <nav className="flex-1 space-y-2 overflow-y-auto">
                    {[...menuItems, ...generalItems].map(item => (
                        <button
                            key={item.id}
                            onClick={() => { setActiveTab(item.id as any); setMobileMenuOpen(false); }}
                            className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl text-lg transition-colors ${activeTab === item.id ? 'bg-[#c5a880] text-black font-bold' : 'text-gray-300 hover:bg-[#222]'}`}
                        >
                            <item.icon size={22} /> <span>{item.label}</span>
                        </button>
                    ))}
                </nav>
            </div>
        )}

        <div className="p-4 md:p-8 max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    
                    {/* Dashboard Header */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-2">
                        <div>
                            <h2 className="text-4xl font-serif font-bold text-white mb-2">Dashboard</h2>
                            <p className="text-gray-400">Plan, prioritize, and manage studio operations.</p>
                        </div>
                        <div className="flex gap-3">
                            <Button variant="secondary" className="rounded-xl px-6" onClick={() => { setNewClassDate(new Date().toISOString().split('T')[0]); setClassModalOpen(true); }}>
                                + Add Class
                            </Button>
                        </div>
                    </div>

                    {/* Stats Grid - Bento Style */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        
                        {/* HERO CARD - Active Guests -> CLIENTS */}
                        <div 
                            onClick={() => setActiveTab('clients')}
                            className="bg-[#c5a880] p-6 rounded-[2rem] shadow-xl relative overflow-hidden flex flex-col justify-between h-48 group hover:scale-[1.02] transition-transform duration-300 cursor-pointer hover:shadow-2xl"
                        >
                            <div className="absolute top-0 right-0 p-6 opacity-20">
                                <Users size={100} className="text-black" />
                            </div>
                            <div className="flex justify-between items-start relative z-10">
                                <p className="text-black/70 font-bold text-sm uppercase tracking-wider">{t('active_members')}</p>
                                <div className="bg-black/10 p-2 rounded-full transform rotate-45">
                                    <ArrowUp size={20} className="text-black" />
                                </div>
                            </div>
                            <div className="relative z-10">
                                <p className="text-5xl font-serif font-bold text-black mb-1">{users.length}</p>
                                <div className="inline-flex items-center gap-1 bg-black/10 px-3 py-1 rounded-full text-xs font-bold text-black/80">
                                    <TrendingUp size={12} /> +12% from last month
                                </div>
                            </div>
                        </div>

                        {/* Card 2 - Classes Today -> SCHEDULE */}
                        <div 
                            onClick={() => setActiveTab('schedule')}
                            className="bg-[#1c1c1c] p-6 rounded-[2rem] border border-[#333] shadow-sm flex flex-col justify-between h-48 hover:border-[#c5a880] transition-colors duration-300 cursor-pointer"
                        >
                            <div className="flex justify-between items-start">
                                <p className="text-gray-400 font-bold text-sm uppercase tracking-wider">Classes Today</p>
                                <div className="bg-[#333] p-2 rounded-full transform -rotate-45">
                                    <ArrowUp size={20} className="text-gray-400" />
                                </div>
                            </div>
                            <div>
                                <p className="text-5xl font-serif font-bold text-white mb-1">{classes.length}</p>
                                <div className="inline-flex items-center gap-1 bg-[#333] px-3 py-1 rounded-full text-xs text-gray-400">
                                    <Check size={12} className="text-green-500" /> All running smoothly
                                </div>
                            </div>
                        </div>

                        {/* Card 3 - Revenue -> MEMBERSHIPS (Sales) */}
                        <div 
                            onClick={() => setActiveTab('memberships')}
                            className="bg-[#1c1c1c] p-6 rounded-[2rem] border border-[#333] shadow-sm flex flex-col justify-between h-48 hover:border-[#c5a880] transition-colors duration-300 cursor-pointer"
                        >
                            <div className="flex justify-between items-start">
                                <p className="text-gray-400 font-bold text-sm uppercase tracking-wider">Est. Revenue</p>
                                <div className="bg-[#333] p-2 rounded-full transform -rotate-45">
                                    <ArrowUp size={20} className="text-gray-400" />
                                </div>
                            </div>
                            <div>
                                <p className="text-4xl font-serif font-bold text-[#c5a880] mb-1">142M <span className="text-lg text-gray-500 font-sans font-normal">IDR</span></p>
                                <div className="inline-flex items-center gap-1 bg-[#333] px-3 py-1 rounded-full text-xs text-gray-400">
                                    +5% from last week
                                </div>
                            </div>
                        </div>

                        {/* Card 4 - Pending -> SCHEDULE (Approvals) */}
                        <div 
                            onClick={() => setActiveTab('schedule')}
                            className="bg-[#1c1c1c] p-6 rounded-[2rem] border border-[#333] shadow-sm flex flex-col justify-between h-48 hover:border-[#c5a880] transition-colors duration-300 cursor-pointer"
                        >
                            <div className="flex justify-between items-start">
                                <p className="text-gray-400 font-bold text-sm uppercase tracking-wider">Pending</p>
                                <div className="bg-[#333] p-2 rounded-full">
                                    <MoreHorizontal size={20} className="text-gray-400" />
                                </div>
                            </div>
                            <div>
                                <p className="text-5xl font-serif font-bold text-white mb-1">{pendingRequests.length}</p>
                                <div className="inline-flex items-center gap-1 bg-[#333] px-3 py-1 rounded-full text-xs text-gray-400">
                                    Approvals needed
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Revenue Chart - Wide */}
                        <div className="lg:col-span-2 bg-[#1c1c1c] p-8 rounded-[2rem] shadow-sm border border-[#333] flex flex-col min-h-[400px]">
                             <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-gray-200 font-serif">Revenue Analytics</h3>
                                <div className="flex gap-2">
                                    <span className="text-xs text-gray-500 bg-[#333] px-3 py-1 rounded-full">Weekly</span>
                                </div>
                             </div>
                             <div className="flex-1 w-full min-h-0">
                                 <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={REVENUE_DATA}>
                                        <defs>
                                            <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#c5a880" stopOpacity={0.8}/>
                                                <stop offset="95%" stopColor="#c5a880" stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
                                        <XAxis dataKey="name" tick={{fill: '#666'}} axisLine={false} tickLine={false} />
                                        <YAxis tick={{fill: '#666'}} axisLine={false} tickLine={false} />
                                        <Tooltip contentStyle={{backgroundColor: '#111', border: '1px solid #444', color: '#fff', borderRadius: '12px'}} />
                                        <Area type="monotone" dataKey="revenue" stroke="#c5a880" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                                    </AreaChart>
                                 </ResponsiveContainer>
                             </div>
                        </div>

                        {/* Pie Chart - Narrow */}
                        <div className="lg:col-span-1 bg-[#1c1c1c] p-8 rounded-[2rem] shadow-sm border border-[#333] flex flex-col min-h-[400px]">
                            <h3 className="text-xl font-bold text-gray-200 font-serif mb-2">Class Distribution</h3>
                            <div className="flex-1 relative">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={classTypeDistribution}
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                            stroke="none"
                                        >
                                            {classTypeDistribution.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={{backgroundColor: '#111', border: '1px solid #444', borderRadius: '12px', color: '#fff'}} />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                    <span className="text-3xl font-bold text-white">{classes.length}</span>
                                    <span className="text-xs text-gray-500 uppercase">Total</span>
                                </div>
                            </div>
                            <div className="space-y-2 mt-4">
                                {classTypeDistribution.slice(0, 3).map((item, idx) => (
                                    <div key={item.name} className="flex items-center justify-between text-sm">
                                        <div className="flex items-center gap-2">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                                            <span className="text-gray-300">{item.name}</span>
                                        </div>
                                        <span className="text-gray-500">{Math.round((item.value / classes.length) * 100)}%</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* CHECK-IN TAB (Restored) */}
            {activeTab === 'checkin' && (
                <div className="max-w-2xl mx-auto space-y-6">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold font-serif text-[#c5a880]">{t('checkin')}</h2>
                        <p className="text-gray-500">Scan client QR code for entry</p>
                    </div>
                     <div className="relative bg-black rounded-[2rem] overflow-hidden aspect-[4/3] shadow-2xl border-4 border-[#333]">
                        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover opacity-80"></video>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-64 h-64 border-2 border-[#c5a880]/50 rounded-3xl relative">
                                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-[#c5a880] -mt-1 -ml-1"></div>
                                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-[#c5a880] -mt-1 -mr-1"></div>
                                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-[#c5a880] -mb-1 -ml-1"></div>
                                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-[#c5a880] -mb-1 -mr-1"></div>
                                <div className="w-full h-0.5 bg-red-500 absolute top-0 animate-[scan_2s_infinite]"></div>
                            </div>
                        </div>
                        {scanResult && (
                             <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center text-center p-6 transition-all duration-300">
                                {scanResult.status === 'success' ? (
                                    <>
                                        <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mb-4 border border-green-500"><Check className="text-green-500 w-10 h-10" /></div>
                                        <h3 className="text-2xl font-bold text-white mb-2">{t('access_granted')}</h3>
                                        <div className="bg-[#1c1c1c] rounded-2xl p-4 flex items-center gap-4 text-left w-full max-w-sm border border-[#333]"><img src={scanResult.user?.photoUrl} className="w-12 h-12 rounded-full object-cover" /><div><p className="font-bold text-white">{scanResult.user?.name}</p><p className="text-green-400 text-sm">{scanResult.user?.subscription?.isUnlimited ? 'Unlimited Access' : `Credits: ${scanResult.user?.subscription?.credits}`}</p></div></div>
                                    </>
                                ) : (
                                    <>
                                        <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-4 border border-red-500"><X className="text-red-500 w-10 h-10" /></div>
                                        <h3 className="text-2xl font-bold text-white mb-1">{t('access_denied')}</h3>
                                        <p className="text-gray-300">{scanResult.message}</p>
                                    </>
                                )}
                             </div>
                        )}
                    </div>
                    <div className="flex justify-center">
                        <Button onClick={handleSimulateScan} size="lg" className="shadow-lg bg-[#333] hover:bg-[#444] text-[#c5a880] border border-[#555] rounded-xl"><Camera className="mr-2 h-5 w-5" /> Simulate Scan</Button>
                    </div>
                </div>
            )}

            {/* SCHEDULE TAB (Restored) */}
            {activeTab === 'schedule' && (
                <div>
                   <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold text-white font-serif">{t('schedule')}</h2>
                        <Button onClick={() => { setNewClassDate(new Date().toISOString().split('T')[0]); setClassModalOpen(true); }} className="flex items-center gap-2 bg-[#c5a880] text-black rounded-xl"><Plus size={18} /> {t('add_class')}</Button>
                   </div>
                   <MonthCalendar currentDate={calendarDate} onNavigate={(dir) => { const newDate = new Date(calendarDate); newDate.setMonth(calendarDate.getMonth() + (dir === 'next' ? 1 : -1)); setCalendarDate(newDate); }} onDayClick={(date) => setSelectedDate(date)} events={calendarEvents} />
                </div>
            )}

            {/* TRAINERS TAB (Restored) */}
            {activeTab === 'trainers' && (
                <div className="space-y-6">
                    <div className="flex justify-between items-center"><h2 className="text-2xl font-bold text-white font-serif">{t('trainers')}</h2><Button onClick={() => { setEditingTrainer(null); setTrainerModalOpen(true); }} className="bg-[#c5a880] text-black rounded-xl">{t('create_new')}</Button></div>
                    {/* Analytics Chart */}
                    <div className="bg-[#1c1c1c] p-6 rounded-[2rem] border border-[#333]">
                        <h3 className="font-bold text-gray-300 mb-4">Workload Distribution</h3>
                        <div className="h-64">
                             <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={trainerWorkload}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
                                    <XAxis dataKey="name" tick={{fill: '#888'}} axisLine={false} tickLine={false} />
                                    <YAxis tick={{fill: '#888'}} axisLine={false} tickLine={false} />
                                    <Tooltip contentStyle={{backgroundColor: '#111', border: '1px solid #444', color: '#fff'}} cursor={{fill: '#333'}} />
                                    <Bar dataKey="classes" fill="#c5a880" radius={[4, 4, 0, 0]} barSize={40} />
                                </BarChart>
                             </ResponsiveContainer>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{trainers.map(t => (<div key={t.id} className="bg-[#1c1c1c] rounded-[2rem] shadow-sm border border-[#333] overflow-hidden flex flex-col group hover:border-[#c5a880] transition-colors"><div className="h-24 bg-gradient-to-r from-[#2a2a2a] to-[#111] relative"><div className="absolute -bottom-10 left-6">{t.photoUrl ? (<img src={t.photoUrl} className="w-20 h-20 rounded-full object-cover border-4 border-[#1c1c1c] shadow-lg" />) : (<div className="w-20 h-20 bg-[#333] rounded-full flex items-center justify-center text-[#c5a880] font-bold border-4 border-[#1c1c1c] text-2xl font-serif">{t.name[0]}</div>)}</div></div><div className="pt-12 p-6 flex-1"><div className="flex justify-between items-start"><h3 className="font-bold text-lg text-gray-200 font-serif">{t.name}</h3><button onClick={() => openEditTrainer(t)} className="text-gray-500 hover:text-[#c5a880]"><Edit2 size={16}/></button></div><div className="flex flex-wrap gap-1 mt-2 mb-3">{t.specialties.map(spec => (<span key={spec} className="px-2 py-0.5 rounded-full bg-[#333] text-[#c5a880] text-xs font-medium border border-[#444]">{spec}</span>))}</div><p className="text-sm text-gray-400 line-clamp-3">{t.description || "No description provided."}</p></div></div>))}</div>
                </div>
            )}

            {/* TEMPLATES TAB (Restored) */}
            {activeTab === 'templates' && (
                <div className="space-y-6">
                     <div className="flex justify-between items-center"><h2 className="text-2xl font-bold text-white font-serif">{t('templates')}</h2><Button onClick={() => { setEditingTemplate(null); setTemplateModalOpen(true); }} className="bg-[#c5a880] text-black rounded-xl">{t('create_new')}</Button></div>
                    <div className="space-y-3">{templates.map(tmpl => (<div key={tmpl.id} className="bg-[#1c1c1c] p-6 rounded-2xl border border-[#333] flex justify-between items-center hover:border-[#c5a880] transition-colors"><div className="flex gap-4 items-center">{tmpl.photoUrl && <img src={tmpl.photoUrl} className="w-12 h-12 object-cover rounded-xl" />}<div><h3 className="font-bold text-gray-200">{tmpl.name}</h3><p className="text-sm text-gray-500">{tmpl.type} • {tmpl.defaultDuration} min • Max {tmpl.defaultCapacity}</p></div></div><Button variant="outline" size="sm" className="rounded-xl border-[#444] text-gray-400" onClick={() => openEditTemplate(tmpl)}>{t('edit')}</Button></div>))}</div>
                </div>
            )}

            {/* MESSAGES TAB (Restored) */}
            {activeTab === 'messages' && (
                <div className="flex h-[calc(100vh-8rem)] bg-[#1c1c1c] rounded-[2rem] shadow-sm border border-[#333] overflow-hidden">
                    <div className="w-1/3 border-r border-[#333] flex flex-col">
                        <div className="p-4 border-b border-[#333] bg-[#222]">
                            <h3 className="font-bold text-gray-300 mb-2">Client Conversations</h3>
                            <div className="flex gap-2 mb-2">
                                <Button size="sm" fullWidth onClick={() => setShowBroadcastModal(true)} className="bg-[#333] hover:bg-[#444] text-[#c5a880] text-xs flex items-center justify-center gap-2 rounded-xl"><Megaphone size={14} /> Broadcast</Button>
                            </div>
                            <div className="relative"><Search className="absolute left-2 top-2.5 text-gray-500" size={14} /><input placeholder="Search..." className="w-full pl-8 p-2 bg-[#111] border border-[#333] rounded-xl text-sm text-white focus:border-[#c5a880] outline-none" value={messageSearchTerm} onChange={(e) => setMessageSearchTerm(e.target.value)} /></div>
                        </div>
                        <div className="overflow-y-auto flex-1">{filteredMessageUsers.map(u => (<div key={u.id} onClick={() => setSelectedChatUser(u)} className={`p-4 border-b border-[#333] cursor-pointer hover:bg-[#2a2a2a] ${selectedChatUser?.id === u.id ? 'bg-[#2a2a2a]' : ''}`}><div className="flex items-center gap-3"><img src={u.photoUrl} className="w-10 h-10 rounded-full object-cover" /><div><p className="font-bold text-sm text-gray-200">{u.name}</p><p className="text-xs text-gray-500 truncate w-32">{u.chatHistory.length > 0 ? u.chatHistory[u.chatHistory.length - 1].text : 'No messages'}</p></div></div></div>))}</div>
                    </div>
                    <div className="flex-1 flex flex-col bg-[#111]">{selectedChatUser ? (<><div className="p-4 border-b border-[#333] bg-[#1c1c1c] flex items-center gap-3"><img src={selectedChatUser.photoUrl} className="w-8 h-8 rounded-full object-cover" /><h3 className="font-bold text-gray-200">{selectedChatUser.name}</h3></div><div className="flex-1 p-4 overflow-y-auto space-y-4">{selectedChatUser.chatHistory.map(msg => (<div key={msg.id} className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[70%] p-3 rounded-2xl text-sm shadow-sm ${msg.sender === 'admin' ? 'bg-[#c5a880] text-black rounded-br-none' : 'bg-[#333] text-gray-300 rounded-bl-none'}`}>{msg.text}</div></div>))}{selectedChatUser.chatHistory.length === 0 && <p className="text-center text-gray-500 mt-10">Start a new conversation with {selectedChatUser.name}.</p>}</div><div className="p-4 border-t border-[#333] flex gap-2 bg-[#1c1c1c]"><input className="flex-1 p-3 border border-[#444] rounded-2xl bg-[#111] text-white focus:border-[#c5a880] outline-none" placeholder="Type a reply..." value={adminMsgText} onChange={e => setAdminMsgText(e.target.value)} onKeyDown={e => e.key === 'Enter' && (onSendMessage(selectedChatUser.id, adminMsgText), setAdminMsgText(''))} /><Button onClick={() => { onSendMessage(selectedChatUser.id, adminMsgText); setAdminMsgText(''); }} className="bg-[#c5a880] text-black rounded-xl"><Send size={18} /></Button></div></>) : (<div className="flex-1 flex items-center justify-center text-gray-500">Select a client to start chatting</div>)}</div>
                </div>
            )}

            {/* MEMBERSHIPS TAB (Restored) */}
             {activeTab === 'memberships' && (
                <div className="space-y-6">
                     <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-bold text-white font-serif">{t('memberships')}</h2>
                        <Button onClick={() => { setEditingPlan(null); setPlanModalOpen(true); }} className="bg-[#c5a880] text-black rounded-xl">{t('create_new')}</Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                         {membershipPlans.map(p => (
                             <div key={p.id} className="bg-[#1c1c1c] p-8 rounded-[2rem] border border-[#333] flex flex-col justify-between hover:border-[#c5a880] transition-colors shadow-lg">
                                 <div>
                                     <h3 className="font-bold text-xl text-[#c5a880] font-serif mb-2">{p.name}</h3>
                                     <div className="text-3xl font-bold text-white mb-6">
                                         <span className="text-sm text-gray-400 mr-1">IDR</span>
                                         {p.price.toLocaleString()}
                                         <span className="text-sm text-gray-500 font-normal"> / {p.durationMonths} mo</span>
                                     </div>
                                     <div className="space-y-3 text-sm text-gray-400">
                                         <div className="flex justify-between border-b border-[#333] pb-2">
                                             <span>Duration</span>
                                             <span className="text-gray-200">{p.durationMonths} Months</span>
                                         </div>
                                         <div className="flex justify-between border-b border-[#333] pb-2">
                                             <span>Max People</span>
                                             <span className="text-gray-200">{p.maxPeople}</span>
                                         </div>
                                     </div>
                                 </div>
                                 <Button variant="outline" size="sm" onClick={() => openEditPlan(p)} className="mt-8 w-full border-[#444] text-gray-300 hover:text-[#c5a880] hover:border-[#c5a880] rounded-xl">{t('edit')}</Button>
                             </div>
                         ))}
                    </div>
                </div>
            )}

            {activeTab === 'settings' && (
                <div className="space-y-6">
                    <h2 className="text-2xl font-bold text-white font-serif">{t('settings')}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                         <div className="bg-[#1c1c1c] p-8 rounded-[2rem] border border-[#333]">
                             <h3 className="font-bold text-[#c5a880] mb-4 text-lg">{t('booking_policy')}</h3>
                             <div className="space-y-4">
                                 <div>
                                     <label className="text-sm text-gray-500 block mb-1">{t('booking_window')}</label>
                                     <input type="number" value={settings.bookingWindowDays} onChange={e => setSettings({...settings, bookingWindowDays: parseInt(e.target.value)})} className="w-full bg-[#111] border border-[#444] rounded-xl p-3 text-white" />
                                 </div>
                                 <div>
                                     <label className="text-sm text-gray-500 block mb-1">{t('cancel_window')}</label>
                                     <input type="number" value={settings.cancellationWindowHours} onChange={e => setSettings({...settings, cancellationWindowHours: parseInt(e.target.value)})} className="w-full bg-[#111] border border-[#444] rounded-xl p-3 text-white" />
                                 </div>
                                 <div className="flex items-center gap-2 mt-4">
                                     <input type="checkbox" checked={settings.autoPromoteWaitlist} onChange={e => setSettings({...settings, autoPromoteWaitlist: e.target.checked})} className="accent-[#c5a880] w-5 h-5" />
                                     <label className="text-sm text-gray-300">Auto-promote from Waitlist</label>
                                 </div>
                             </div>
                         </div>
                    </div>
                </div>
            )}

            {/* CLIENTS TAB (Overhauled for Full Client Card) */}
            {activeTab === 'clients' && (
                <div className="space-y-6">
                    <div className="flex justify-between items-center"><h2 className="text-2xl font-bold text-white font-serif">{t('clients')}</h2><Button onClick={() => { setClientModalOpen(true); }} className="bg-[#c5a880] text-black rounded-xl">{t('create_new')}</Button></div>
                    <div className="relative"><Search className="absolute left-3 top-3.5 text-gray-500" size={18} /><input placeholder="Search guests by name or email..." className="w-full pl-10 p-3 bg-[#111] border border-[#333] rounded-xl text-white focus:border-[#c5a880] outline-none" value={clientSearchTerm} onChange={(e) => setClientSearchTerm(e.target.value)} /></div>
                    <div className="bg-[#1c1c1c] rounded-[2rem] shadow border border-[#333] overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[600px]">
                                <thead>
                                    <tr className="bg-[#222] text-gray-400 text-sm">
                                        <th className="p-6 border-b border-[#333]">{t('name')}</th>
                                        <th 
                                            className="p-6 border-b border-[#333] cursor-pointer hover:text-white"
                                            onClick={() => handleSort('plan')}
                                        >
                                            <div className="flex items-center gap-2">{t('plan')} {sortConfig.key === 'plan' && (sortConfig.direction === 'asc' ? <ArrowUp size={14}/> : <ArrowDown size={14}/>)}</div>
                                        </th>
                                        <th className="p-6 border-b border-[#333] text-center">Visits</th>
                                        <th 
                                            className="p-6 border-b border-[#333] cursor-pointer hover:text-white"
                                            onClick={() => handleSort('expiry')}
                                        >
                                            <div className="flex items-center gap-2">{t('expiry_date')} {sortConfig.key === 'expiry' && (sortConfig.direction === 'asc' ? <ArrowUp size={14}/> : <ArrowDown size={14}/>)}</div>
                                        </th>
                                        <th className="p-6 border-b border-[#333]">{t('tags')}</th>
                                    </tr>
                                </thead>
                                <tbody>{sortedUsers.map(user => (
                                    <tr key={user.id} onClick={() => handleClientCardOpen(user)} className="hover:bg-[#2a2a2a] cursor-pointer transition-colors group">
                                        <td className="p-6 border-b border-[#333] flex items-center gap-3"><img src={user.photoUrl} className="w-10 h-10 rounded-full object-cover border-2 border-transparent group-hover:border-[#c5a880]" /><span className="font-medium text-gray-200">{user.name}</span></td>
                                        <td className="p-6 border-b border-[#333] text-sm text-gray-300">{user.subscription?.name || "No Plan"}</td>
                                        <td className="p-6 border-b border-[#333] text-sm text-gray-300 text-center">{getClientVisitCount(user.id)}</td>
                                        <td className="p-6 border-b border-[#333] text-sm text-[#c5a880]">{user.subscription?.expiryDate ? new Date(user.subscription.expiryDate).toLocaleDateString() : '-'}</td>
                                        <td className="p-6 border-b border-[#333]"><div className="flex gap-1 flex-wrap">{user.tags?.slice(0, 3).map(tag => <span key={tag} className="text-[10px] bg-blue-900/40 text-blue-300 px-2 py-1 rounded">{tag}</span>)}</div></td>
                                    </tr>
                                ))}</tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
            
            {/* --- CLIENT CARD MODAL (Full Implementation) --- */}
            {selectedClient && (
                <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[70] p-4 backdrop-blur-sm" onClick={() => setSelectedClient(null)}>
                    <div className="bg-[#1c1c1c] rounded-2xl w-full max-w-4xl h-[90vh] border border-[#333] flex flex-col md:flex-row overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
                        
                        {/* Sidebar: Profile & Actions */}
                        <div className="w-full md:w-1/3 bg-[#161616] p-6 border-r border-[#333] flex flex-col overflow-y-auto">
                            <div className="text-center mb-6">
                                <div className="relative inline-block">
                                    <img src={selectedClient.photoUrl} className="w-24 h-24 rounded-full object-cover border-4 border-[#c5a880] mb-3 mx-auto shadow-lg shadow-[#c5a880]/20" />
                                </div>
                                <h2 className="text-xl font-bold text-white font-serif">{selectedClient.name}</h2>
                                <p className="text-sm text-gray-500">{selectedClient.email}</p>
                                <p className="text-xs text-[#c5a880] mt-1 uppercase tracking-widest">{selectedClient.subscription?.name || "No Plan"}</p>
                            </div>

                            <div className="mb-6">
                                <label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">{t('tags')}</label>
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {selectedClient.tags?.map(tag => (
                                        <span key={tag} className="text-xs bg-blue-900/30 text-blue-300 px-2 py-1 rounded-full flex items-center gap-1 border border-blue-800">
                                            {tag} <button onClick={() => handleRemoveTag(tag)} className="hover:text-white"><X size={10}/></button>
                                        </span>
                                    ))}
                                </div>
                                <div className="relative">
                                    <button 
                                        onClick={() => setIsTagDropdownOpen(!isTagDropdownOpen)}
                                        className="text-xs flex items-center gap-1 text-gray-400 hover:text-[#c5a880] border border-[#333] px-2 py-1 rounded"
                                    >
                                        <Plus size={12}/> {t('add_tag')}
                                    </button>
                                    {isTagDropdownOpen && (
                                        <div className="absolute top-full left-0 mt-1 w-48 bg-[#222] border border-[#444] rounded-lg shadow-xl z-50 p-2">
                                            <input 
                                                autoFocus
                                                placeholder="Type tag name..."
                                                className="w-full bg-[#111] border border-[#333] rounded text-xs p-1 text-white mb-2"
                                                value={newTagInput}
                                                onChange={e => setNewTagInput(e.target.value)}
                                                onKeyDown={e => { if(e.key === 'Enter') handleAddTag(newTagInput); }}
                                            />
                                            <div className="max-h-32 overflow-y-auto space-y-1">
                                                {getAllUniqueTags().filter(t => !selectedClient.tags.includes(t) && t.toLowerCase().includes(newTagInput.toLowerCase())).map(t => (
                                                    <button key={t} onClick={() => handleAddTag(t)} className="block w-full text-left text-xs text-gray-300 hover:bg-[#333] p-1 rounded">{t}</button>
                                                ))}
                                                {newTagInput && !getAllUniqueTags().includes(newTagInput) && (
                                                    <button onClick={() => handleAddTag(newTagInput)} className="block w-full text-left text-xs text-[#c5a880] hover:bg-[#333] p-1 rounded">Create "{newTagInput}"</button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2 mt-auto">
                                <Button fullWidth variant="outline" className="text-gray-300 border-[#333] rounded-xl" onClick={() => { handleJumpToChat(selectedClient); setSelectedClient(null); }}>
                                    <MessageSquare size={16} className="mr-2"/> Message
                                </Button>
                                <Button fullWidth variant="danger" className="bg-red-900/20 text-red-400 border border-red-900/50 hover:bg-red-900/40 rounded-xl">
                                    Ban Member
                                </Button>
                            </div>
                        </div>

                        {/* Main Content Area */}
                        <div className="flex-1 flex flex-col bg-[#1c1c1c]">
                            <div className="flex border-b border-[#333]">
                                <button onClick={() => setClientCardTab('overview')} className={`flex-1 py-4 text-sm font-medium border-b-2 ${clientCardTab === 'overview' ? 'border-[#c5a880] text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}>{t('dashboard')}</button>
                                <button onClick={() => setClientCardTab('fields')} className={`flex-1 py-4 text-sm font-medium border-b-2 ${clientCardTab === 'fields' ? 'border-[#c5a880] text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}>{t('custom_fields')}</button>
                                <button onClick={() => setClientCardTab('logs')} className={`flex-1 py-4 text-sm font-medium border-b-2 ${clientCardTab === 'logs' ? 'border-[#c5a880] text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}>{t('activity_log')}</button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-6">
                                {clientCardTab === 'overview' && (
                                    <div className="space-y-6">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="bg-[#111] p-4 rounded-xl border border-[#333]">
                                                <p className="text-xs text-gray-500 uppercase">Total Visits</p>
                                                <p className="text-2xl font-bold text-white">{getClientVisitCount(selectedClient.id)}</p>
                                            </div>
                                            <div className="bg-[#111] p-4 rounded-xl border border-[#333]">
                                                <p className="text-xs text-gray-500 uppercase">Streak</p>
                                                <p className="text-2xl font-bold text-[#c5a880]">{selectedClient.gamification.streakDays} Days</p>
                                            </div>
                                        </div>
                                        
                                        <div className="bg-[#111] p-4 rounded-xl border border-[#333]">
                                            <h4 className="font-bold text-gray-300 mb-3 text-sm uppercase">Subscription</h4>
                                            <div className="flex justify-between items-center text-sm mb-2">
                                                <span className="text-gray-500">Plan</span>
                                                <span className="text-white">{selectedClient.subscription?.name}</span>
                                            </div>
                                            <div className="flex justify-between items-center text-sm mb-2">
                                                <span className="text-gray-500">Credits Left</span>
                                                <span className="text-white">{selectedClient.subscription?.isUnlimited ? 'Unlimited' : selectedClient.subscription?.credits}</span>
                                            </div>
                                            <div className="flex justify-between items-center text-sm">
                                                <span className="text-gray-500">Expires</span>
                                                <span className="text-white">{selectedClient.subscription?.expiryDate ? new Date(selectedClient.subscription.expiryDate).toLocaleDateString() : 'N/A'}</span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {clientCardTab === 'fields' && (
                                    <div className="space-y-6">
                                        <div className="flex justify-between items-center mb-2">
                                            <h4 className="font-bold text-white text-sm">{t('custom_fields')}</h4>
                                            <button onClick={() => setShowAddField(!showAddField)} className="text-xs text-[#c5a880] hover:underline flex items-center gap-1"><Plus size={12}/> {t('add_field')}</button>
                                        </div>

                                        {showAddField && (
                                            <div className="bg-[#222] p-3 rounded mb-4 border border-[#444] animate-in fade-in slide-in-from-top-2">
                                                <div className="flex gap-2">
                                                    <input placeholder={t('field_label')} value={newFieldLabel} onChange={e => setNewFieldLabel(e.target.value)} className="flex-1 bg-[#111] border border-[#333] rounded px-2 py-1 text-sm text-white" />
                                                    <select value={newFieldType} onChange={e => setNewFieldType(e.target.value as any)} className="bg-[#111] border border-[#333] rounded px-2 py-1 text-sm text-white">
                                                        <option value="text">Text</option>
                                                        <option value="number">Number</option>
                                                        <option value="date">Date</option>
                                                    </select>
                                                    <Button size="sm" onClick={handleAddCustomFieldDef} className="bg-[#c5a880] text-black">Add</Button>
                                                </div>
                                            </div>
                                        )}

                                        <div className="space-y-4">
                                            {customFieldDefs.length === 0 && <p className="text-gray-500 text-sm italic">No custom fields defined.</p>}
                                            {customFieldDefs.map(def => (
                                                <div key={def.id}>
                                                    <label className="text-xs text-gray-500 mb-1 block">{def.label}</label>
                                                    <input 
                                                        type={def.type} 
                                                        className="w-full bg-[#111] border border-[#333] rounded p-2 text-sm text-white focus:border-[#c5a880] outline-none"
                                                        value={selectedClient.customFields?.[def.id] || ""}
                                                        onChange={e => handleUpdateCustomFieldValue(selectedClient.id, def.id, e.target.value)}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {clientCardTab === 'logs' && (
                                    <div className="space-y-4">
                                        {(!selectedClient.logs || selectedClient.logs.length === 0) && <p className="text-gray-500 text-sm italic">No activity recorded.</p>}
                                        {selectedClient.logs?.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map(log => (
                                            <div key={log.id} className="relative pl-6 pb-4 border-l border-[#333] last:border-0 last:pb-0">
                                                <div className="absolute -left-1.5 top-1 w-3 h-3 rounded-full bg-[#c5a880]"></div>
                                                <div className="flex justify-between items-start">
                                                    <span className="text-sm font-bold text-white capitalize">{log.action}</span>
                                                    <span className="text-[10px] text-gray-500">{new Date(log.timestamp).toLocaleString()}</span>
                                                </div>
                                                <p className="text-xs text-gray-400 mt-1">{log.details}</p>
                                                {log.performedBy && <p className="text-[10px] text-gray-600 mt-1">By: {log.performedBy}</p>}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Create Client Modal */}
            {isClientModalOpen && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setClientModalOpen(false)}>
                    <div className="bg-[#1c1c1c] rounded-2xl p-6 w-full max-w-md border border-[#333]" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold text-[#c5a880] font-serif">{t('create_new')}</h3><button onClick={() => setClientModalOpen(false)} className="text-gray-500 hover:text-white"><X size={20}/></button></div>
                        <div className="space-y-4">
                            <input placeholder={t('name')} value={newClientName} onChange={e => setNewClientName(e.target.value)} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" />
                            <input placeholder={t('email')} value={newClientEmail} onChange={e => setNewClientEmail(e.target.value)} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" />
                            <input placeholder={t('password')} type="text" value={newClientPassword} onChange={e => setNewClientPassword(e.target.value)} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" />
                            <div className="pt-4 border-t border-[#333]"><h4 className="text-[#c5a880] font-serif font-bold mb-3">{t('memberships')}</h4><div className="space-y-3"><div><label className="text-xs text-gray-500">{t('plan')}</label><select value={clientSelectedPlanId} onChange={(e) => setClientSelectedPlanId(e.target.value)} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none"><option value="">No Plan</option>{membershipPlans.map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}</select></div></div></div>
                            <div className="flex gap-2 justify-end mt-6">
                                <Button variant="secondary" onClick={() => setClientModalOpen(false)}>{t('cancel')}</Button>
                                <Button onClick={() => { 
                                    onAddClient({ id: Math.random().toString(), name: newClientName, email: newClientEmail, role: 'client', password: newClientPassword || '123456', phone: '', photoUrl: 'https://picsum.photos/200', subscription: { id: Math.random().toString(), name: 'New Member', credits: 0, expiryDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(), type: 'hybrid', isUnlimited: true }, stats: [], chatHistory: [], notifications: [], gamification: { streakDays: 0, totalClasses: 0, badges: [], level: 'New' }, tags: [], logs: [], customFields: {} }); 
                                    setClientModalOpen(false); 
                                }} className="bg-[#c5a880] text-black">{t('create_new')}</Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Plan Modal (Restored) */}
            {isPlanModalOpen && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setPlanModalOpen(false)}>
                    <div className="bg-[#1c1c1c] rounded-xl p-6 w-full max-w-md border border-[#333]" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold text-[#c5a880] font-serif">{editingPlan ? 'Edit Membership Plan' : 'Create Membership Plan'}</h3><button onClick={() => setPlanModalOpen(false)} className="text-gray-500 hover:text-white"><X size={20}/></button></div>
                        <div className="space-y-4">
                            <input placeholder="Plan Name" value={newPlanName} onChange={e => setNewPlanName(e.target.value)} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" />
                            <div className="flex gap-4">
                                <div className="flex-1"><label className="text-xs text-gray-500">{t('price')} (IDR)</label><input type="number" value={newPlanPrice} onChange={e => setNewPlanPrice(Number(e.target.value))} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none"/></div>
                                <div className="flex-1"><label className="text-xs text-gray-500">{t('duration')}</label><input type="number" value={newPlanDuration} onChange={e => setNewPlanDuration(Number(e.target.value))} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none"/></div>
                            </div>
                            <div><label className="text-xs text-gray-500">{t('max_people')}</label><input type="number" value={newPlanMaxPeople} onChange={e => setNewPlanMaxPeople(Number(e.target.value))} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none"/></div>
                            <div className="flex gap-2 justify-end mt-6">
                                <Button variant="secondary" onClick={() => setPlanModalOpen(false)}>{t('cancel')}</Button>
                                <Button onClick={() => { if (editingPlan) { onUpdateMembershipPlan({ ...editingPlan, name: newPlanName, price: newPlanPrice, durationMonths: newPlanDuration, maxPeople: newPlanMaxPeople }); } else { onAddMembershipPlan({ id: Math.random().toString(), name: newPlanName, price: newPlanPrice, durationMonths: newPlanDuration, maxPeople: newPlanMaxPeople, currency: 'IDR' }); } setPlanModalOpen(false); }} className="bg-[#c5a880] text-black">{editingPlan ? t('update') : t('create_new')}</Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Trainer Modal (Restored) */}
            {isTrainerModalOpen && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setTrainerModalOpen(false)}>
                    <div className="bg-[#1c1c1c] rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto border border-[#333]" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold text-[#c5a880] font-serif">{editingTrainer ? t('edit') : t('create_new')}</h3><button onClick={() => setTrainerModalOpen(false)} className="text-gray-500 hover:text-white"><X size={20}/></button></div>
                        <div className="space-y-4">
                            <input placeholder="Trainer Name" value={newTrainerName} onChange={e => setNewTrainerName(e.target.value)} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" />
                            <textarea placeholder="Description" value={newTrainerDesc} onChange={e => setNewTrainerDesc(e.target.value)} className="w-full p-2 border border-[#444] rounded-lg h-20 bg-[#111] text-white focus:border-[#c5a880] outline-none" />
                            <div><label className="block text-sm font-medium text-gray-500 mb-2">{t('specialties')}</label><div className="flex flex-wrap gap-2">{Object.values(ClassType).map(type => (<button key={type} onClick={() => toggleTrainerSpecialty(type)} className={`px-3 py-1 text-xs rounded-full border ${newTrainerSpecialties.includes(type) ? 'bg-[#c5a880] text-black border-[#c5a880]' : 'bg-[#111] text-gray-400 border-[#444] hover:border-[#c5a880]'}`}>{type}</button>))}</div></div>
                            <div><label className="block text-xs font-medium text-gray-500 mb-1">{t('photo')}</label><input type="file" onChange={(e) => initiateImageUpload(e, setNewTrainerPhoto, 1)} className="text-sm text-gray-400" />{newTrainerPhoto && <img src={newTrainerPhoto} className="w-12 h-12 rounded-full mt-2 object-cover border border-[#c5a880]" />}</div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6"><Button variant="secondary" onClick={() => setTrainerModalOpen(false)}>{t('cancel')}</Button><Button onClick={() => { if (editingTrainer) { onUpdateTrainer({ ...editingTrainer, name: newTrainerName, description: newTrainerDesc, photoUrl: newTrainerPhoto, specialties: newTrainerSpecialties }); } else { onAddTrainer({ id: Math.random().toString(), name: newTrainerName, specialties: newTrainerSpecialties.length > 0 ? newTrainerSpecialties : [ClassType.GYM], description: newTrainerDesc, photoUrl: newTrainerPhoto }); } setTrainerModalOpen(false); }} className="bg-[#c5a880] text-black">{editingTrainer ? t('update') : t('create_new')}</Button></div>
                    </div>
                </div>
            )}

            {/* Template Modal (Restored) */}
            {isTemplateModalOpen && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setTemplateModalOpen(false)}>
                    <div className="bg-[#1c1c1c] rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto border border-[#333]" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold text-[#c5a880] font-serif">{editingTemplate ? t('edit') : t('create_new')}</h3><button onClick={() => setTemplateModalOpen(false)} className="text-gray-500 hover:text-white"><X size={20}/></button></div>
                        <div className="space-y-4">
                            <input placeholder="Template Name" value={newTemplateName} onChange={e => setNewTemplateName(e.target.value)} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" />
                            <div className="flex gap-4"><div className="flex-1"><label className="text-xs text-gray-500">Capacity</label><input type="number" value={newTemplateCap} onChange={e => setNewTemplateCap(Number(e.target.value))} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none"/></div><div className="flex-1"><label className="text-xs text-gray-500">Duration (min)</label><input type="number" value={newTemplateDur} onChange={e => setNewTemplateDur(Number(e.target.value))} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none"/></div></div>
                            <div><label className="block text-xs font-medium text-gray-500 mb-1">Description</label><textarea className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none h-20" value={newTemplateDesc} onChange={e => setNewTemplateDesc(e.target.value)} placeholder="Describe the workout..." /></div>
                            <div><label className="block text-xs font-medium text-gray-500 mb-1">Cover Image</label><input type="file" onChange={(e) => initiateImageUpload(e, setNewTemplatePhoto, 16/9)} className="text-sm text-gray-400" />{newTemplatePhoto && <img src={newTemplatePhoto} className="w-full h-32 object-cover rounded mt-2 border border-[#444]" />}</div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6"><Button variant="secondary" onClick={() => setTemplateModalOpen(false)}>{t('cancel')}</Button><Button onClick={() => { if (editingTemplate) { onUpdateTemplate({ ...editingTemplate, name: newTemplateName, defaultCapacity: newTemplateCap, defaultDuration: newTemplateDur, description: newTemplateDesc, photoUrl: newTemplatePhoto }); } else { onAddTemplate({ id: Math.random().toString(), name: newTemplateName, type: ClassType.YOGA, defaultDuration: newTemplateDur, defaultCapacity: newTemplateCap, description: newTemplateDesc, photoUrl: newTemplatePhoto }); } setTemplateModalOpen(false); }} className="bg-[#c5a880] text-black">{editingTemplate ? t('update') : t('create_new')}</Button></div>
                    </div>
                </div>
            )}

            {/* Class Modal (Restored) */}
            {isClassModalOpen && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setClassModalOpen(false)}>
                    <div className="bg-[#1c1c1c] rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto border border-[#333]" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold text-[#c5a880] font-serif">Create New Class</h3><button onClick={() => setClassModalOpen(false)} className="text-gray-500 hover:text-white"><X size={20}/></button></div>
                        <div className="space-y-4">
                            <div><label className="block text-sm font-medium text-gray-500">Use Template</label><select onChange={(e) => handleTemplateSelect(e.target.value)} className="w-full mt-1 p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none"><option value="">Select a template...</option>{templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
                            <div><label className="block text-sm font-medium text-gray-500">Class Name</label><input value={newClassName} onChange={(e) => setNewClassName(e.target.value)} className="w-full mt-1 p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" /></div>
                            <div className="flex gap-4"><div className="flex-1"><label className="block text-sm font-medium text-gray-500">Date</label><input type="date" value={newClassDate} onChange={e => setNewClassDate(e.target.value)} className="w-full mt-1 p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" /></div><div className="flex-1"><label className="block text-sm font-medium text-gray-500">Time</label><input type="time" value={newClassTime} onChange={e => setNewClassTime(e.target.value)} className="w-full mt-1 p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" /></div></div>
                            <div className="flex gap-4"><div className="flex-1"><label className="block text-sm font-medium text-gray-500">Trainer</label><select value={newClassTrainer} onChange={e => setNewClassTrainer(e.target.value)} className="w-full mt-1 p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none"><option value="">Select...</option>{trainers.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}</select></div><div className="flex-1"><label className="block text-sm font-medium text-gray-500">Max Capacity</label><input type="number" value={newClassCapacity} onChange={e => setNewClassCapacity(Number(e.target.value))} className="w-full mt-1 p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" /></div></div>
                            <div><label className="block text-xs font-medium text-gray-500 mb-1">Description</label><textarea className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none h-20" value={newClassDescription} onChange={e => setNewClassDescription(e.target.value)} /></div>
                            <div><label className="block text-xs font-medium text-gray-500 mb-1">Cover Image</label><input type="file" onChange={(e) => initiateImageUpload(e, setNewClassPhoto, 16/9)} className="text-sm text-gray-400" />{newClassPhoto && <img src={newClassPhoto} className="w-full h-32 object-cover rounded mt-2 border border-[#444]" />}</div>
                            <div className="flex gap-4 items-center"><div className="flex-1"><label className="block text-sm font-medium text-gray-500">Repeat (Weeks)</label><input type="number" min="1" max="12" value={recurrenceWeeks} onChange={e => setRecurrenceWeeks(Number(e.target.value))} className="w-full mt-1 p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" /></div><div className="flex items-center mt-6 flex-1"><input type="checkbox" id="paid" checked={newClassIsPaid} onChange={e => setNewClassIsPaid(e.target.checked)} className="w-4 h-4 text-[#c5a880] rounded" /><label htmlFor="paid" className="ml-2 text-sm text-gray-400">Paid Class</label></div></div>
                            <div className="flex gap-2 justify-end mt-6"><Button variant="secondary" onClick={() => setClassModalOpen(false)}>{t('cancel')}</Button><Button onClick={() => { const dateBase = newClassDate || new Date().toISOString().split('T')[0]; onAddClass({ id: Math.random().toString(), name: newClassName, trainer: newClassTrainer, type: ClassType.YOGA, startTime: new Date(`${dateBase}T${newClassTime}`).toISOString(), durationMinutes: 60, capacity: newClassCapacity, attendees: [], pendingAttendees: [], isPaid: newClassIsPaid, description: newClassDescription, photoUrl: newClassPhoto, waitlist: [], status: ClassStatus.AVAILABLE, location: { name: 'Main Studio', description: 'Standard location' }, feedback: [] }, recurrenceWeeks); setClassModalOpen(false); }} className="bg-[#c5a880] text-black">Create Class</Button></div>
                        </div>
                    </div>
                </div>
            )}

            {/* Class Detail Modal (Restored) */}
            {selectedClass && !isRescheduleModalOpen && (
                <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setSelectedClass(null)}>
                    <div className="bg-[#1c1c1c] rounded-xl w-full max-w-lg p-6 relative border border-[#333] max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => setSelectedClass(null)} className="absolute top-4 right-4 text-gray-400 hover:text-white"><X size={20}/></button>
                        <div className="mb-6"><h2 className="text-2xl font-serif font-bold text-[#c5a880]">{selectedClass.name}</h2><p className="text-gray-400 text-sm mt-1">{new Date(selectedClass.startTime).toLocaleDateString()} at {new Date(selectedClass.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p><p className="text-gray-500 text-sm">{selectedClass.trainer} • {selectedClass.type}</p></div>
                        <div className="bg-[#111] p-4 rounded-lg mb-6 border border-[#333]"><h4 className="font-bold text-gray-300 text-sm mb-3 uppercase tracking-wide flex items-center gap-2"><UserPlus size={16} className="text-[#c5a880]"/> Add Client</h4><div className="flex gap-2"><select className="flex-1 p-2 bg-[#222] border border-[#444] rounded text-sm text-gray-200 outline-none focus:border-[#c5a880]" value={selectedClientToAdd} onChange={(e) => setSelectedClientToAdd(e.target.value)}><option value="">Select a client...</option>{users.filter(u => u.role === 'client' && !selectedClass.attendees.includes(u.id)).map(u => (<option key={u.id} value={u.id}>{u.name}</option>))}</select><Button size="sm" className="bg-[#c5a880] text-black" disabled={!selectedClientToAdd} onClick={() => { onAdminAddClientToClass(selectedClass.id, selectedClientToAdd); setSelectedClass(prev => prev ? {...prev, attendees: [...prev.attendees, selectedClientToAdd]} : null); setSelectedClientToAdd(""); }}>Add</Button></div></div>
                        <div><div className="flex justify-between items-center mb-2"><h4 className="font-bold text-gray-300 text-sm uppercase tracking-wide">Attendees ({selectedClass.attendees.length}/{selectedClass.capacity})</h4></div><div className="space-y-2">{selectedClass.attendees.length === 0 && <p className="text-gray-500 text-sm italic">No attendees yet.</p>}{selectedClass.attendees.map(userId => { const user = users.find(u => u.id === userId); if (!user) return null; return (<div key={userId} className="flex justify-between items-center bg-[#222] p-2 rounded border border-[#333]"><div className="flex items-center gap-2"><img src={user.photoUrl} className="w-6 h-6 rounded-full object-cover" /><span className="text-sm text-gray-200">{user.name}</span></div><div className="flex gap-2"><button title="Reschedule" onClick={() => { setClientToReschedule(userId); setIsRescheduleModalOpen(true); }} className="p-1 text-blue-400 hover:bg-blue-900/30 rounded"><ArrowRight size={14} /></button><button title="Remove" onClick={() => { if(window.confirm(`Remove ${user.name}?`)) { onRemoveClientFromClass(selectedClass.id, userId); setSelectedClass(prev => prev ? {...prev, attendees: prev.attendees.filter(id => id !== userId)} : null); }}} className="p-1 text-red-400 hover:bg-red-900/30 rounded"><X size={14} /></button></div></div>); })}</div></div>
                    </div>
                </div>
            )}

            {/* Reschedule Modal (Restored) */}
            {isRescheduleModalOpen && selectedClass && (
                <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4 backdrop-blur-md" onClick={() => { setIsRescheduleModalOpen(false); setClientToReschedule(null); }}>
                    <div className="bg-[#1c1c1c] rounded-xl w-full max-w-md p-6 border border-[#c5a880] shadow-2xl" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-lg font-bold text-[#c5a880] mb-4">Reschedule Client</h3><p className="text-sm text-gray-400 mb-4">Select a new class for <b>{users.find(u => u.id === clientToReschedule)?.name}</b>:</p>
                        <div className="max-h-64 overflow-y-auto space-y-2 mb-4">{getFutureClasses().length === 0 && <p className="text-gray-500">No upcoming classes available.</p>}{getFutureClasses().map(cls => (<div key={cls.id} onClick={() => { if (clientToReschedule) { onAdminRescheduleClient(selectedClass.id, cls.id, clientToReschedule); setIsRescheduleModalOpen(false); setClientToReschedule(null); setSelectedClass(null); }}} className="p-3 bg-[#222] border border-[#333] rounded hover:border-[#c5a880] cursor-pointer"><div className="font-bold text-gray-200">{cls.name}</div><div className="text-xs text-gray-500">{new Date(cls.startTime).toLocaleDateString()} • {new Date(cls.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</div></div>))}</div>
                        <Button fullWidth variant="secondary" onClick={() => { setIsRescheduleModalOpen(false); setClientToReschedule(null); }}>Cancel</Button>
                    </div>
                </div>
            )}

            {/* Broadcast Modal (Restored) */}
            {showBroadcastModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setShowBroadcastModal(false)}>
                    <div className="bg-[#1c1c1c] rounded-xl p-6 w-full max-w-md border border-[#333]" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold text-[#c5a880] font-serif">{t('send_broadcast')}</h3><button onClick={() => setShowBroadcastModal(false)} className="text-gray-500 hover:text-white"><X size={20}/></button></div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm text-gray-500 block mb-1">{t('target_audience')}</label>
                                <select value={broadcastTarget} onChange={(e) => setBroadcastTarget(e.target.value)} className="w-full bg-[#111] border border-[#444] rounded p-2 text-white">
                                    <option value="ALL">All Users</option>
                                    {Array.from(new Set(users.flatMap(u => u.tags || []))).map(tag => (
                                        <option key={tag} value={tag}>{tag}</option>
                                    ))}
                                </select>
                            </div>
                            <input placeholder="Title" value={broadcastTitle} onChange={e => setBroadcastTitle(e.target.value)} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none" />
                            <textarea placeholder="Message..." value={broadcastMessage} onChange={e => setBroadcastMessage(e.target.value)} className="w-full p-2 border border-[#444] rounded-lg bg-[#111] text-white focus:border-[#c5a880] outline-none h-24" />
                            <div className="flex justify-end gap-2">
                                <Button variant="secondary" onClick={() => setShowBroadcastModal(false)}>{t('cancel')}</Button>
                                <Button onClick={() => { onBroadcast(broadcastTarget, broadcastTitle, broadcastMessage); setShowBroadcastModal(false); setBroadcastMessage(""); setBroadcastTitle(""); }} className="bg-[#c5a880] text-black">{t('send_broadcast')}</Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Date Selection Modal (Restored) */}
            {selectedDate && !selectedClass && (
                <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setSelectedDate(null)}>
                    <div className="bg-[#1c1c1c] rounded-xl w-full max-w-lg max-h-[80vh] flex flex-col border border-[#333]" onClick={e => e.stopPropagation()}>
                        <div className="p-4 border-b border-[#333] flex justify-between items-center"><h3 className="font-bold text-lg text-[#c5a880] font-serif">{selectedDate.toDateString()}</h3><button onClick={() => setSelectedDate(null)} className="text-gray-500 hover:text-white"><X size={20}/></button></div>
                        <div className="p-4 overflow-y-auto flex-1 space-y-3">
                            <div className="flex justify-end mb-4"><Button onClick={() => { setNewClassDate(selectedDate.toISOString().split('T')[0]); setClassModalOpen(true); }} className="flex gap-2 bg-[#c5a880] text-black"><Plus size={16}/> {t('add_class')}</Button></div>
                            {getClassesForDate(selectedDate).length === 0 && <p className="text-center text-gray-500">No classes scheduled.</p>}
                            {getClassesForDate(selectedDate).map(cls => (
                                <div key={cls.id} onClick={() => setSelectedClass(cls)} className="bg-[#111] rounded-lg p-3 border border-[#333] cursor-pointer hover:border-[#c5a880]">
                                    <div className="flex justify-between items-start">
                                            <div><div className="flex gap-2 items-center"><span className="font-bold text-gray-200">{cls.name}</span>{cls.isPaid && <span className="bg-[#c5a880]/20 text-[#c5a880] text-[10px] px-2 py-0.5 rounded-full">Paid</span>}</div><p className="text-xs text-gray-500">{new Date(cls.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})} • {cls.trainer}</p></div>
                                            <div className="flex items-center gap-2"><span className="text-xs font-bold bg-[#222] text-gray-300 px-2 py-1 rounded border border-[#333]">{cls.attendees.length}/{cls.capacity}</span><button onClick={(e) => { e.stopPropagation(); handleDeleteClassPrompt(cls); }} className="text-red-900 hover:text-red-500 p-1"><Trash2 size={16} /></button></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
            
        </div>
      </main>
    </div>
  );
};
