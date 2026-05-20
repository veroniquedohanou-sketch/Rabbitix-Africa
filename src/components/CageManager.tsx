import React, { useState } from 'react';
import { db } from '../db/db';
import { Cage, CageType } from '../types';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Box, 
  Plus, 
  Trash2, 
  Users, 
  Info,
  Maximize2,
  Edit2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export function CageManager() {
  const cages = useLiveQuery(() => db.cages.toArray()) || [];
  const rabbits = useLiveQuery(() => db.rabbits.toArray()) || [];
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCage, setEditingCage] = useState<Cage | null>(null);
  const [formData, setFormData] = useState<Partial<Cage>>({
    code: '',
    type: 'Engraissement',
    capacity: 1,
    notes: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCage?.id) {
      await db.cages.update(editingCage.id, formData);
    } else {
      await db.cages.add(formData as Cage);
    }
    setIsFormOpen(false);
    setEditingCage(null);
    setFormData({ code: '', type: 'Engraissement', capacity: 1, notes: '' });
  };

  const handleEdit = (cage: Cage) => {
    setEditingCage(cage);
    setFormData(cage);
    setIsFormOpen(true);
  };

  const getRabbitCount = (cageId: number) => {
    return rabbits.filter(r => r.cageId === cageId).length;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-8 rounded-[32px] shadow-sm border border-gray-100 gap-4">
        <div>
          <h3 className="font-extrabold text-2xl mb-1 text-text">Gestion des Cages</h3>
          <p className="text-gray-400 text-sm font-medium">Définissez l'espace de vie de vos lapins</p>
        </div>
        <button onClick={() => setIsFormOpen(true)} className="btn-primary">
          <Plus size={22} strokeWidth={3} />
          <span className="uppercase tracking-widest text-xs">Nouvelle Cage</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <AnimatePresence>
          {cages.map(cage => {
            const count = getRabbitCount(cage.id!);
            const isFull = count >= cage.capacity;
            
            return (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                key={cage.id}
                className="card border-none shadow-xl shadow-black/5 p-8"
              >
                <div className="flex justify-between items-start mb-6">
                  <div className={cn(
                    "p-4 rounded-2xl",
                    cage.type === 'Reproduction' ? "bg-secondary/10 text-secondary" :
                    cage.type === 'Sevrage' ? "bg-orange-100 text-orange-600" : "bg-primary/10 text-primary"
                  )}>
                    <Box size={24} />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(cage)} className="text-gray-300 hover:text-primary transition-colors">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => db.cages.delete(cage.id!)} className="text-gray-300 hover:text-red-500">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="mb-6">
                  <h4 className="font-black text-2xl text-text tracking-tight uppercase">{cage.code}</h4>
                  <span className={cn(
                    "status-badge mt-2",
                    cage.type === 'Reproduction' ? "status-badge-warm" : "status-badge-cool"
                  )}>
                    {cage.type}
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center bg-bg p-4 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <Users size={18} className="text-gray-400" />
                      <span className="text-sm font-bold text-gray-500">Occupation</span>
                    </div>
                    <span className={cn(
                      "font-black text-lg",
                      isFull ? "text-red-500" : "text-primary"
                    )}>
                      {count} / {cage.capacity}
                    </span>
                  </div>

                  <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full transition-all duration-500",
                        isFull ? "bg-red-500" : "bg-primary"
                      )}
                      style={{ width: `${Math.min(100, (count / cage.capacity) * 100)}%` }}
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden">
            <div className="p-10 bg-primary text-white flex items-center justify-between">
              <h3 className="text-2xl font-extrabold tracking-tight">Configuration Cage</h3>
              <button onClick={() => setIsFormOpen(false)}><Plus className="rotate-45" size={28} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-10 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Code Identifiant</label>
                <input 
                  type="text" 
                  className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" 
                  required 
                  placeholder="Ex: CAGE-A1"
                  value={formData.code}
                  onChange={e => setFormData({...formData, code: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Type d'usage</label>
                <select 
                  className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold"
                  value={formData.type}
                  onChange={e => setFormData({...formData, type: e.target.value as CageType})}
                >
                  <option value="Reproduction">Reproduction</option>
                  <option value="Sevrage">Sevrage</option>
                  <option value="Engraissement">Engraissement</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Capacité (Nb lapins)</label>
                <input 
                  type="number" 
                  className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" 
                  min="1"
                  value={formData.capacity}
                  onChange={e => setFormData({...formData, capacity: parseInt(e.target.value)})}
                />
              </div>
              <button type="submit" className="w-full btn-primary py-5 rounded-[20px] shadow-xl shadow-primary/20 text-xs uppercase tracking-[0.2em] mt-4">
                Enregistrer la Cage
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
