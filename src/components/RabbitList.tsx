import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Search, 
  Filter, 
  Plus, 
  MoreVertical, 
  Tag, 
  Calendar, 
  Dna,
  Weight,
  ChevronRight,
  Eye,
  Edit2,
  Trash2,
  ArrowUpDown,
  ShoppingCart
} from 'lucide-react';
import { db } from '../db/db';
import type { Rabbit, RabbitStatus } from '../types';
import { cn, formatDate } from '../lib/utils';
import RabbitForm from './RabbitForm';
import SellModal from './SellModal';
import { motion, AnimatePresence } from 'motion/react';
import { logger } from '../services/auditService';

interface RabbitListProps {
  initialAction?: 'open-form';
  initialFilter?: string | null;
  onActionHandled?: () => void;
}

export default function RabbitList({ initialAction, initialFilter, onActionHandled }: RabbitListProps) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingRabbit, setEditingRabbit] = useState<Rabbit | null>(null);
  const [sellingRabbit, setSellingRabbit] = useState<Rabbit | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sexFilter, setSexFilter] = useState<string>('All');

  React.useEffect(() => {
    if (initialAction === 'open-form') {
      setIsFormOpen(true);
      onActionHandled?.();
    }
    
    if (initialFilter) {
      if (initialFilter === 'Female' || initialFilter === 'Male') {
        setSexFilter(initialFilter);
        setStatusFilter('All');
      } else if (initialFilter === 'ReadyToSell') {
        setStatusFilter('Fattening');
        setSexFilter('All');
      }
      onActionHandled?.();
    }
  }, [initialAction, initialFilter, onActionHandled]);
  
  const profile = useLiveQuery(() => db.profile.toCollection().first());

  const rabbits = useLiveQuery(() => {
    let query = db.rabbits.toCollection();
    if (statusFilter !== 'All') {
      // @ts-ignore
      query = db.rabbits.where('status').equals(statusFilter);
    }
    return query.toArray();
  }, [statusFilter]);

  const filteredRabbits = rabbits?.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase()) || 
                          r.uniqueTag.toLowerCase().includes(search.toLowerCase());
    const matchesSex = sexFilter === 'All' || r.sex === sexFilter;
    const isAlive = r.status !== 'Dead' && r.status !== 'Sold';
    
    return matchesSearch && matchesSex && isAlive;
  }) || [];

  const handleDelete = async (rabbit: Rabbit) => {
    const profile = await db.profile.toCollection().first();
    const isOwner = profile?.isLoggedIn;

    if (confirm(`Êtes-vous sûr de vouloir supprimer le lapin ${rabbit.name} (#${rabbit.uniqueTag}) ?`)) {
      if (isOwner) {
        await db.rabbits.delete(rabbit.id!);
        await logger.log('DELETE', 'Rabbit', `Suppression directe par proprio: ${rabbit.name}`, rabbit.id);
      } else {
        await logger.requestDeletion('Rabbit', rabbit.id!, `${rabbit.name} (#${rabbit.uniqueTag})`);
        alert("Demande de suppression envoyée au propriétaire pour validation.");
      }
    }
  };

  const statuses: {label: string, value: string}[] = [
    { label: 'Tous', value: 'All' },
    { label: 'Allaitement', value: 'Nursing' },
    { label: 'Croissance', value: 'Growth' },
    { label: 'Reproduction', value: 'Reproduction' },
    { label: 'Vente', value: 'Fattening' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Actions */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
            <div className="relative w-full md:w-80 group">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-primary/40 group-focus-within:text-primary transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Rechercher..."
                className="w-full pl-14 pr-6 py-3 rounded-[18px] bg-white border-2 border-transparent shadow-sm focus:border-primary/20 outline-none transition-all font-medium text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-gray-100 h-fit">
              <button 
                onClick={() => setSexFilter('All')} 
                className={cn("px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest", sexFilter === 'All' ? "bg-gray-100" : "text-gray-400")}
              >Tous</button>
              <button 
                onClick={() => setSexFilter('Male')} 
                className={cn("px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest", sexFilter === 'Male' ? "bg-blue-100 text-blue-600" : "text-gray-400")}
              >Mâles</button>
              <button 
                onClick={() => setSexFilter('Female')} 
                className={cn("px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest", sexFilter === 'Female' ? "bg-pink-100 text-pink-600" : "text-gray-400")}
              >Femelles</button>
            </div>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex bg-white p-1.5 rounded-[20px] shadow-sm border border-gray-100">
            {statuses.map((s) => (
              <button
                key={s.value}
                onClick={() => setStatusFilter(s.value)}
                className={cn(
                  "px-5 py-2 rounded-2xl text-xs font-extrabold uppercase tracking-wider transition-all",
                  statusFilter === s.value ? "bg-primary text-white shadow-md shadow-primary/20" : "text-gray-400 hover:text-primary"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
          <button 
            onClick={() => setIsFormOpen(true)}
            className="btn-primary"
          >
            <Plus size={20} strokeWidth={3} />
            <span className="hidden md:inline uppercase tracking-widest text-xs">Nouveau</span>
          </button>
        </div>
      </div>

      {/* List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        <AnimatePresence>
          {filteredRabbits.map((rabbit) => (
            <motion.div
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={rabbit.id}
              className="card group hover:shadow-2xl hover:shadow-black/5 transition-all p-0 overflow-hidden border-none"
            >
              <div className="p-8">
                <div className="flex justify-between items-start mb-8">
                  <div className="flex items-center gap-5">
                    <div className="w-16 h-16 bg-bg rounded-[20px] flex items-center justify-center overflow-hidden border-2 border-gray-50 group-hover:border-primary/10 transition-colors">
                      {rabbit.image ? (
                        <img src={rabbit.image} alt={rabbit.name} className="w-full h-full object-cover" />
                      ) : (
                        <Tag className="text-primary opacity-20" size={28} />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-extrabold text-xl text-text tracking-tight">{rabbit.name}</h3>
                      </div>
                      <div className="flex items-center gap-2">
                         <span className="text-xs font-mono font-bold text-gray-400 uppercase tracking-tighter">#{rabbit.uniqueTag}</span>
                         <span className={cn(
                            "status-badge",
                            rabbit.sex === 'Male' ? "bg-blue-50 text-blue-600" : "bg-pink-50 text-pink-600"
                          )}>
                            {rabbit.sex === 'Male' ? 'Mâle' : 'Femelle'}
                          </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="bg-bg p-4 rounded-2xl flex items-center gap-4 group-hover:bg-primary/5 transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-secondary shadow-sm">
                      <Weight size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Poids</p>
                      <p className="font-extrabold text-text">{rabbit.weight} kg</p>
                    </div>
                  </div>
                  <div className="bg-bg p-4 rounded-2xl flex items-center gap-4 group-hover:bg-secondary/5 transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-primary shadow-sm">
                      <Calendar size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Âge</p>
                      <p className="font-extrabold text-text">
                        {Math.floor((new Date().getTime() - new Date(rabbit.birthDate).getTime()) / (1000 * 60 * 60 * 24))} j
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-gray-100/50">
                  <span className={cn(
                    "status-badge",
                    rabbit.status === 'Reproduction' ? "status-badge-cool" :
                    rabbit.status === 'Growth' ? "bg-orange-50 text-orange-700" : "status-badge-warm"
                  )}>
                    {rabbit.status}
                  </span>
                  <div className="flex items-center gap-2">
                    {rabbit.status === 'Fattening' && (
                      <button 
                        onClick={() => setSellingRabbit(rabbit)}
                        className="px-4 h-10 flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-600 font-extrabold text-[10px] text-emerald-700 hover:text-white rounded-xl transition-all shadow-sm hover:shadow-md uppercase tracking-wider"
                        title="Vendre ce lapin"
                      >
                        <ShoppingCart size={14} />
                        Vendre
                      </button>
                    )}
                    <button 
                      onClick={() => {
                        setEditingRabbit(rabbit);
                        setIsFormOpen(true);
                      }}
                      className="w-10 h-10 flex items-center justify-center hover:bg-primary hover:text-white rounded-xl text-gray-400 transition-all shadow-sm hover:shadow-md"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(rabbit)}
                      className="w-10 h-10 flex items-center justify-center hover:bg-red-500 hover:text-white rounded-xl text-gray-400 transition-all shadow-sm hover:shadow-md"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {isFormOpen && (
          <RabbitForm 
            onClose={() => {
              setIsFormOpen(false);
              setEditingRabbit(null);
            }} 
            editingRabbit={editingRabbit}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sellingRabbit && (
          <SellModal 
            rabbit={sellingRabbit}
            onClose={() => setSellingRabbit(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
