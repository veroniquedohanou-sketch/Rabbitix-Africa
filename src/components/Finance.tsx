import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  Download, 
  FileText,
  PieChart as PieIcon,
  Filter,
  DollarSign,
  ShoppingCart,
  Calendar,
  X
} from 'lucide-react';
import { db } from '../db/db';
import type { Sale, Expense } from '../types';
import { formatCurrency, formatDate, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import { logger } from '../services/auditService';

interface FinanceProps {
  initialAction?: 'open-sale' | 'open-expense';
  onActionHandled?: () => void;
}

export default function Finance({ initialAction, onActionHandled }: FinanceProps) {
  const [activeTab, setActiveTab] = React.useState<'sales' | 'expenses'>('sales');
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  React.useEffect(() => {
    if (initialAction === 'open-sale') {
      setActiveTab('sales');
      setIsModalOpen(true);
      onActionHandled?.();
    } else if (initialAction === 'open-expense') {
      setActiveTab('expenses');
      setIsModalOpen(true);
      onActionHandled?.();
    }
  }, [initialAction, onActionHandled]);

  const sales = useLiveQuery(() => db.sales.reverse().toArray()) || [];
  const expenses = useLiveQuery(() => db.expenses.reverse().toArray()) || [];

  const totalSales = sales.reduce((acc, s) => acc + s.totalPrice, 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
  const balance = totalSales - totalExpenses;

  const [saleData, setSaleData] = useState<Partial<Sale>>({
    customerName: '',
    rabbitCount: 1,
    unitPrice: 0,
    totalPrice: 0,
    paymentStatus: 'Paid',
    saleDate: new Date().toISOString().split('T')[0]
  });

  const [expenseData, setExpenseData] = useState<Partial<Expense>>({
    category: 'Feed',
    description: '',
    amount: 0,
    expenseDate: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'sales') {
      const totalPrice = Number(saleData.unitPrice) * Number(saleData.rabbitCount);
      const id = await db.sales.add({
        ...saleData as Sale,
        totalPrice
      });
      await logger.log('CREATE', 'Sale', `Vente: ${saleData.customerName} (${saleData.rabbitCount} lapins) - ${totalPrice} FCFA`, id);
    } else {
      const id = await db.expenses.add(expenseData as Expense);
      await logger.log('CREATE', 'Expense', `Dépense: ${expenseData.description} - ${expenseData.amount} FCFA`, id);
    }
    setIsModalOpen(false);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text("Rapport des Ventes - Rabbitix Africa", 20, 20);
    doc.setFontSize(12);
    doc.text(`Généré le: ${new Date().toLocaleDateString()}`, 20, 30);
    
    let y = 50;
    doc.text("Client", 20, y);
    doc.text("Lapins", 80, y);
    doc.text("Total", 140, y);
    doc.line(20, y + 2, 190, y + 2);
    
    y += 10;
    sales.forEach(sale => {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(sale.customerName.substring(0, 20), 20, y);
      doc.text(String(sale.rabbitCount), 80, y);
      doc.text(formatCurrency(sale.totalPrice), 140, y);
      y += 10;
    });
    
    doc.save(`rapport_ventes_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportExcel = () => {
     const data = activeTab === 'sales' ? sales : expenses;
     const ws = XLSX.utils.json_to_sheet(data);
     const wb = XLSX.utils.book_new();
     XLSX.utils.book_append_sheet(wb, ws, activeTab);
     XLSX.writeFile(wb, `rapport_${activeTab}.xlsx`);
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
         <div className="stat-card border-none shadow-xl shadow-black/5">
            <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-4 italic">Ventes Totales</p>
            <div className="flex items-center justify-between">
               <h3 className="text-3xl font-extrabold text-primary tracking-tight">{formatCurrency(totalSales)}</h3>
               <div className="p-4 bg-primary/10 text-primary rounded-[20px]">
                  <TrendingUp size={24} strokeWidth={3} />
               </div>
            </div>
         </div>
         <div className="stat-card-secondary border-none shadow-xl shadow-black/5">
            <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-4 italic">Dépenses Totales</p>
            <div className="flex items-center justify-between">
               <h3 className="text-3xl font-extrabold text-secondary tracking-tight">{formatCurrency(totalExpenses)}</h3>
               <div className="p-4 bg-secondary/10 text-secondary rounded-[20px]">
                  <TrendingDown size={24} strokeWidth={3} />
               </div>
            </div>
         </div>
         <div className={cn(
             "card text-white overflow-hidden relative border-none shadow-2xl",
             balance >= 0 ? "bg-primary shadow-primary/20" : "bg-orange-600 shadow-orange-600/20"
         )}>
            <div className="relative z-10">
              <p className="opacity-70 text-[10px] font-black uppercase tracking-[0.2em] mb-4 italic text-accent">Bénéfice Net</p>
              <div className="flex items-center justify-between">
                 <h3 className="text-3xl font-extrabold tracking-tight">{formatCurrency(balance)}</h3>
                 <div className="p-4 bg-white/20 rounded-[20px]">
                    <PieIcon size={24} strokeWidth={3} />
                 </div>
              </div>
            </div>
            <div className="absolute -bottom-10 -right-10 opacity-10">
              <DollarSign size={160} />
            </div>
         </div>
      </div>

      <div className="card shadow-2xl shadow-black/[0.03] border-none p-10">
         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-10">
            <div className="flex bg-bg p-1.5 rounded-[20px] border border-gray-100">
               <button 
                  onClick={() => setActiveTab('sales')}
                  className={cn(
                    "px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all",
                    activeTab === 'sales' ? "bg-white shadow-md text-primary" : "text-gray-400 hover:text-primary"
                  )}
               >
                  Ventes
               </button>
               <button 
                  onClick={() => setActiveTab('expenses')}
                  className={cn(
                    "px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all",
                    activeTab === 'expenses' ? "bg-white shadow-md text-primary" : "text-gray-400 hover:text-primary"
                  )}
               >
                  Dépenses
               </button>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
               <button 
                  onClick={exportPDF}
                  className="w-12 h-12 flex items-center justify-center rounded-2xl bg-bg text-secondary hover:bg-secondary hover:text-white transition-all shadow-sm"
                  title="Exporter en PDF"
               >
                  <FileText size={20} strokeWidth={3} />
               </button>
               <button 
                  onClick={exportExcel}
                  className="w-12 h-12 flex items-center justify-center rounded-2xl bg-bg text-primary hover:bg-primary hover:text-white transition-all shadow-sm"
                  title="Exporter en Excel"
               >
                  <Download size={20} strokeWidth={3} />
               </button>
               <button 
                  onClick={() => setIsModalOpen(true)}
                  className="btn-secondary ml-2"
               >
                  <Plus size={22} strokeWidth={3} />
                  <span className="uppercase tracking-widest text-xs">Ajouter</span>
               </button>
            </div>
         </div>

         {/* Data Table */}
         <div className="overflow-x-auto -mx-10 px-10">
            <table className="w-full text-left">
               <thead>
                  <tr className="border-b-2 border-gray-50">
                     <th className="pb-6 font-black text-primary/40 text-[10px] uppercase tracking-[0.2em] px-4 italic">Date</th>
                     <th className="pb-6 font-black text-primary/40 text-[10px] uppercase tracking-[0.2em] px-4 italic">Description</th>
                     <th className="pb-6 font-black text-primary/40 text-[10px] uppercase tracking-[0.2em] px-4 italic">Catégorie</th>
                     <th className="pb-6 font-black text-primary/40 text-[10px] uppercase tracking-[0.2em] px-4 italic text-right">Montant</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-gray-50">
                  {activeTab === 'sales' ? (
                    sales.map(s => (
                       <tr key={s.id} className="group hover:bg-bg/50 transition-all">
                          <td className="py-6 px-4 text-sm font-bold text-gray-500">{formatDate(s.saleDate)}</td>
                          <td className="py-6 px-4 font-extrabold text-text tracking-tight">{s.customerName} <span className="text-gray-400 font-medium">({s.rabbitCount} lapins)</span></td>
                          <td className="py-6 px-4">
                             <span className="status-badge status-badge-cool">Vente</span>
                          </td>
                          <td className="py-6 px-4 text-right font-black text-primary">{formatCurrency(s.totalPrice)}</td>
                       </tr>
                    ))
                  ) : (
                    expenses.map(e => (
                       <tr key={e.id} className="group hover:bg-bg/50 transition-all">
                          <td className="py-6 px-4 text-sm font-bold text-gray-500">{formatDate(e.expenseDate)}</td>
                          <td className="py-6 px-4 font-extrabold text-text tracking-tight">{e.description}</td>
                          <td className="py-6 px-4">
                             <span className="status-badge status-badge-warm">{e.category}</span>
                          </td>
                          <td className="py-6 px-4 text-right font-black text-secondary">-{formatCurrency(e.amount)}</td>
                       </tr>
                    ))
                  )}
               </tbody>
            </table>
            {((activeTab === 'sales' && sales.length === 0) || (activeTab === 'expenses' && expenses.length === 0)) && (
              <div className="py-20 flex flex-col items-center justify-center text-gray-400">
                 <ShoppingCart size={40} className="mb-4 opacity-20" />
                 <p>Aucune transaction enregistrée</p>
              </div>
            )}
         </div>
      </div>

      {/* Modal for adding record */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50 backdrop-blur-sm">
            <motion.div 
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.9 }}
               className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
               <div className="p-8 border-b border-gray-50 flex items-center justify-between">
                  <h3 className="text-2xl font-bold text-gray-900">
                    {activeTab === 'sales' ? 'Enregistrer une Vente' : 'Nouvelle Dépense'}
                  </h3>
                  <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-bg rounded-xl">
                    <X size={24} />
                  </button>
               </div>
               <form onSubmit={handleSubmit} className="p-8 space-y-4">
                  {activeTab === 'sales' ? (
                    <>
                      <label className="block">
                         <span className="text-sm font-bold text-gray-400 uppercase tracking-widest block mb-2">Client</span>
                         <input 
                            type="text"
                            required
                            className="w-full px-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20"
                            value={saleData.customerName}
                            onChange={e => setSaleData({...saleData, customerName: e.target.value})}
                         />
                      </label>
                      <div className="grid grid-cols-2 gap-4">
                         <label className="block">
                            <span className="text-sm font-bold text-gray-400 uppercase tracking-widest block mb-2">Nombre</span>
                            <input 
                               type="number"
                               required
                               className="w-full px-4 py-4 rounded-2xl bg-bg border-none"
                               value={saleData.rabbitCount}
                               onChange={e => setSaleData({...saleData, rabbitCount: parseInt(e.target.value)})}
                            />
                         </label>
                         <label className="block">
                            <span className="text-sm font-bold text-gray-400 uppercase tracking-widest block mb-2">Prix Unitaire</span>
                            <input 
                               type="number"
                               required
                               className="w-full px-4 py-4 rounded-2xl bg-bg border-none"
                               value={saleData.unitPrice}
                               onChange={e => setSaleData({...saleData, unitPrice: parseInt(e.target.value)})}
                            />
                         </label>
                      </div>
                    </>
                  ) : (
                    <>
                       <label className="block">
                          <span className="text-sm font-bold text-gray-400 uppercase tracking-widest block mb-2">Description</span>
                          <input 
                             type="text"
                             required
                             className="w-full px-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20"
                             value={expenseData.description}
                             onChange={e => setExpenseData({...expenseData, description: e.target.value})}
                          />
                       </label>
                       <div className="grid grid-cols-2 gap-4">
                          <label className="block">
                             <span className="text-sm font-bold text-gray-400 uppercase tracking-widest block mb-2">Catégorie</span>
                             <select 
                                className="w-full px-4 py-4 rounded-2xl bg-bg border-none appearance-none"
                                value={expenseData.category}
                                onChange={e => setExpenseData({...expenseData, category: e.target.value as any})}
                             >
                                <option value="Feed">Aliments</option>
                                <option value="Medication">Santé</option>
                                <option value="Equipment">Matériel</option>
                                <option value="Labor">Main d'oeuvre</option>
                                <option value="Transport">Transport</option>
                                <option value="Other">Autre</option>
                             </select>
                          </label>
                          <label className="block">
                             <span className="text-sm font-bold text-gray-400 uppercase tracking-widest block mb-2">Montant</span>
                             <input 
                                type="number"
                                required
                                className="w-full px-4 py-4 rounded-2xl bg-bg border-none"
                                value={expenseData.amount}
                                onChange={e => setExpenseData({...expenseData, amount: parseInt(e.target.value)})}
                             />
                          </label>
                       </div>
                    </>
                  )}
                  <label className="block">
                     <span className="text-sm font-bold text-gray-400 uppercase tracking-widest block mb-2">Date</span>
                     <div className="relative">
                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                           type="date"
                           required
                           className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none"
                           value={activeTab === 'sales' ? saleData.saleDate : expenseData.expenseDate}
                           onChange={e => activeTab === 'sales' ? setSaleData({...saleData, saleDate: e.target.value}) : setExpenseData({...expenseData, expenseDate: e.target.value})}
                        />
                     </div>
                  </label>

                  <div className="flex gap-4 pt-4">
                     <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 rounded-2xl font-bold bg-gray-100 text-gray-500">Annuler</button>
                     <button type="submit" className="flex-2 btn-primary py-4 rounded-2xl shadow-xl shadow-primary/20">Enregistrer</button>
                  </div>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
