import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Heart, 
  Plus, 
  Calendar, 
  Baby, 
  ClipboardList, 
  Info,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Box
} from 'lucide-react';
import { db } from '../db/db';
import type { Mating, Rabbit } from '../types';
import { cn, formatDate } from '../lib/utils';
import { format, addDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import { logger } from '../services/auditService';

interface ReproductionProps {
  initialAction?: 'open-form' | 'open-birth';
  initialMatingId?: number;
  onActionHandled?: () => void;
}

export default function Reproduction({ initialAction, initialMatingId, onActionHandled }: ReproductionProps) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isBirthModalOpen, setIsBirthModalOpen] = React.useState(false);
  const [selectedMatingForBirth, setSelectedMatingForBirth] = React.useState<Mating | null>(null);
  const [birthStats, setBirthStats] = React.useState({ kitsLive: 0, kitsDead: 0 });

  const [isWeaningModalOpen, setIsWeaningModalOpen] = React.useState(false);
  const [selectedMatingForWeaning, setSelectedMatingForWeaning] = React.useState<Mating | null>(null);
  const [weaningKits, setWeaningKits] = React.useState({ females: 0, males: 0, cageId: 0 });

  const [statusFilter, setStatusFilter] = useState<'All' | 'palpation' | 'nest' | 'birth' | 'weaning' | 'fattening'>('All');

  const matings = useLiveQuery(() => db.matings.reverse().toArray()) || [];
  const rabbits = useLiveQuery(() => db.rabbits.toArray()) || [];
  const cages = useLiveQuery(() => db.cages.toArray()) || [];

  const handleWeaningSubmit = async () => {
    if (!selectedMatingForWeaning) return;
    
    const female = rabbits.find(r => r.id === selectedMatingForWeaning.femaleId);
    const male = rabbits.find(r => r.id === selectedMatingForWeaning.maleId);
    
    const birthDate = selectedMatingForWeaning.actualBirthDate || new Date().toISOString().split('T')[0];
    
    const totalKits = weaningKits.females + weaningKits.males;
    
    for (let i = 0; i < weaningKits.females; i++) {
        await db.rabbits.add({
            name: `Lapine ${female?.name} x ${male?.name} (F${i+1})`,
            uniqueTag: `F-${selectedMatingForWeaning.id}-${Date.now()}-${i}`,
            sex: 'Female',
            breed: female?.breed || 'Inconnue',
            color: female?.color || 'Inconnue',
            birthDate,
            weight: 0.5,
            status: 'Fattening',
            healthStatus: 'Healthy',
            origin: 'Internal',
            cageId: weaningKits.cageId || Number(female?.cageId) || 0,
            cageNumber: '',
            motherId: selectedMatingForWeaning.femaleId,
            fatherId: selectedMatingForWeaning.maleId,
            notes: `Issu de la saillie #${selectedMatingForWeaning.id}`,
            createdAt: new Date().toISOString()
        });
    }

    for (let i = 0; i < weaningKits.males; i++) {
        await db.rabbits.add({
            name: `Lapin ${female?.name} x ${male?.name} (M${i+1})`,
            uniqueTag: `M-${selectedMatingForWeaning.id}-${Date.now()}-${i}`,
            sex: 'Male',
            breed: female?.breed || 'Inconnue',
            color: female?.color || 'Inconnue',
            birthDate,
            weight: 0.5,
            status: 'Fattening',
            healthStatus: 'Healthy',
            origin: 'Internal',
            cageId: weaningKits.cageId || Number(female?.cageId) || 0,
            cageNumber: '',
            motherId: selectedMatingForWeaning.femaleId,
            fatherId: selectedMatingForWeaning.maleId,
            notes: `Issu de la saillie #${selectedMatingForWeaning.id}`,
            createdAt: new Date().toISOString()
        });
    }

    await db.matings.update(selectedMatingForWeaning.id!, { weaned: true });
    await logger.log('UPDATE', 'Mating', `Sevrage confirmé : ${totalKits} lapereaux ajoutés au cheptel`, selectedMatingForWeaning.id);
    setIsWeaningModalOpen(false);
  };

  React.useEffect(() => {
    if (initialAction === 'open-form') {
      setIsFormOpen(true);
      onActionHandled?.();
    } else if (initialAction === 'open-birth' && initialMatingId) {
      const mating = matings.find(m => m.id === initialMatingId);
      if (mating) {
        setSelectedMatingForBirth(mating);
        setBirthStats({ kitsLive: 0, kitsDead: 0 });
        setIsBirthModalOpen(true);
      }
      onActionHandled?.();
    }
  }, [initialAction, initialMatingId, onActionHandled, matings]);

  const females = rabbits.filter(r => r.sex === 'Female' && r.status === 'Reproduction');
  const males = rabbits.filter(r => r.sex === 'Male' && r.status === 'Reproduction');

  const [formData, setFormData] = useState<Partial<Mating>>({
    femaleId: 0,
    maleId: 0,
    matingDate: new Date().toISOString().split('T')[0],
    result: 'Pending',
    notes: ''
  });

  const handleMatingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const matingDate = new Date(formData.matingDate!);
    const expectedPalpationDate = format(addDays(matingDate, 14), 'yyyy-MM-dd');
    const expectedBirthDate = format(addDays(matingDate, 31), 'yyyy-MM-dd');

    const female = rabbits.find(r => r.id === Number(formData.femaleId));
    const male = rabbits.find(r => r.id === Number(formData.maleId));

    const id = await db.matings.add({
      ...formData as Mating,
      expectedPalpationDate,
      expectedBirthDate,
      femaleId: Number(formData.femaleId),
      maleId: Number(formData.maleId),
      palpationDone: false,
      nestAdded: false,
      weaned: false,
      fatteningConfirmed: false
    });
    
    await logger.log('CREATE', 'Mating', `Nouvelle saillie: ${female?.name} x ${male?.name}`, id);
    setIsFormOpen(false);
  };

  const updatePalpation = async (id: number, success: boolean) => {
    const mating = matings.find(m => m.id === id);
    if (!mating) return;
    
    await db.matings.update(id, { 
      palpationDone: true,
      result: success ? 'Pending' : 'Failure'
    });
    
    await logger.log('UPDATE', 'Mating', `Palpation effectuée pour ${rabbits.find(r => r.id === mating.femaleId)?.name}: ${success ? 'Positive' : 'Négative'}`, id);
  };

  const updateNest = async (id: number) => {
    await db.matings.update(id, { nestAdded: true });
    await logger.log('UPDATE', 'Mating', "Boîte à nid installée", id);
  };

  const updateMatingResult = async (id: number, result: 'Success' | 'Failure', kitsLive?: number, kitsDead?: number) => {
    const mating = matings.find(m => m.id === id);
    const female = rabbits.find(r => r.id === mating?.femaleId);
    
    await db.matings.update(id, { 
      result, 
      kitsLive: kitsLive || 0,
      kitsDead: kitsDead || 0,
      actualBirthDate: result === 'Success' ? new Date().toISOString().split('T')[0] : undefined 
    });
    
    await logger.log('UPDATE', 'Mating', `Mise bas enregistrée pour ${female?.name}: ${result === 'Success' ? `${kitsLive} vivants, ${kitsDead} morts` : 'Échec'}`, id);
  };

  const confirmWeaning = async (id: number) => {
    const mating = matings.find(m => m.id === id);
    if (!mating) return;
    setSelectedMatingForWeaning(mating);
    setWeaningKits({ females: 0, males: 0, cageId: mating.cageId || 0 });
    setIsWeaningModalOpen(true);
  };

  const confirmFattening = async (id: number, type: 'Reproduction' | 'Fattening') => {
    const mating = matings.find(m => m.id === id);
    if (!mating) return;

    await db.matings.update(id, { fatteningConfirmed: true });
    
    if (type === 'Fattening') {
      const female = rabbits.find(r => r.id === mating.femaleId);
      if (female?.id) {
         await db.rabbits.update(female.id, { status: 'Fattening' });
         await logger.log('UPDATE', 'Rabbit', `${female.name} mise en engraissement pour vente (Réforme)`, female.id);
      }
      await logger.log('UPDATE', 'Mating', `Transition vers engraissement confirmée`, id);
    } else {
      await logger.log('UPDATE', 'Mating', `Transition vers future reproduction confirmée`, id);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-8 rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 gap-4">
        <div>
          <h3 className="font-extrabold text-2xl mb-1 text-text tracking-tight">Gestion de la Reproduction & Génétique</h3>
          <p className="text-gray-400 text-sm font-medium">Gérez les saillies et les naissances de votre élevage</p>
        </div>
        <button 
          onClick={() => setIsFormOpen(true)}
          className="btn-primary"
        >
          <Plus size={22} strokeWidth={3} />
          <span className="uppercase tracking-widest text-xs">Nouvelle Saillie</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Active Matings */}
        <div className="xl:col-span-2 space-y-8">
          <div className="flex flex-col gap-6">
            <h4 className="font-black text-primary/40 uppercase tracking-[0.2em] text-[10px] px-2 italic">Saillies en cours</h4>
            
            <div className="flex flex-wrap gap-2 px-2">
              {[
                { id: 'All', label: 'Toutes' },
                { id: 'palpation', label: 'Attente Palpation' },
                { id: 'nest', label: 'Attente Nid' },
                { id: 'birth', label: 'Mise bas à venir' },
                { id: 'weaning', label: 'Sevrage' },
                { id: 'fattening', label: "En cours d'engraissement" },
              ].map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setStatusFilter(filter.id as any)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    statusFilter === filter.id 
                      ? "bg-primary text-white shadow-lg shadow-primary/20" 
                      : "bg-white text-gray-400 hover:text-primary hover:bg-white border border-gray-100"
                  )}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            {matings
              .filter(m => !m.fatteningConfirmed && m.result !== 'Failure')
              .filter(mating => {
                if (statusFilter === 'All') return true;
                const step = !mating.palpationDone ? 'palpation' :
                             !mating.nestAdded ? 'nest' :
                             mating.result === 'Pending' ? 'birth' :
                             !mating.weaned ? 'weaning' : 'fattening';
                return step === statusFilter;
              })
              .map(mating => {
              const female = rabbits.find(r => r.id === mating.femaleId);
              const male = rabbits.find(r => r.id === mating.maleId);
              const daysLeft = Math.ceil((new Date(mating.expectedBirthDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              
              const step = !mating.palpationDone ? 'palpation' :
                           !mating.nestAdded ? 'nest' :
                           mating.result === 'Pending' ? 'birth' :
                           !mating.weaned ? 'weaning' : 'fattening';

              return (
                <div key={mating.id} className="card group border-none shadow-xl shadow-black/5 hover:shadow-2xl transition-all overflow-hidden p-8">
                  <div className="flex flex-col md:flex-row justify-between gap-8">
                    <div className="flex items-center gap-6">
                      <div className="flex -space-x-6">
                        <div className="w-16 h-16 rounded-[24px] border-4 border-white bg-pink-100 flex items-center justify-center text-pink-600 font-extrabold text-xl shadow-md">
                           {female?.name[0] || 'F'}
                        </div>
                        <div className="w-16 h-16 rounded-[24px] border-4 border-white bg-blue-100 flex items-center justify-center text-blue-600 font-extrabold text-xl shadow-md">
                           {male?.name[0] || 'M'}
                        </div>
                      </div>
                      <div>
                        <h5 className="font-extrabold text-xl text-text tracking-tight mb-1">{female?.name || 'Femelle'} x {male?.name || 'Mâle'}</h5>
                        <div className="flex items-center gap-2">
                           <span className={cn(
                             "text-[10px] font-black px-2 py-1 rounded-md uppercase tracking-widest",
                             step === 'palpation' ? "bg-orange-100 text-orange-600" :
                             step === 'nest' ? "bg-orange-50 text-orange-600" :
                             step === 'birth' ? "bg-primary text-white" : "bg-purple-100 text-purple-600"
                           )}>
                             Étape: {
                               step === 'palpation' ? 'Palpation' : 
                               step === 'nest' ? 'Nid' : 
                               step === 'birth' ? 'Mise bas' : 
                               step === 'weaning' ? 'Sevrage' : 'Sortie'
                             }
                           </span>
                           <p className="text-sm text-gray-400 font-bold uppercase tracking-widest">Saillie: {formatDate(mating.matingDate)}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 items-center">
                      {step === 'palpation' && (
                        <div className="flex items-center gap-3 bg-orange-50 p-4 rounded-2xl border border-orange-100">
                          <span className="text-xs font-black text-orange-600 uppercase tracking-widest">Palpation OK ?</span>
                          <button onClick={() => updatePalpation(mating.id!, false)} className="p-2 text-red-500 hover:bg-white rounded-xl transition-all"><XCircle size={20} /></button>
                          <button onClick={() => updatePalpation(mating.id!, true)} className="p-2 text-green-500 hover:bg-white rounded-xl transition-all"><CheckCircle2 size={20} /></button>
                        </div>
                      )}

                      {step === 'nest' && (
                        <button 
                          onClick={() => updateNest(mating.id!)}
                          className="bg-orange-600 text-white px-6 py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-2 shadow-lg shadow-orange-600/20"
                        >
                          <Box size={18} />
                          Ajouter Nestoir
                        </button>
                      )}

                      {step === 'birth' && (
                        <div className="flex items-center gap-3">
                          <button 
                            onClick={() => {
                                setSelectedMatingForBirth(mating);
                                setBirthStats({ kitsLive: 0, kitsDead: 0 });
                                setIsBirthModalOpen(true);
                            }}
                            className="bg-primary text-white px-6 py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-2 shadow-lg shadow-primary/20"
                          >
                            <Baby size={18} />
                            Enregistrer Mise-bas
                          </button>
                          <button onClick={() => updateMatingResult(mating.id!, 'Failure')} className="bg-red-50 text-red-500 p-4 rounded-2xl hover:bg-red-100"><XCircle size={18} /></button>
                        </div>
                      )}

                      {step === 'weaning' && (
                        <div className="flex flex-col gap-2">
                           <button 
                             onClick={() => confirmWeaning(mating.id!)}
                             className="bg-purple-600 text-white px-6 py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-2 shadow-lg shadow-purple-600/20"
                           >
                             <CheckCircle2 size={18} />
                             Confirmer Sevrage
                           </button>
                           {mating.actualBirthDate && (
                             <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-purple-400 bg-purple-50 px-3 py-1.5 rounded-lg border border-purple-100">
                                <Clock size={10} />
                                Sevrage conseillé: {formatDate(format(addDays(new Date(mating.actualBirthDate), 30), 'yyyy-MM-dd'))}
                             </div>
                           )}
                        </div>
                      )}

                      {step === 'fattening' && (
                        <div className="flex flex-col gap-2">
                            <div className="flex gap-2">
                               <button onClick={() => confirmFattening(mating.id!, 'Reproduction')} className="btn-secondary text-[10px]">Reproduction</button>
                               <button onClick={() => confirmFattening(mating.id!, 'Fattening')} className="btn-primary text-[10px]">Engraissement (Vente)</button>
                            </div>
                            {mating.actualBirthDate && (
                               <div className="text-[9px] font-black uppercase tracking-widest text-blue-500 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100 text-center">
                                  Début engraissement: {formatDate(format(addDays(new Date(mating.actualBirthDate), 30), 'yyyy-MM-dd'))}
                               </div>
                            )}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Info based on step */}
                  <div className="mt-8 flex flex-col md:flex-row justify-between items-start md:items-end border-t border-gray-100 pt-6 gap-6">
                    <div className="space-y-4">
                       <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em] mb-2">Échéancier</p>
                       <div className="flex flex-wrap gap-4">
                          <div className="text-xs font-bold text-gray-500 flex items-center gap-2">
                             <Calendar size={14} className={mating.palpationDone ? "text-green-500" : "text-gray-300"} />
                             Palp: {formatDate(mating.expectedPalpationDate)}
                          </div>
                          <div className="text-xs font-bold text-gray-500 flex items-center gap-2">
                             <Calendar size={14} className={mating.nestAdded ? "text-green-500" : "text-gray-300"} />
                             Nid: {format(addDays(new Date(mating.expectedBirthDate), -3), 'dd/MM/yy')}
                          </div>
                          <div className="text-xs font-bold text-gray-700 flex items-center gap-2">
                             <Calendar size={14} />
                             Terme: {formatDate(mating.expectedBirthDate)}
                          </div>
                          {mating.actualBirthDate && (
                            <div className={cn(
                              "text-xs font-bold flex items-center gap-2",
                              step === 'weaning' ? "text-purple-600" : "text-gray-400"
                            )}>
                               <Calendar size={14} />
                               Sevrage: {formatDate(format(addDays(new Date(mating.actualBirthDate), 30), 'yyyy-MM-dd'))}
                            </div>
                          )}
                       </div>

                       {/* Recommended Next Mating Alert */}
                       {mating.actualBirthDate && !mating.fatteningConfirmed && (
                         <div className={cn(
                           "flex items-center gap-3 p-4 rounded-2xl border transition-all",
                           new Date() >= addDays(new Date(mating.actualBirthDate), 7)
                             ? "bg-emerald-50 border-emerald-100 text-emerald-700 shadow-sm"
                             : "bg-gray-50 border-gray-100 text-gray-500"
                         )}>
                            <Clock size={16} className={new Date() >= addDays(new Date(mating.actualBirthDate), 7) ? "animate-pulse" : ""} />
                            <div className="flex flex-col">
                               <span className="text-[10px] font-black uppercase tracking-widest leading-none">Prochaine saillie suggérée</span>
                               <span className="text-xs font-bold">
                                  {new Date() >= addDays(new Date(mating.actualBirthDate), 7) 
                                    ? "Femelle prête pour saillie (7j+ après mise-bas)" 
                                    : `Disponible le ${formatDate(format(addDays(new Date(mating.actualBirthDate), 7), 'yyyy-MM-dd'))}`}
                               </span>
                            </div>
                         </div>
                       )}
                    </div>
                    
                    <div className="text-right flex flex-col items-end gap-2">
                       <span className={cn(
                         "text-[10px] font-black px-4 py-2 rounded-xl block w-fit",
                         step === 'weaning' ? "bg-purple-50 text-purple-600" : "bg-primary/5 text-primary"
                       )}>
                          {step === 'palpation' ? 'Attente Palpation' : 
                           step === 'nest' ? 'Attente Mise-bas' : 
                           step === 'birth' ? 'Terme Atteint' :
                           step === 'weaning' ? 'Croissance sous mère' : 'En attente destination'}
                       </span>
                       {mating.actualBirthDate && step === 'weaning' && new Date() >= addDays(new Date(mating.actualBirthDate), 30) && (
                          <span className="text-[10px] font-black bg-red-50 text-red-500 px-3 py-1 rounded-lg animate-bounce">
                             ALERTE : SEVRAGE À FAIRE
                          </span>
                       )}
                    </div>
                  </div>
                </div>
              )

            })}
            {matings.filter(m => !m.fatteningConfirmed && m.result !== 'Failure').length === 0 && (
              <div className="card text-center py-20 text-gray-400 bg-white/50 border-dashed border-2 flex flex-col items-center gap-4">
                <Heart size={64} className="opacity-10" />
                <p className="font-black uppercase tracking-widest text-sm">Aucune saillie active</p>
              </div>
            )}
          </div>
        </div>

        {/* History / Tips */}
        <div className="space-y-6">
           <div className="card bg-primary text-white">
              <h4 className="font-bold text-xl mb-4">Mémento Reproduction</h4>
              <ul className="space-y-3 text-sm opacity-90">
                <li className="flex gap-2">
                  <div className="mt-1"><Info size={14} /></div>
                  Palpation recommandée à 14 jours.
                </li>
                <li className="flex gap-2">
                  <div className="mt-1"><Info size={14} /></div>
                  Préparez la boîte à nid à 28 jours.
                </li>
                <li className="flex gap-2">
                  <div className="mt-1"><Info size={14} /></div>
                  Durée moyenne : 30-31 jours.
                </li>
              </ul>
           </div>

           <div className="card">
              <h4 className="font-bold text-lg mb-4">Historique Récent</h4>
              <div className="space-y-4">
                 {matings.filter(m => m.result !== 'Pending').slice(0, 5).map(mating => (
                    <div key={mating.id} className="flex items-center justify-between p-3 rounded-2xl bg-bg">
                       <div className="flex items-center gap-3">
                          <div className={cn(
                            "p-2 rounded-xl",
                            mating.result === 'Success' ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                          )}>
                            {mating.result === 'Success' ? <Baby size={16} /> : <XCircle size={16} />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-gray-900">
                               {rabbits.find(r => r.id === mating.femaleId)?.name || 'Lapine'}
                            </p>
                            <p className="text-[10px] text-gray-400">{formatDate(mating.matingDate)}</p>
                          </div>
                       </div>
                       {mating.result === 'Success' && (
                          <div className="text-xs font-bold text-primary">+{mating.kitsLive} kits</div>
                       )}
                    </div>
                 ))}
              </div>
           </div>
        </div>
      </div>

      {/* Mating Form Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden border border-white/20"
            >
               <div className="p-10 border-b border-gray-50 flex items-center justify-between bg-primary text-white">
                  <div>
                    <h3 className="text-2xl font-extrabold tracking-tight">Nouvelle Saillie</h3>
                    <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">Enregistrement périodique</p>
                  </div>
                  <button onClick={() => setIsFormOpen(false)} className="p-3 hover:bg-white/10 rounded-2xl transition-colors">
                    <Plus className="rotate-45" size={28} />
                  </button>
                </div>
                <form onSubmit={handleMatingSubmit} className="p-10 space-y-8">
                   <div className="space-y-3">
                      <label className="text-xs font-black text-primary/40 uppercase tracking-[0.2em] px-2 italic">Femelle (Lapine)</label>
                      <select 
                         className="w-full px-6 py-4 rounded-2xl bg-bg border-2 border-transparent focus:border-primary/20 focus:bg-white outline-none transition-all font-bold text-text appearance-none"
                         value={formData.femaleId}
                         onChange={e => setFormData({...formData, femaleId: e.target.value as any})}
                         required
                      >
                         <option value="">Sélectionner une femelle</option>
                         {females.map(f => <option key={f.id} value={f.id}>{f.name} (#{f.uniqueTag})</option>)}
                      </select>
                   </div>
                   <div className="space-y-3">
                      <label className="text-xs font-black text-primary/40 uppercase tracking-[0.2em] px-2 italic">Mâle (Lapin)</label>
                      <select 
                         className="w-full px-6 py-4 rounded-2xl bg-bg border-2 border-transparent focus:border-primary/20 focus:bg-white outline-none transition-all font-bold text-text appearance-none"
                         value={formData.maleId}
                         onChange={e => setFormData({...formData, maleId: e.target.value as any})}
                         required
                      >
                         <option value="">Sélectionner un mâle</option>
                         {males.map(m => <option key={m.id} value={m.id}>{m.name} (#{m.uniqueTag})</option>)}
                      </select>
                   </div>
                   <div className="space-y-3">
                      <label className="text-xs font-black text-primary/40 uppercase tracking-[0.2em] px-2 italic">Date de Saillie</label>
                      <input 
                         type="date"
                         className="w-full px-6 py-4 rounded-2xl bg-bg border-2 border-transparent focus:border-primary/20 focus:bg-white outline-none transition-all font-bold text-text uppercase tracking-widest"
                         value={formData.matingDate}
                         onChange={e => setFormData({...formData, matingDate: e.target.value})}
                         required
                      />
                   </div>
                   
                   <div className="flex gap-4 pt-4">
                      <button 
                        type="button" 
                        onClick={() => setIsFormOpen(false)}
                        className="flex-1 py-5 rounded-[20px] font-black uppercase tracking-widest text-xs bg-gray-50 text-gray-400 hover:bg-gray-100 transition-colors"
                      >
                        Annuler
                      </button>
                      <button 
                        type="submit"
                        className="flex-2 btn-primary py-5 rounded-[20px] shadow-xl shadow-primary/20 text-xs uppercase tracking-[0.2em]"
                      >
                        Enregistrer
                      </button>
                   </div>
                </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Birth Registration Modal */}
      <AnimatePresence>
        {isBirthModalOpen && selectedMatingForBirth && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden border border-white/20"
            >
                <div className="p-10 border-b border-gray-50 flex items-center justify-between bg-green-600 text-white">
                  <div>
                    <h3 className="text-2xl font-extrabold tracking-tight">Enregistrement Mise-bas</h3>
                    <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">
                      Mère: {rabbits.find(r => r.id === selectedMatingForBirth.femaleId)?.name}
                    </p>
                  </div>
                  <button onClick={() => setIsBirthModalOpen(false)} className="p-3 hover:bg-white/10 rounded-2xl transition-colors">
                    <Plus className="rotate-45" size={28} />
                  </button>
                </div>

                <div className="p-10 space-y-10">
                   <div className="grid grid-cols-2 gap-8">
                     <div className="space-y-4">
                        <label className="text-xs font-black text-primary/40 uppercase tracking-[0.2em] px-2 italic">Levrauts Vivants</label>
                        <div className="flex items-center gap-4 bg-green-50 p-6 rounded-3xl border-2 border-green-100">
                           <button 
                             onClick={() => setBirthStats(s => ({...s, kitsLive: Math.max(0, s.kitsLive - 1)}))}
                             className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-green-600 font-black shadow-sm"
                           >-</button>
                           <span className="text-3xl font-black text-green-600 flex-1 text-center">{birthStats.kitsLive}</span>
                           <button 
                             onClick={() => setBirthStats(s => ({...s, kitsLive: s.kitsLive + 1}))}
                             className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-green-600 font-black shadow-sm"
                           >+</button>
                        </div>
                     </div>

                     <div className="space-y-4">
                        <label className="text-xs font-black text-primary/40 uppercase tracking-[0.2em] px-2 italic">Levrauts Morts</label>
                        <div className="flex items-center gap-4 bg-red-50 p-6 rounded-3xl border-2 border-red-100">
                           <button 
                             onClick={() => setBirthStats(s => ({...s, kitsDead: Math.max(0, s.kitsDead - 1)}))}
                             className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-red-600 font-black shadow-sm"
                           >-</button>
                           <span className="text-3xl font-black text-red-600 flex-1 text-center">{birthStats.kitsDead}</span>
                           <button 
                             onClick={() => setBirthStats(s => ({...s, kitsDead: s.kitsDead + 1}))}
                             className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-red-600 font-black shadow-sm"
                           >+</button>
                        </div>
                     </div>
                   </div>

                   <div className="bg-bg p-6 rounded-3xl border border-gray-100 flex items-center gap-4">
                      <div className="p-3 bg-white rounded-2xl text-primary shadow-sm">
                        <ClipboardList size={24} />
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Total Portée</p>
                        <p className="text-xl font-black text-gray-900">{birthStats.kitsLive + birthStats.kitsDead} levrauts</p>
                      </div>
                   </div>
                   
                   <div className="flex gap-4 pt-4">
                      <button 
                        type="button" 
                        onClick={() => setIsBirthModalOpen(false)}
                        className="flex-1 py-5 rounded-[24px] font-black uppercase tracking-widest text-[10px] bg-gray-50 text-gray-400 hover:bg-gray-100 transition-colors"
                      >
                        Annuler
                      </button>
                      <button 
                        onClick={async () => {
                           await updateMatingResult(selectedMatingForBirth.id!, 'Success', birthStats.kitsLive, birthStats.kitsDead);
                           setIsBirthModalOpen(false);
                        }}
                        className="flex-2 py-5 rounded-[24px] bg-emerald-500 text-white font-black uppercase tracking-[0.2em] text-[10px] shadow-xl shadow-emerald-500/20"
                      >
                        Confirmer Mise-bas
                      </button>
                   </div>
                </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Weaning Registration Modal */}
      <AnimatePresence>
        {isWeaningModalOpen && selectedMatingForWeaning && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden border border-white/20"
            >
               <div className="p-10 border-b border-gray-50 flex items-center justify-between bg-purple-600 text-white">
                  <div>
                    <h3 className="text-2xl font-extrabold tracking-tight">Confirmation de Sevrage</h3>
                    <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">
                      Portée de: {rabbits.find(r => r.id === selectedMatingForWeaning.femaleId)?.name} ({selectedMatingForWeaning.kitsLive} vivants)
                    </p>
                  </div>
                  <button onClick={() => setIsWeaningModalOpen(false)} className="p-3 hover:bg-white/10 rounded-2xl transition-colors">
                    <Plus className="rotate-45" size={28} />
                  </button>
                </div>

                <div className="p-10 space-y-8">
                   <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-3">
                         <label className="text-xs font-black text-pink-500 uppercase tracking-widest px-1">Femelles</label>
                         <input 
                           type="number"
                           className="w-full px-6 py-4 rounded-2xl bg-pink-50 text-pink-900 font-extrabold border-2 border-transparent focus:border-pink-200 outline-none"
                           value={weaningKits.females}
                           onChange={e => setWeaningKits({...weaningKits, females: Number(e.target.value)})}
                         />
                      </div>
                      <div className="space-y-3">
                         <label className="text-xs font-black text-blue-500 uppercase tracking-widest px-1">Mâles</label>
                         <input 
                           type="number"
                           className="w-full px-6 py-4 rounded-2xl bg-blue-50 text-blue-900 font-extrabold border-2 border-transparent focus:border-blue-200 outline-none"
                           value={weaningKits.males}
                           onChange={e => setWeaningKits({...weaningKits, males: Number(e.target.value)})}
                         />
                      </div>
                   </div>

                   <div className="space-y-3">
                      <label className="text-xs font-black text-primary/40 uppercase tracking-widest px-1">Cage de destination</label>
                      <select 
                         className="w-full px-6 py-4 rounded-2xl bg-bg border-2 border-transparent focus:border-primary/20 outline-none font-bold appearance-none"
                         value={weaningKits.cageId}
                         onChange={e => setWeaningKits({...weaningKits, cageId: Number(e.target.value)})}
                      >
                         <option value="0">Sélectionner une cage</option>
                         {cages.map(c => (
                            <option key={c.id} value={c.id}>{c.code} ({c.type})</option>
                         ))}
                      </select>
                   </div>

                   <div className="bg-bg p-6 rounded-3xl border border-gray-100">
                      <div className="flex justify-between items-center">
                         <p className="text-xs font-bold text-gray-500">Total à ajouter</p>
                         <p className="text-lg font-black text-purple-600">{weaningKits.females + weaningKits.males} lapereaux</p>
                      </div>
                      {weaningKits.females + weaningKits.males > (selectedMatingForWeaning.kitsLive || 0) && (
                         <p className="text-[10px] text-red-500 font-bold mt-2 italic">* Supérieur au nombre déclaré à la naissance ({selectedMatingForWeaning.kitsLive})</p>
                      )}
                   </div>
                   
                   <div className="flex gap-4 pt-4">
                      <button 
                        type="button" 
                        onClick={() => setIsWeaningModalOpen(false)}
                        className="flex-1 py-5 rounded-[24px] font-black uppercase tracking-widest text-[10px] bg-gray-50 text-gray-400"
                      >
                        Annuler
                      </button>
                      <button 
                        onClick={handleWeaningSubmit}
                        disabled={weaningKits.females + weaningKits.males === 0}
                        className="flex-2 py-5 rounded-[24px] bg-purple-600 text-white font-black uppercase tracking-widest text-[10px] shadow-xl shadow-purple-600/20 disabled:opacity-50"
                      >
                        Confirmer Sevrage & Ajouter
                      </button>
                   </div>
                </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
