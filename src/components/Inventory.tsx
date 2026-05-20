import React, { useState, useEffect } from 'react';
import { db } from '../db/db';
import { FeedStock, MedStock, FeedCategory, StockSource } from '../types';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Package, 
  Plus, 
  ShoppingBag, 
  Factory, 
  AlertTriangle, 
  Calendar,
  Layers,
  Scale,
  Activity,
  Trash2,
  Edit2,
  FlaskConical,
  Clock,
  Download,
  Utensils,
  Truck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { differenceInDays, parseISO } from 'date-fns';

export function Inventory() {
  const [activeTab, setActiveTab] = useState<'feed' | 'meds'>('feed');
  const feedStock = useLiveQuery(() => db.feedStock.toArray()) || [];
  const medStock = useLiveQuery(() => db.medStock.toArray()) || [];
  const rabbits = useLiveQuery(() => db.rabbits.toArray()) || [];
  
  const [isFeedFormOpen, setIsFeedFormOpen] = useState(false);
  const [isMedFormOpen, setIsMedFormOpen] = useState(false);
  
  const [feedFormData, setFeedFormData] = useState<Partial<FeedStock>>({
    category: 'Engraissement',
    quantityAvailable: 0,
    unit: 'kg',
    purchaseDate: new Date().toISOString().split('T')[0],
    consumptionPerDay: 5,
    source: 'Acheter',
    supplier: '',
    notes: ''
  });

  const [medFormData, setMedFormData] = useState<Partial<MedStock>>({
    name: '',
    quantityAvailable: 0,
    unit: 'Flacons',
    purchaseDate: new Date().toISOString().split('T')[0],
    expiryDate: '',
    supplier: '',
    description: ''
  });

  const [quantityToAdd, setQuantityToAdd] = useState(0);

  useEffect(() => {
    if (activeTab === 'meds' && medStock.length === 0) {
      const seedProducts = async () => {
        const commonProducts: Partial<MedStock>[] = [
          { name: 'Ivermectine', quantityAvailable: 5, unit: 'Flacons', expiryDate: '2027-12-31', purchaseDate: new Date().toISOString().split('T')[0], supplier: 'Pharmacie Vétérinaire Centrale', description: 'Traitement contre la gale et parasites internes' },
          { name: 'Coccidiex', quantityAvailable: 10, unit: 'Sachets', expiryDate: '2026-06-30', purchaseDate: new Date().toISOString().split('T')[0], supplier: 'Agro-Vet Express', description: 'Prévention et traitement de la coccidiose' },
          { name: 'Oxytétracycline 10%', quantityAvailable: 3, unit: 'Flacons', expiryDate: '2027-03-15', purchaseDate: new Date().toISOString().split('T')[0], supplier: 'Pharmacie Vétérinaire Centrale', description: 'Antibiotique large spectre' },
          { name: 'Vitavia / Stress-Vita', quantityAvailable: 20, unit: 'Sachets', expiryDate: '2028-01-01', purchaseDate: new Date().toISOString().split('T')[0], supplier: 'Marché Local', description: 'Vitamines et électrolytes' },
          { name: 'Albendazole', quantityAvailable: 15, unit: 'Bolus', expiryDate: '2027-08-20', purchaseDate: new Date().toISOString().split('T')[0], supplier: 'Agro-Vet Express', description: 'Vermifuge' },
          { name: 'Vaccin VHD (Cunivak)', quantityAvailable: 50, unit: 'Doses', expiryDate: '2026-10-10', purchaseDate: new Date().toISOString().split('T')[0], supplier: 'Service National Vétérinaire', description: 'Protection Maladie Hémorragique' }
        ];

        for (const prod of commonProducts) {
          await db.medStock.add(prod as MedStock);
        }
      };
      seedProducts();
    }
  }, [activeTab, medStock.length]);

  const calculateProbableEnd = (qty: number, consumption: number) => {
    if (consumption <= 0) return '';
    const days = qty / consumption;
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  };

  const handleFeedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const probableEndDate = calculateProbableEnd(feedFormData.quantityAvailable || 0, feedFormData.consumptionPerDay || 0);
    await db.feedStock.add({ ...feedFormData, probableEndDate } as FeedStock);
    setIsFeedFormOpen(false);
  };

  const handleMedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await db.medStock.add(medFormData as MedStock);
    setIsMedFormOpen(false);
  };

  const calculateConsumption = () => {
    let totalRepro = 0; // en kg
    let totalEngraissement = 0; // en kg

    rabbits.forEach(rabbit => {
      const ageInDays = differenceInDays(new Date(), parseISO(rabbit.birthDate));
      let rabbitConso = 0; // en kg

      if (ageInDays < 30) rabbitConso = 0;
      else if (ageInDays < 60) rabbitConso = 0.06;
      else if (ageInDays < 90) rabbitConso = 0.12;
      else rabbitConso = 0.15;

      // Special cases
      if (rabbit.status === 'Reproduction' && rabbit.sex === 'Female') {
        rabbitConso = 0.25; // Allaitement/Gestante average fallback
      }

      if (rabbit.sex === 'Female') {
        totalRepro += rabbitConso;
      } else {
        totalEngraissement += rabbitConso;
      }
    });

    return { totalRepro, totalEngraissement };
  };

  const handleDistributeFeed = async () => {
    const { totalRepro, totalEngraissement } = calculateConsumption();
    
    // Deduct from stocks
    const reproStocks = feedStock.filter(s => s.category === 'Reproduction').sort((a,b) => new Date(a.purchaseDate).getTime() - new Date(b.purchaseDate).getTime());
    const engraissementStocks = feedStock.filter(s => s.category === 'Engraissement').sort((a,b) => new Date(a.purchaseDate).getTime() - new Date(b.purchaseDate).getTime());

    const deduct = async (stocks: FeedStock[], amount: number) => {
      let remaining = amount;
      for (const stock of stocks) {
        if (remaining <= 0) break;
        const available = stock.quantityAvailable;
        const toDeduct = Math.min(available, remaining);
        await db.feedStock.update(stock.id!, { 
          quantityAvailable: Math.max(0, available - toDeduct) 
        });
        remaining -= toDeduct;
      }
    };

    if (totalRepro > 0) await deduct(reproStocks, totalRepro);
    if (totalEngraissement > 0) await deduct(engraissementStocks, totalEngraissement);

    alert(`Distribution confirmée :\n- Reproduction: ${totalRepro.toFixed(2)} kg\n- Engraissement: ${totalEngraissement.toFixed(2)} kg`);
  };

  const downloadReport = () => {
    const feedHeaders = ["TYPE", "CATEGORIE", "NOM/MARQUE", "QUANTITE", "UNITE", "SOURCE", "FOURNISSEUR", "ACHAT", "EXPIRATION/FIN"];
    
    const feedRows = feedStock.map(f => [
      "ALIMENT",
      f.category,
      "-",
      f.quantityAvailable,
      "kg",
      f.source,
      f.supplier || "N/A",
      f.purchaseDate,
      f.probableEndDate
    ]);

    const medRows = medStock.map(m => [
      "VETERINAIRE",
      "Sante",
      m.name,
      m.quantityAvailable,
      m.unit,
      "Achat",
      m.supplier || "N/A",
      m.purchaseDate,
      m.expiryDate
    ]);

    const allRows = [feedHeaders, ...feedRows, ...medRows];
    const csvContent = "data:text/csv;charset=utf-8," 
      + allRows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rapport_complet_stocks_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const deleteFeed = async (id: number) => {
    if (confirm("Supprimer cet arrivage d'aliment ?")) await db.feedStock.delete(id);
  };

  const deleteMed = async (id: number) => {
    if (confirm("Supprimer ce produit vétérinaire ?")) await db.medStock.delete(id);
  };

  return (
    <div className="space-y-10 pb-16">
      {/* Header Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div>
          <h1 className="font-display text-4xl md:text-5xl font-black tracking-tighter mb-2 italic">Gestion des Stocks</h1>
          <p className="text-gray-500 font-medium italic">Approvisionnement et distribution contrôlés</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button 
            onClick={downloadReport}
            className="flex-1 md:flex-none p-4 bg-white text-gray-500 rounded-2xl border-2 border-gray-100 hover:text-primary transition-all flex items-center justify-center gap-2 font-black uppercase text-[10px] tracking-widest"
          >
            <Download size={20} />
            Exporter CSV
          </button>
          <button 
            onClick={handleDistributeFeed}
            className="flex-1 md:flex-none p-4 bg-orange-50 text-orange-600 rounded-2xl border-2 border-orange-100 hover:bg-orange-100 transition-all flex items-center justify-center gap-2 font-black uppercase text-[10px] tracking-widest shadow-lg shadow-orange-500/10"
          >
            <Utensils size={20} />
            Distribuer Ration
          </button>
          <button 
            onClick={() => activeTab === 'feed' ? setIsFeedFormOpen(true) : setIsMedFormOpen(true)}
            className="flex-1 md:flex-none btn-primary !shadow-primary/20"
          >
            <Plus size={20} strokeWidth={3} />
            <span className="uppercase tracking-widest text-xs">Arrivage</span>
          </button>
        </div>
      </div>

      <div className="flex bg-white/50 backdrop-blur-md p-2 rounded-[28px] border-2 border-gray-100 w-fit">
        <button 
          onClick={() => setActiveTab('feed')}
          className={cn(
            "px-10 py-4 rounded-[22px] text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-3",
            activeTab === 'feed' ? "bg-white shadow-xl shadow-black/5 text-primary" : "text-gray-400 hover:text-primary"
          )}
        >
          <Activity size={18} strokeWidth={activeTab === 'feed' ? 3 : 2} />
          Aliments & Granulés
        </button>
        <button 
          onClick={() => setActiveTab('meds')}
          className={cn(
            "px-10 py-4 rounded-[22px] text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-3",
            activeTab === 'meds' ? "bg-white shadow-xl shadow-black/5 text-orange-600" : "text-gray-400 hover:text-orange-600"
          )}
        >
          <FlaskConical size={18} />
          Soins & Prophylaxie
        </button>
      </div>

      {activeTab === 'feed' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          <AnimatePresence>
            {feedStock.length > 0 ? feedStock.map((item) => (
              <motion.div
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                key={item.id}
                className="card group hover:border-primary/20"
              >
                <div className="flex justify-between items-start mb-10">
                  <div className={cn(
                    "w-16 h-16 rounded-[24px] flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform",
                    item.category === 'Reproduction' ? "bg-orange-100 text-orange-600" : "bg-primary/10 text-primary"
                  )}>
                    <Package size={28} strokeWidth={2.5} />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      "status-badge",
                      item.source === 'Fabriquer' ? "status-badge-cool" : "status-badge-warm"
                    )}>
                      {item.source}
                    </span>
                    <button onClick={() => deleteFeed(item.id!)} className="w-10 h-10 rounded-xl bg-red-50 text-red-100 hover:text-red-500 transition-all flex items-center justify-center">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="mb-8">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-1">Stock {item.category}</p>
                  <div className="flex items-baseline gap-2">
                    <h4 className="font-display text-5xl font-black tracking-tighter text-text">{item.quantityAvailable}</h4>
                    <span className="text-sm font-black text-gray-400 uppercase tracking-widest">{item.unit}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 mb-8">
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-bg border border-gray-50 group-hover:bg-white transition-colors">
                    <div className="flex items-center gap-3">
                      <Truck size={16} className="text-gray-300" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Origine</span>
                    </div>
                    <span className="text-xs font-black text-text">{item.supplier || 'Production interne'}</span>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-bg border border-gray-50 group-hover:bg-white transition-colors">
                    <div className="flex items-center gap-3">
                      <Clock size={16} className="text-gray-300" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Fin estimée</span>
                    </div>
                    <span className={cn(
                       "text-xs font-black",
                       new Date(item.probableEndDate) < new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) ? "text-red-500 underline decoration-2 decoration-red-200" : "text-green-600"
                    )}>
                      {new Date(item.probableEndDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                
                {new Date(item.probableEndDate) < new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) && (
                  <div className="flex items-center gap-3 text-red-600 bg-red-50 p-4 rounded-2xl animate-pulse ring-1 ring-red-100">
                    <AlertTriangle size={18} strokeWidth={3} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Alerte: Rupture imminente</span>
                  </div>
                )}
              </motion.div>
            )) : (
              <div className="lg:col-span-3 text-center py-20 bg-white rounded-[40px] border-4 border-dashed border-gray-50">
                 <Package size={48} className="mx-auto text-gray-200 mb-6" />
                 <p className="text-lg font-black tracking-tight text-gray-400 uppercase tracking-widest">Aucun stock disponible</p>
                 <button onClick={() => setIsFeedFormOpen(true)} className="mt-6 text-primary font-black uppercase tracking-widest text-[10px] hover:underline underline-offset-8">
                   Enregistrer le premier arrivage
                 </button>
              </div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          <AnimatePresence>
            {medStock.length > 0 ? medStock.map((item) => (
              <motion.div
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                key={item.id}
                className="card group hover:border-orange-500/20"
              >
                 <div className="flex justify-between items-start mb-10">
                  <div className="w-16 h-16 rounded-[24px] bg-orange-100 text-orange-600 flex items-center justify-center shadow-inner group-hover:rotate-12 transition-transform">
                    <FlaskConical size={28} strokeWidth={2.5} />
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => deleteMed(item.id!)} className="w-10 h-10 rounded-xl bg-red-50 text-red-100 hover:text-red-500 transition-all flex items-center justify-center">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="mb-8">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-1">Médicament / Vaccin</p>
                  <h4 className="font-display text-3xl font-black tracking-tight text-text truncate mb-4 italic">{item.name}</h4>
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-5xl font-black tracking-tighter text-orange-600">{item.quantityAvailable}</span>
                    <span className="text-sm font-black text-gray-400 uppercase tracking-widest">{item.unit}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-bg border border-gray-50 group-hover:bg-white transition-colors">
                    <div className="flex items-center gap-3">
                      <Truck size={16} className="text-gray-300" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Distributeur</span>
                    </div>
                    <span className="text-xs font-black text-text">{item.supplier || 'N/A'}</span>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-bg border border-gray-50 group-hover:bg-white transition-colors">
                    <div className="flex items-center gap-3">
                      <Calendar size={16} className="text-gray-300" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Date Expiration</span>
                    </div>
                    <span className={cn(
                      "text-xs font-black",
                      new Date(item.expiryDate) < new Date() ? "text-red-500 underline" : "text-text"
                    )}>
                      {new Date(item.expiryDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {new Date(item.expiryDate) < new Date() && (
                  <div className="mt-6 flex items-center gap-3 text-red-600 bg-red-50 p-4 rounded-2xl ring-1 ring-red-100">
                    <AlertTriangle size={18} strokeWidth={3} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Attention: Produit Périmé</span>
                  </div>
                )}
              </motion.div>
            )) : (
              <div className="lg:col-span-3 text-center py-20 bg-white rounded-[40px] border-4 border-dashed border-gray-50">
                 <FlaskConical size={48} className="mx-auto text-gray-200 mb-6" />
                 <p className="text-lg font-black tracking-tight text-gray-400 uppercase tracking-widest">Pharmacie Vide</p>
                 <button onClick={() => setIsMedFormOpen(true)} className="mt-6 text-secondary font-black uppercase tracking-widest text-xs hover:underline underline-offset-8">
                   Ajouter un premier produit
                 </button>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Feed Modal */}
      <AnimatePresence>
        {isFeedFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl">
              <div className="p-10 bg-primary text-white flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight">Stock Aliment</h3>
                  <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">Nouvel arrivage</p>
                </div>
                <button onClick={() => setIsFeedFormOpen(false)}><Plus className="rotate-45" size={28} /></button>
              </div>
              <form onSubmit={handleFeedSubmit} className="p-10 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Catégorie</label>
                  <select 
                    className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold"
                    value={feedFormData.category}
                    onChange={e => setFeedFormData({...feedFormData, category: e.target.value as FeedCategory})}
                  >
                    <option value="Reproduction">Reproduction</option>
                    <option value="Engraissement">Engraissement</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Quantité (kg)</label>
                    <input type="number" className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" value={feedFormData.quantityAvailable} onChange={e => setFeedFormData({...feedFormData, quantityAvailable: parseFloat(e.target.value)})} required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Conso. / Jour (kg)</label>
                    <input type="number" className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" value={feedFormData.consumptionPerDay} onChange={e => setFeedFormData({...feedFormData, consumptionPerDay: parseFloat(e.target.value)})} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Fournisseur</label>
                  <input 
                    type="text" 
                    className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" 
                    value={feedFormData.supplier} 
                    onChange={e => setFeedFormData({...feedFormData, supplier: e.target.value})} 
                    placeholder="Ex: Provendier City..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Source</label>
                  <select 
                    className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold"
                    value={feedFormData.source}
                    onChange={e => setFeedFormData({...feedFormData, source: e.target.value as StockSource})}
                  >
                    <option value="Acheter">Acheter</option>
                    <option value="Fabriquer">Fabriquer</option>
                  </select>
                </div>
                <div className="flex gap-4 pt-6">
                   <button type="button" onClick={() => setIsFeedFormOpen(false)} className="flex-1 py-5 rounded-[20px] font-black uppercase tracking-widest text-xs bg-gray-50 text-gray-400">Annuler</button>
                   <button type="submit" className="flex-[2] btn-primary py-5 rounded-[20px] shadow-xl shadow-primary/20 text-xs uppercase tracking-[0.2em]">Enregistrer</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Med Modal */}
      <AnimatePresence>
        {isMedFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl">
              <div className="p-10 bg-blue-600 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight">Vétérinaire</h3>
                  <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">Gérer le stock</p>
                </div>
                <button onClick={() => setIsMedFormOpen(false)}><Plus className="rotate-45" size={28} /></button>
              </div>
              <form onSubmit={handleMedSubmit} className="p-10 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Nom du Produit</label>
                  <input type="text" className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" value={medFormData.name} onChange={e => setMedFormData({...medFormData, name: e.target.value})} required placeholder="Ex: Vaccin VHD, Ivermectine..." />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Quantité Ajoutée</label>
                    <input type="number" className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" value={medFormData.quantityAvailable} onChange={e => setMedFormData({...medFormData, quantityAvailable: parseFloat(e.target.value)})} required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Unité</label>
                    <input type="text" className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" value={medFormData.unit} onChange={e => setMedFormData({...medFormData, unit: e.target.value})} required placeholder="Ex: Flacons" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Date d'Achat</label>
                    <input type="date" className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" value={medFormData.purchaseDate} onChange={e => setMedFormData({...medFormData, purchaseDate: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Date d'Expiration</label>
                    <input type="date" className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" value={medFormData.expiryDate} onChange={e => setMedFormData({...medFormData, expiryDate: e.target.value})} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Fournisseur</label>
                  <input 
                    type="text" 
                    className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold" 
                    value={medFormData.supplier} 
                    onChange={e => setMedFormData({...medFormData, supplier: e.target.value})} 
                    placeholder="Ex: Pharmacie Vétérinaire..."
                  />
                </div>
                <div className="flex gap-4 pt-6">
                   <button type="button" onClick={() => setIsMedFormOpen(false)} className="flex-1 py-5 rounded-[20px] font-black uppercase tracking-widest text-xs bg-gray-50 text-gray-400">Annuler</button>
                  <button type="submit" className="flex-[2] btn-primary py-5 rounded-[20px] shadow-xl shadow-primary/20 text-xs uppercase tracking-[0.2em]">
                    Enregistrer
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
