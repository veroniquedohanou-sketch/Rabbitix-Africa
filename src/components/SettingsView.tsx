import React, { useState } from 'react';
import { 
  User, 
  Store, 
  Smartphone, 
  Database, 
  Download, 
  Upload, 
  Languages, 
  Moon, 
  Sun,
  Shield,
  HelpCircle,
  FileJson,
  LogOut
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export default function SettingsView() {
  const profile = useLiveQuery(() => db.profile.toArray());
  const currentProfile = profile?.find(p => p.isLoggedIn);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [formData, setFormData] = useState({
    name: currentProfile?.name || '',
    farmName: currentProfile?.farmName || '',
    phone: currentProfile?.phone || ''
  });

  const handleSave = async () => {
    if (currentProfile?.id) {
       await db.profile.update(currentProfile.id, formData);
       alert('Profil mis à jour !');
    }
  };

  const handleLogout = async () => {
    // We already have a logout confirmation in App.tsx sidebar
    // But if they logout from here, we'll just do it directly or show a warning
    if (currentProfile?.id) {
      await db.profile.update(currentProfile.id, { isLoggedIn: false });
    }
  };

  const exportBackup = async () => {
    const rabbits = await db.rabbits.toArray();
    const matings = await db.matings.toArray();
    const sales = await db.sales.toArray();
    const expenses = await db.expenses.toArray();
    
    const backup = {
      rabbits,
      matings,
      sales,
      expenses,
      profile: currentProfile,
      version: 1,
      date: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rabbitix_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const sections = [
    { id: 'profile', label: 'Profil de la Ferme', icon: User },
    { id: 'appearance', label: 'Apparence', icon: Sun },
    { id: 'data', label: 'Données & Sauvegarde', icon: Database },
    { id: 'security', label: 'Sécurité', icon: Shield },
    { id: 'support', label: 'Assistance', icon: HelpCircle },
    { id: 'account', label: 'Compte', icon: LogOut },
  ];

  const [activeSection, setActiveSection] = useState('profile');

  return (
    <div className="flex flex-col lg:flex-row gap-8 pb-10">
      {/* Settings Navigation */}
      <div className="w-full lg:w-80 flex lg:flex-col gap-2 overflow-x-auto pb-4 lg:pb-0 scrollbar-hide">
         {sections.map(s => (
           <button
             key={s.id}
             onClick={() => setActiveSection(s.id)}
             className={cn(
               "whitespace-nowrap flex items-center gap-4 px-6 py-4 rounded-2xl transition-all font-extrabold text-xs uppercase tracking-widest min-w-max lg:min-w-0 border-2",
               activeSection === s.id ? "bg-white border-primary/10 shadow-xl shadow-black/5 text-primary" : "bg-white/50 border-transparent text-gray-400 hover:bg-white hover:text-primary"
             )}
           >
             <div className={cn(
               "p-2 rounded-xl",
               activeSection === s.id ? "bg-primary/10 text-primary" : "bg-bg text-gray-400"
             )}>
               <s.icon size={18} strokeWidth={3} />
             </div>
             {s.label}
           </button>
         ))}
      </div>

      {/* Settings Content */}
      <div className="flex-1">
         <motion.div 
            key={activeSection}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="card border-none shadow-2xl shadow-black/[0.03] p-10 min-h-[600px]"
         >
            {activeSection === 'profile' && (
              <div className="space-y-8 max-w-2xl">
                 <div>
                    <h3 className="text-2xl font-extrabold text-text tracking-tight mb-2">Informations de la Ferme</h3>
                    <p className="text-sm text-gray-400 font-medium italic">Ces informations apparaîtront sur vos rapports exports.</p>
                 </div>
                 
                 <div className="space-y-6">
                    <div className="space-y-3">
                       <label className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] px-2 italic">Responsable d'Exploitation</label>
                       <div className="relative group">
                          <User className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-primary transition-colors" size={20} />
                          <input 
                             type="text" 
                             className="w-full pl-14 pr-6 py-5 rounded-[20px] bg-bg border-2 border-transparent focus:border-primary/20 focus:bg-white outline-none transition-all font-bold text-text"
                             value={formData.name}
                             onChange={e => setFormData({...formData, name: e.target.value})}
                          />
                       </div>
                    </div>
                    
                    <div className="space-y-3">
                       <label className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] px-2 italic">Dénomination de la Ferme</label>
                       <div className="relative group">
                          <Store className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-primary transition-colors" size={20} />
                          <input 
                             type="text" 
                             className="w-full pl-14 pr-6 py-5 rounded-[20px] bg-bg border-2 border-transparent focus:border-primary/20 focus:bg-white outline-none transition-all font-bold text-text"
                             value={formData.farmName}
                             onChange={e => setFormData({...formData, farmName: e.target.value})}
                          />
                       </div>
                    </div>

                    <div className="space-y-3">
                       <label className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] px-2 italic">Contact Mobile (Bénin)</label>
                       <div className="relative group">
                          <Smartphone className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-primary transition-colors" size={20} />
                          <input 
                             type="tel" 
                             className="w-full pl-14 pr-6 py-5 rounded-[20px] bg-bg border-2 border-transparent focus:border-primary/20 focus:bg-white outline-none transition-all font-bold text-text"
                             value={formData.phone}
                             onChange={e => setFormData({...formData, phone: e.target.value})}
                          />
                       </div>
                    </div>
                 </div>

                 <button 
                  onClick={handleSave}
                  className="btn-primary w-full sm:w-auto px-10 h-16 shadow-xl shadow-primary/20 uppercase tracking-[0.2em] text-xs"
                 >
                   Enregistrer
                 </button>
              </div>
            )}

            {activeSection === 'appearance' && (
              <div className="space-y-10">
                 <div>
                    <h3 className="text-2xl font-extrabold text-text tracking-tight mb-2">Interface & Thème</h3>
                    <p className="text-sm text-gray-400 font-medium">Personnalisez votre expérience visuelle.</p>
                 </div>
                 
                 <div className="space-y-4">
                   <div className="flex items-center justify-between p-8 rounded-[32px] bg-bg border-2 border-transparent hover:border-primary/10 transition-all group">
                      <div className="flex items-center gap-6">
                         <div className="w-16 h-16 bg-white rounded-3xl shadow-md flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                            {isDarkMode ? <Moon size={24} strokeWidth={3} /> : <Sun size={24} strokeWidth={3} />}
                         </div>
                         <div>
                            <p className="font-extrabold text-lg text-text">Mode Sombre</p>
                            <p className="text-sm text-gray-400 font-bold uppercase tracking-widest text-[10px]">Protection oculaire</p>
                         </div>
                      </div>
                      <button 
                         onClick={() => setIsDarkMode(!isDarkMode)}
                         className={cn(
                            "w-16 h-9 rounded-full p-1 transition-all relative shadow-inner",
                            isDarkMode ? "bg-primary" : "bg-gray-200"
                         )}
                      >
                         <div className={cn(
                            "w-7 h-7 rounded-full bg-white shadow-md transition-all transform",
                            isDarkMode ? "translate-x-7" : "translate-x-0"
                         )} />
                      </button>
                   </div>

                   <div className="flex items-center justify-between p-8 rounded-[32px] bg-bg/50 border-2 border-transparent opacity-60">
                      <div className="flex items-center gap-6">
                         <div className="w-16 h-16 bg-white/50 rounded-3xl flex items-center justify-center text-gray-300">
                            <Languages size={24} strokeWidth={3} />
                         </div>
                         <div>
                            <p className="font-extra-bold text-lg text-gray-400">Langue du Système</p>
                            <p className="text-sm text-gray-400 font-bold uppercase tracking-widest text-[10px]">Français (Localisé Bénin)</p>
                         </div>
                      </div>
                      <span className="bg-gray-100 text-gray-400 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">Verrouillé</span>
                   </div>
                 </div>
              </div>
            )}

            {activeSection === 'data' && (
              <div className="space-y-10">
                 <div>
                    <h3 className="text-2xl font-extrabold text-text tracking-tight mb-2">Sécurité des Données</h3>
                    <p className="text-sm text-gray-400 font-medium">Gérez vos sauvegardes locales Rabbitix Africa.</p>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <button 
                       onClick={exportBackup}
                       className="p-10 rounded-[40px] border-4 border-dashed border-gray-50 flex flex-col items-center gap-6 hover:border-primary/20 hover:bg-primary/5 transition-all group"
                    >
                       <div className="w-20 h-20 rounded-[24px] bg-bg flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white group-hover:scale-110 group-hover:rotate-6 transition-all shadow-lg">
                          <Download size={32} strokeWidth={3} />
                       </div>
                       <div className="text-center">
                          <p className="font-black uppercase tracking-widest text-sm mb-1 text-text">Exporter</p>
                          <p className="text-xs text-gray-400 font-medium">Backup complet (.json)</p>
                       </div>
                    </button>
                    
                    <button className="p-10 rounded-[40px] border-4 border-dashed border-gray-50 flex flex-col items-center gap-6 opacity-40 cursor-not-allowed group">
                       <div className="w-20 h-20 rounded-[24px] bg-bg flex items-center justify-center text-gray-400 shadow-lg">
                          <Upload size={32} strokeWidth={3} />
                       </div>
                       <div className="text-center">
                          <p className="font-black uppercase tracking-widest text-sm mb-1 text-gray-400">Restaurer</p>
                          <p className="text-xs text-gray-400 font-medium italic">Bientôt disponible</p>
                       </div>
                    </button>
                 </div>
                 
                 <div className="p-8 rounded-[32px] bg-secondary/5 border-2 border-secondary/10 flex items-start gap-6">
                    <div className="p-4 rounded-2xl bg-secondary text-white shadow-lg">
                       <Shield size={24} />
                    </div>
                    <div>
                       <p className="text-lg font-extrabold text-secondary tracking-tight mb-1">Confidentialité Totale</p>
                       <p className="text-sm text-secondary/70 font-medium leading-relaxed">
                          Vos données ne quittent jamais votre appareil. L'exportation JSON est le seul moyen de transférer vos données vers un nouveau terminal ou un expert-comptable.
                       </p>
                    </div>
                 </div>
              </div>
            )}

            {activeSection === 'account' && (
              <div className="space-y-10">
                 <div>
                    <h3 className="text-2xl font-extrabold text-text tracking-tight mb-2">Gestion du Compte</h3>
                    <p className="text-sm text-gray-400 font-medium italic">Session actuelle et sécurité.</p>
                 </div>

                 <div className="p-10 rounded-[40px] bg-red-50 border-2 border-red-100 flex flex-col items-center gap-6 text-center">
                    <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center text-red-600 shadow-xl">
                       <LogOut size={32} strokeWidth={3} />
                    </div>
                    <div>
                       <p className="text-xl font-black text-red-900 mb-2">Se déconnecter</p>
                       <p className="text-sm text-red-600/70 font-bold max-w-xs mx-auto leading-relaxed">
                          Vous devrez entrer vos identifiants lors de votre prochaine visite. Vos données resteront sauvegardées sur cet appareil.
                       </p>
                    </div>
                    <button 
                       onClick={handleLogout}
                       className="mt-4 px-12 py-5 rounded-2xl bg-red-600 text-white font-black uppercase tracking-[0.2em] text-xs shadow-xl shadow-red-600/20 hover:scale-105 active:scale-95 transition-all"
                    >
                       Confirmer la Déconnexion
                    </button>
                 </div>
              </div>
            )}
         </motion.div>
      </div>

    </div>
  );
}
