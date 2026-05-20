import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  LayoutDashboard, 
  Rabbit as RabbitIcon, 
  Heart, 
  Wallet, 
  Settings, 
  Plus, 
  Menu, 
  X,
  TrendingDown,
  TrendingUp,
  AlertCircle,
  LogOut,
  User,
  Users as EmployeesIcon,
  Package,
  Layers,
  Box,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from './db/db';
import type { UserProfile, Employee } from './types';
import { cn } from './lib/utils';

// Pages
import Dashboard from './components/Dashboard';
import RabbitList from './components/RabbitList';
import Reproduction from './components/Reproduction';
import Finance from './components/Finance';
import SettingsView from './components/SettingsView';
import Auth from './components/Auth';
import { Employees } from './components/Employees';
import { Inventory } from './components/Inventory';
import { CageManager } from './components/CageManager';
import { EquipmentManager } from './components/EquipmentManager';
import AuditSystem from './components/AuditSystem';

export default function App() {
  const profile = useLiveQuery(() => db.profile.toArray());
  const employees = useLiveQuery(() => db.employees.toArray());
  
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [pendingFilter, setPendingFilter] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);

  useEffect(() => {
    if (profile !== undefined && employees !== undefined) {
      setIsInitialized(true);
    }
  }, [profile, employees]);

  if (!isInitialized) return <div className="h-screen w-screen flex items-center justify-center bg-bg font-bold text-primary">Rabbitix Africa...</div>;

  const currentProfile = profile?.find(p => p.isLoggedIn);
  
  if (!currentProfile) {
    return <Auth onLogin={() => setActiveTab('dashboard')} />;
  }

  const navItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'rabbits', label: 'Cheptel', icon: RabbitIcon },
    { id: 'cages', label: 'Cage et loge', icon: Box },
    { id: 'reproduction', label: 'Génétique', icon: Heart },
    { id: 'inventory', label: 'Stocks', icon: Package },
    { id: 'equipment', label: 'Matériel', icon: Layers },
    { id: 'finance', label: 'Comptabilité', icon: Wallet },
    { id: 'employees', label: 'Gestions employés', icon: EmployeesIcon },
    { id: 'audit', label: 'Journal & audit', icon: ShieldCheck },
    { id: 'settings', label: 'Préférences', icon: Settings },
  ];

  const handleLogout = async () => {
    if (currentProfile.id) {
      await db.profile.update(currentProfile.id, { isLoggedIn: false });
      setIsLogoutModalOpen(false);
    }
  };

  return (
    <div className="flex h-screen bg-bg overflow-hidden relative">
      <AnimatePresence>
        {isLogoutModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsLogoutModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white p-10 rounded-[40px] shadow-2xl relative z-10 max-w-sm w-full text-center"
            >
              <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
                <LogOut size={32} strokeWidth={3} />
              </div>
              <h3 className="text-2xl font-black tracking-tight mb-4 text-gray-900">Se déconnecter ?</h3>
              <p className="text-sm text-gray-500 font-medium leading-relaxed mb-10">
                Vous devrez vous reconnecter pour accéder à votre ferme <span className="text-gray-900 font-bold">{currentProfile.farmName}</span>.
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={handleLogout}
                  className="w-full py-5 rounded-2xl bg-red-600 text-white font-black uppercase tracking-widest text-xs shadow-xl shadow-red-600/20 hover:bg-red-700 transition-all"
                >
                  Confirmer la déconnexion
                </button>
                <button 
                  onClick={() => setIsLogoutModalOpen(false)}
                  className="w-full py-5 rounded-2xl bg-gray-50 text-gray-400 font-black uppercase tracking-widest text-xs hover:bg-gray-100 transition-all"
                >
                  Annuler
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-80 bg-primary-dark transition-transform duration-300 lg:relative lg:translate-x-0 overflow-hidden",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full text-white">
          <div className="p-10 flex flex-col h-full">
            <div className="flex items-center gap-4 mb-20 group cursor-default">
              <div className="w-14 h-14 bg-accent rounded-2xl flex items-center justify-center shadow-lg shadow-accent/20 group-hover:rotate-12 transition-transform">
                <RabbitIcon className="text-primary-dark" size={32} strokeWidth={2.5} />
              </div>
              <div>
                <h1 className="font-display text-2xl font-black tracking-tighter text-white leading-tight">Rabbitix</h1>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-accent opacity-80">Africa Edition</p>
              </div>
            </div>
            
            <div className="flex flex-col overflow-y-auto pr-2 custom-scrollbar">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsSidebarOpen(false);
                    }}
                    className={cn(
                      "sidebar-item",
                      isActive && "sidebar-item-active"
                    )}
                  >
                    <item.icon size={18} strokeWidth={isActive ? 3 : 2} className={cn(isActive ? "text-primary" : "opacity-40")} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-auto pt-10">
              <div className="p-6 rounded-[24px] bg-white/5 border border-white/10 flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-accent/20 text-accent flex items-center justify-center shadow-inner">
                  <User size={24} strokeWidth={2.5} />
                </div>
                <div className="overflow-hidden">
                  <p className="text-sm font-black text-white truncate">{currentProfile.farmName}</p>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-black truncate">{currentProfile.name}</p>
                </div>
              </div>
              <button 
                onClick={() => setIsLogoutModalOpen(true)}
                className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl text-orange-400 hover:bg-orange-500/10 transition-all text-[10px] font-black uppercase tracking-widest"
              >
                <LogOut size={16} strokeWidth={3} />
                Quitter la session
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full relative overflow-y-auto bg-bg">
        {/* Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between px-8 lg:px-16 py-12 bg-bg/80 backdrop-blur-2xl">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-4 rounded-2xl bg-white shadow-xl text-primary"
            >
              <Menu size={24} strokeWidth={3} />
            </button>
            <div>
              <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.3em] mb-1">Bienvenue sur votre ferme</p>
              <h2 className="font-display text-4xl font-black text-text tracking-tighter leading-tight italic">
                Bonjour, {currentProfile.name.split(' ')[0]} 👋
              </h2>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
             <div className="hidden sm:flex items-center gap-3 bg-white px-6 py-3 rounded-2xl border border-gray-100 shadow-sm text-[10px] font-black uppercase tracking-widest text-primary">
                <span className="w-2.5 h-2.5 bg-green-600 rounded-full animate-pulse shadow-lg shadow-green-600/30"></span>
                Système Connecté
             </div>
             <button 
               onClick={() => {
                 setPendingAction('new-rabbit');
                 setActiveTab('rabbits');
               }}
               className="btn-primary !py-3 !px-6 !rounded-2xl shadow-xl shadow-primary/20"
             >
                <Plus size={20} strokeWidth={3} />
                <span className="text-xs uppercase tracking-widest font-black">Ajouter</span>
             </button>
          </div>
        </header>

        {/* Content View */}
        <div className="flex-1 px-6 lg:px-10 pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {activeTab === 'dashboard' && (
                <Dashboard 
                  onNavigate={(tab, action, filter, id) => {
                    setActiveTab(tab);
                    if (action) setPendingAction(action);
                    if (filter) setPendingFilter(filter);
                    if (id) setPendingId(id);
                  }} 
                />
              )}
              {activeTab === 'rabbits' && (
                <RabbitList 
                  initialAction={pendingAction === 'new-rabbit' ? 'open-form' : undefined} 
                  initialFilter={pendingFilter}
                  onActionHandled={() => {
                    setPendingAction(null);
                    setPendingFilter(null);
                  }}
                />
              )}
              {activeTab === 'cages' && <CageManager />}
              {activeTab === 'reproduction' && (
                <Reproduction 
                  initialAction={pendingAction === 'new-mating' ? 'open-form' : pendingAction === 'open-birth' ? 'open-birth' : undefined}
                  initialMatingId={pendingId || undefined}
                  onActionHandled={() => {
                    setPendingAction(null);
                    setPendingId(null);
                  }}
                />
              )}
              {activeTab === 'inventory' && <Inventory />}
              {activeTab === 'equipment' && <EquipmentManager />}
              {activeTab === 'finance' && (
                <Finance 
                  initialAction={pendingAction === 'new-sale' ? 'open-sale' : pendingAction === 'new-expense' ? 'open-expense' : undefined}
                  onActionHandled={() => setPendingAction(null)}
                />
              )}
              {activeTab === 'employees' && <Employees />}
              {activeTab === 'audit' && <AuditSystem />}
              {activeTab === 'settings' && <SettingsView />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {isLogoutModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
            <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="bg-white w-full max-w-sm rounded-[40px] shadow-2xl p-10 text-center"
            >
               <div className="w-20 h-20 bg-orange-50 text-orange-600 rounded-[30px] flex items-center justify-center mx-auto mb-8 shadow-inner">
                  <LogOut size={32} strokeWidth={2.5} />
               </div>
               <h3 className="font-display text-2xl font-black text-text mb-2 italic">Déconnexion</h3>
               <p className="text-gray-400 font-medium mb-10">Êtes-vous sûr de vouloir quitter la session ?</p>
               
               <div className="flex gap-4">
                  <button 
                    onClick={() => setIsLogoutModalOpen(false)}
                    className="flex-1 py-4 font-black uppercase tracking-widest text-[10px] text-gray-400 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-all"
                  >
                    Annuler
                  </button>
                  <button 
                    onClick={() => {
                        setIsLogoutModalOpen(false);
                        db.profile.clear();
                        window.location.reload();
                    }}
                    className="flex-1 py-4 font-black uppercase tracking-widest text-[10px] text-white bg-orange-600 rounded-2xl shadow-xl shadow-orange-600/20 hover:bg-orange-700 transition-all"
                  >
                    Confirmer
                  </button>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
