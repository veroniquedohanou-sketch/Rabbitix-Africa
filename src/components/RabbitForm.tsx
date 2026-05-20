import React, { useState } from 'react';
import { X, Save, Tag, User, Calendar, Weight, Box, AlertCircle } from 'lucide-react';
import { db } from '../db/db';
import type { Rabbit, RabbitStatus, Sex } from '../types';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { logger } from '../services/auditService';

interface RabbitFormProps {
  onClose: () => void;
  editingRabbit?: Rabbit | null;
}

const BREEDS = [
  'California',
  'New Zealand White',
  'Chinchilla',
  'Géant des Flandres',
  'Hyla',
  'Panon',
  'Papillon',
  'Local',
  'Autre'
];

export default function RabbitForm({ onClose, editingRabbit }: RabbitFormProps) {
  const cages = useLiveQuery(() => db.cages.toArray()) || [];
  
  const [formData, setFormData] = useState<Partial<Rabbit>>(editingRabbit || {
    uniqueTag: '',
    name: '',
    sex: 'Female',
    breed: 'Local',
    color: '',
    birthDate: new Date().toISOString().split('T')[0],
    weight: 0,
    status: 'Growth',
    healthStatus: 'Healthy',
    cageId: undefined,
    cageNumber: '',
    notes: '',
    createdAt: new Date().toISOString()
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.cageId && cages.length > 0) {
      alert("Veuillez sélectionner une cage pour ce lapin.");
      return;
    }

    if (editingRabbit?.id) {
      await db.rabbits.update(editingRabbit.id, formData);
      await logger.log('UPDATE', 'Rabbit', `Modification lapin: ${formData.name} (#${formData.uniqueTag})`, editingRabbit.id);
    } else {
      const id = await db.rabbits.add(formData as Rabbit);
      await logger.log('CREATE', 'Rabbit', `Ajout lapin: ${formData.name} (#${formData.uniqueTag})`, id);
    }
    onClose();
  };

  const statuses: RabbitStatus[] = ['Nursing', 'Growth', 'Selection', 'Reproduction', 'Fattening', 'Sold', 'Dead'];
  const sexes: Sex[] = ['Male', 'Female'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden"
      >
        <div className="p-8 border-b border-gray-50 flex items-center justify-between bg-primary text-white">
          <div>
            <h3 className="text-2xl font-black tracking-tight">
              {editingRabbit ? 'Modifier le Lapin' : 'Nouveau Lapin'}
            </h3>
            <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">Fiche d'enregistrement</p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white/10 rounded-2xl transition-all">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 overflow-y-auto max-h-[70vh] bg-white">
          {cages.length === 0 && (
            <div className="mb-8 p-6 bg-orange-50 border-2 border-orange-100 rounded-3xl flex items-start gap-4">
              <AlertCircle className="text-orange-600 shrink-0" size={24} />
              <div>
                <p className="font-black text-orange-900 text-sm uppercase tracking-widest mb-1">Attention : Aucune cage</p>
                <p className="text-orange-700 text-xs font-medium leading-relaxed">
                  Vous devez enregistrer une cage dans l'onglet "Cages" avant de pouvoir ajouter un lapin.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <label className="block">
                <span className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] block mb-2 px-2 italic">Cage Assignée</span>
                <div className="relative">
                  <Box className={cn("absolute left-4 top-1/2 -translate-y-1/2", formData.cageId ? "text-primary" : "text-gray-300")} size={18} />
                  <select
                    required
                    disabled={cages.length === 0}
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold text-text appearance-none"
                    value={formData.cageId}
                    onChange={e => {
                      const id = parseInt(e.target.value);
                      const cage = cages.find(c => c.id === id);
                      setFormData({...formData, cageId: id, cageNumber: cage?.code || ''});
                    }}
                  >
                    <option value="">Sélectionner une cage</option>
                    {cages.map(c => (
                      <option key={c.id} value={c.id}>{c.code} ({c.type})</option>
                    ))}
                  </select>
                </div>
              </label>

              <label className="block">
                <span className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] block mb-2 px-2 italic">Tag Unique</span>
                <div className="relative">
                  <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                  <input
                    type="text"
                    required
                    placeholder="Ex: RBT-001"
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold text-text"
                    value={formData.uniqueTag}
                    onChange={e => setFormData({...formData, uniqueTag: e.target.value})}
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] block mb-2 px-2 italic">Nom / Surnom</span>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                  <input
                    type="text"
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold text-text"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
              </label>

              <div>
                <span className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] block mb-2 px-2 italic">Sexe</span>
                <div className="flex bg-bg p-1.5 rounded-2xl border border-gray-100">
                  {sexes.map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setFormData({...formData, sex: s})}
                      className={cn(
                        "flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                        formData.sex === s ? "bg-white text-primary shadow-md" : "text-gray-400 group-hover:text-primary"
                      )}
                    >
                      {s === 'Male' ? 'Mâle' : 'Femelle'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <label className="block">
                <span className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] block mb-2 px-2 italic">Race du Lapin</span>
                <select
                  className="w-full px-6 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold text-text appearance-none"
                  value={formData.breed}
                  onChange={e => setFormData({...formData, breed: e.target.value})}
                >
                  {BREEDS.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>

              <label className="block">
                <span className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] block mb-2 px-2 italic">Date de Naissance</span>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                  <input
                    type="date"
                    required
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold text-text"
                    value={formData.birthDate}
                    onChange={e => setFormData({...formData, birthDate: e.target.value})}
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] block mb-2 px-2 italic">Poids initial (kg)</span>
                <div className="relative">
                  <Weight className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                  <input
                    type="number"
                    step="0.1"
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold text-text"
                    value={formData.weight}
                    onChange={e => setFormData({...formData, weight: parseFloat(e.target.value)})}
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] block mb-2 px-2 italic">Statut d'Exploitation</span>
                <select 
                  className="w-full px-6 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold text-text appearance-none"
                  value={formData.status}
                  onChange={e => setFormData({...formData, status: e.target.value as any})}
                >
                  <option value="Nursing">Allaitement</option>
                  <option value="Growth">Croissance</option>
                  <option value="Reproduction">Reproduction</option>
                  <option value="Selection">Sélection</option>
                  <option value="Fattening">Engraissement / Vente</option>
                </select>
              </label>
            </div>
          </div>

          <div className="mt-8">
            <label className="block">
              <span className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] block mb-2 px-2 italic">Observations / Notes</span>
              <textarea
                placeholder="Particularités, antécédents..."
                className="w-full px-6 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none min-h-[120px] font-medium"
                value={formData.notes || ''}
                onChange={e => setFormData({...formData, notes: e.target.value})}
              />
            </label>
          </div>
        </form>

        <div className="p-8 border-t border-gray-50 flex gap-4 bg-gray-50/50">
          <button 
            type="button" 
            onClick={onClose}
            className="flex-1 py-5 rounded-[20px] font-black uppercase tracking-widest text-xs text-gray-400 hover:bg-gray-100 transition-colors"
          >
            Annuler
          </button>
          <button 
            onClick={handleSubmit}
            disabled={cages.length === 0}
            className="flex-[2] btn-primary py-5 rounded-[20px] shadow-xl shadow-primary/20 text-xs uppercase tracking-[0.2em] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={20} strokeWidth={3} className="mr-2" />
            Enregistrer le Lapin
          </button>
        </div>
      </motion.div>
    </div>
  );
}
