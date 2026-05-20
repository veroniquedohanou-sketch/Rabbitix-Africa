import React, { useState } from 'react';
import { X, ShoppingBag, User, DollarSign, Calendar, CheckSquare } from 'lucide-react';
import { db } from '../db/db';
import type { Rabbit, Sale } from '../types';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { logger } from '../services/auditService';

interface SellModalProps {
  rabbit: Rabbit;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function SellModal({ rabbit, onClose, onSuccess }: SellModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [unitPrice, setUnitPrice] = useState<number>(3500); // Typical default price in CFA
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Partial' | 'Unpaid'>('Paid');
  const [saleDate, setSaleDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      alert("Veuillez saisir le nom de l'acheteur.");
      return;
    }
    if (unitPrice < 0) {
      alert("Le prix de vente doit être positif.");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Enregistrer la vente dans db.sales
      const saleEntry: Sale = {
        rabbitId: rabbit.id,
        customerName: customerName.trim(),
        rabbitCount: 1,
        unitPrice: Number(unitPrice),
        totalPrice: Number(unitPrice),
        paymentStatus,
        saleDate
      };
      const saleId = await db.sales.add(saleEntry);

      // 2. Mettre à jour le statut du lapin à "Sold"
      await db.rabbits.update(rabbit.id!, { status: 'Sold' });

      // 3. Journaliser l'opération
      await logger.log(
        'UPDATE',
        'Rabbit',
        `Vente de lapin: ${rabbit.name} (#${rabbit.uniqueTag}) vendu à ${customerName.trim()} pour ${unitPrice} XOF`,
        rabbit.id
      );

      // 4. Message et callback
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error(err);
      alert("Une erreur est survenue lors de l'enregistrement de la vente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden"
      >
        <div className="p-8 border-b border-gray-50 flex items-center justify-between bg-primary text-white">
          <div>
            <h3 className="text-2xl font-black tracking-tight flex items-center gap-2">
              <ShoppingBag size={24} />
              Vendre le Lapin
            </h3>
            <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">
              {rabbit.name} (#{rabbit.uniqueTag}) | {rabbit.weight} kg
            </p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white/10 rounded-2xl transition-all">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white">
          {/* Buyer Name */}
          <label className="block">
            <span className="text-[10px] font-black text-primary/60 uppercase tracking-[0.2em] block mb-2 px-2 italic">Acheteur / Client</span>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
              <input
                type="text"
                required
                placeholder="Ex: Jean Koffi"
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold text-text-muted"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
              />
            </div>
          </label>

          {/* Price */}
          <label className="block">
            <span className="text-[10px] font-black text-primary/60 uppercase tracking-[0.2em] block mb-2 px-2 italic">Prix de Vente (FCFA / XOF)</span>
            <div className="relative">
              <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
              <input
                type="number"
                required
                min="0"
                placeholder="Ex: 3500"
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold text-text-muted"
                value={unitPrice || ''}
                onChange={e => setUnitPrice(Number(e.target.value))}
              />
            </div>
          </label>

          {/* Payment Status Checkbox/Selection */}
          <div>
            <span className="text-[10px] font-black text-primary/60 uppercase tracking-[0.2em] block mb-2 px-2 italic">Statut du Paiement</span>
            <div className="grid grid-cols-3 gap-2 bg-bg p-1.5 rounded-2xl border border-gray-100">
              <button
                type="button"
                onClick={() => setPaymentStatus('Paid')}
                className={cn(
                  "py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all",
                  paymentStatus === 'Paid' ? "bg-primary text-white shadow-md shadow-primary/20" : "text-gray-400 hover:text-text"
                )}
              >
                Payé
              </button>
              <button
                type="button"
                onClick={() => setPaymentStatus('Partial')}
                className={cn(
                  "py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all",
                  paymentStatus === 'Partial' ? "bg-amber-500 text-white shadow-md shadow-amber-500/20" : "text-gray-400 hover:text-text"
                )}
              >
                Partiel
              </button>
              <button
                type="button"
                onClick={() => setPaymentStatus('Unpaid')}
                className={cn(
                  "py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all",
                  paymentStatus === 'Unpaid' ? "bg-red-500 text-white shadow-md shadow-red-500/20" : "text-gray-400 hover:text-text"
                )}
              >
                Crédit
              </button>
            </div>
          </div>

          {/* Sale Date */}
          <label className="block">
            <span className="text-[10px] font-black text-primary/60 uppercase tracking-[0.2em] block mb-2 px-2 italic">Date de la Vente</span>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
              <input
                type="date"
                required
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold text-text-muted text-left"
                value={saleDate}
                onChange={e => setSaleDate(e.target.value)}
              />
            </div>
          </label>

          {/* Confirm Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 rounded-2xl bg-primary text-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-primary-hover active:scale-95 transition-all shadow-lg shadow-primary/20 mt-4"
          >
            <CheckSquare size={18} strokeWidth={2.5} />
            {isSubmitting ? "Enregistrement..." : "Confirmer la Vente"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
