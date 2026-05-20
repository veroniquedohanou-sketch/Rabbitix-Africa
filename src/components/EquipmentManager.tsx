import React, { useState } from 'react';
import { db } from '../db/db';
import { Equipment } from '../types';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Plus, 
  Trash2, 
  DollarSign, 
  Calendar,
  Layers,
  Calculator,
  Hammer
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export function EquipmentManager() {
  const equipment = useLiveQuery(() => db.equipment.toArray()) || [];
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Equipment>>({
    name: '',
    quantity: 1,
    unitPrice: 0,
    purchaseDate: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalAmount = (formData.quantity || 0) * (formData.unitPrice || 0);
    await db.equipment.add({ ...formData, totalAmount } as Equipment);
    setIsFormOpen(false);
    setFormData({ name: '', quantity: 1, unitPrice: 0, purchaseDate: new Date().toISOString().split('T')[0] });
  };

  const totalInventoryValue = equipment.reduce((sum, item) => sum + item.totalAmount, 0);

  return (
    <div className="space-y-8">
      {/* Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="stat-card border-none shadow-xl shadow-black/5 bg-primary text-white">
          <p className="opacity-70 text-[10px] font-black uppercase tracking-[0.2em] mb-4 italic">Valeur Totale Équipement</p>
          <div className="flex items-center justify-between">
            <h3 className="text-4xl font-black tracking-tight">
              {new Intl.NumberFormat('fr-BJ', { style: 'currency', currency: 'XOF' }).format(totalInventoryValue)}
            </h3>
            <div className="p-4 bg-white/20 rounded-[20px]">
              <Calculator size={24} strokeWidth={3} />
            </div>
          </div>
        </div>
        <div className="flex bg-white p-8 rounded-[32px] shadow-sm border border-gray-100 items-center justify-between">
          <div>
            <h3 className="font-extrabold text-2xl text-text">Matériel de Ferme</h3>
            <p className="text-gray-400 text-sm font-medium">Brevets, cages, abreuvoirs, etc.</p>
          </div>
          <button onClick={() => setIsFormOpen(true)} className="btn-secondary">
            <Plus size={22} strokeWidth={3} />
            <span className="uppercase tracking-widest text-xs">Nouveau Matériel</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card shadow-2xl shadow-black/[0.03] border-none p-10">
        <div className="overflow-x-auto -mx-10 px-10">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-gray-50">
                <th className="pb-6 font-black text-primary/40 text-[10px] uppercase tracking-[0.2em] px-4 italic">Date d'achat</th>
                <th className="pb-6 font-black text-primary/40 text-[10px] uppercase tracking-[0.2em] px-4 italic">Désignation</th>
                <th className="pb-6 font-black text-primary/40 text-[10px] uppercase tracking-[0.2em] px-4 italic">Quantité</th>
                <th className="pb-6 font-black text-primary/40 text-[10px] uppercase tracking-[0.2em] px-4 italic text-right">Prix Unitaire</th>
                <th className="pb-6 font-black text-primary/40 text-[10px] uppercase tracking-[0.2em] px-4 italic text-right">Montant Total</th>
                <th className="pb-6 px-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {equipment.map(item => (
                <tr key={item.id} className="group hover:bg-bg/50 transition-all">
                  <td className="py-6 px-4 text-sm font-bold text-gray-400 font-mono">{new Date(item.purchaseDate).toLocaleDateString()}</td>
                  <td className="py-6 px-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/5 text-primary rounded-xl">
                        <Hammer size={16} />
                      </div>
                      <span className="font-extrabold text-text tracking-tight">{item.name}</span>
                    </div>
                  </td>
                  <td className="py-6 px-4 font-black text-gray-500">{item.quantity}</td>
                  <td className="py-6 px-4 text-right font-bold text-gray-400">
                    {new Intl.NumberFormat('fr-BJ').format(item.unitPrice)}
                  </td>
                  <td className="py-6 px-4 text-right">
                    <span className="font-black text-primary text-lg">
                      {new Intl.NumberFormat('fr-BJ', { style: 'currency', currency: 'XOF' }).format(item.totalAmount)}
                    </span>
                  </td>
                  <td className="py-6 px-4 text-right">
                    <button onClick={() => db.equipment.delete(item.id!)} className="text-gray-300 hover:text-red-500 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {equipment.length === 0 && (
            <div className="py-20 text-center flex flex-col items-center gap-4">
               <Layers className="text-gray-100" size={80} />
               <p className="text-gray-300 font-black uppercase tracking-[0.3em] text-sm">Aucun matériel enregistré</p>
            </div>
          )}
        </div>
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden">
            <div className="p-10 bg-secondary text-white flex items-center justify-between">
              <h3 className="text-2xl font-extrabold tracking-tight">Ajouter du Matériel</h3>
              <button onClick={() => setIsFormOpen(false)}><Plus className="rotate-45" size={28} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-10 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Désignation du Matériel</label>
                <input 
                  type="text" 
                  className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" 
                  required 
                  placeholder="Ex: Abreuvoir automatique, Cage Mère..."
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Quantité</label>
                  <input 
                    type="number" 
                    className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" 
                    min="1"
                    value={formData.quantity}
                    onChange={e => setFormData({...formData, quantity: parseInt(e.target.value)})}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Prix Unitaire (FCFA)</label>
                  <input 
                    type="number" 
                    className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" 
                    value={formData.unitPrice}
                    onChange={e => setFormData({...formData, unitPrice: parseFloat(e.target.value)})}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Date d'achat</label>
                <input 
                  type="date" 
                  className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" 
                  required
                  value={formData.purchaseDate}
                  onChange={e => setFormData({...formData, purchaseDate: e.target.value})}
                />
              </div>
              <div className="p-6 bg-secondary/5 rounded-2xl flex justify-between items-center">
                <p className="text-secondary font-black uppercase tracking-widest text-[10px]">Montant Automatique</p>
                <p className="font-black text-2xl text-secondary">
                  {new Intl.NumberFormat('fr-BJ', { style: 'currency', currency: 'XOF' }).format((formData.quantity || 0) * (formData.unitPrice || 0))}
                </p>
              </div>
              <button type="submit" className="w-full btn-secondary py-5 rounded-[20px] shadow-xl shadow-secondary/20 text-xs uppercase tracking-[0.2em] mt-2">
                Enregistrer le Matériel
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
