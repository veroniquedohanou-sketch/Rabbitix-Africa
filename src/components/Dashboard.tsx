import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Users, 
  Heart, 
  ShoppingBag, 
  AlertCircle,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Plus,
  Venus,
  Mars
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ComposedChart,
  Area
} from 'recharts';
import { db } from '../db/db';
import { formatCurrency, cn } from '../lib/utils';
import { addDays } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  onNavigate?: (tab: string, action?: string, filter?: string, id?: number) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const rabbits = useLiveQuery(() => db.rabbits.toArray()) || [];
  const sales = useLiveQuery(() => db.sales.toArray()) || [];
  const expenses = useLiveQuery(() => db.expenses.toArray()) || [];
  const matings = useLiveQuery(() => db.matings.toArray()) || [];
  const feedStock = useLiveQuery(() => db.feedStock.toArray()) || [];
  const medStock = useLiveQuery(() => db.medStock.toArray()) || [];

  const totalRabbits = rabbits.filter(r => r.status !== 'Dead' && r.status !== 'Sold').length;
  const maleCount = rabbits.filter(r => r.sex === 'Male' && r.status !== 'Dead' && r.status !== 'Sold').length;
  const femaleCount = rabbits.filter(r => r.sex === 'Female' && r.status !== 'Dead' && r.status !== 'Sold').length;
  
  const pregnantFemales = matings.filter(m => m.result === 'Pending').length;
  const readyForSale = rabbits.filter(r => r.status === 'Fattening' || r.status === 'Selection').length;
  
  const totalSales = sales.reduce((acc, s) => acc + s.totalPrice, 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
  const netProfit = totalSales - totalExpenses;

  // Real data calculations
  const totalDeadRabbits = rabbits.filter(r => r.status === 'Dead').length;
  const kitsDead = matings.reduce((sum, m) => sum + (m.kitsDead || 0), 0);
  const totalMortality = totalDeadRabbits + kitsDead;

  const totalBirths = matings.reduce((sum, m) => sum + (m.kitsLive || 0) + (m.kitsDead || 0), 0);
  const readyToSell = rabbits.filter(r => r.status === 'Fattening' && r.healthStatus === 'Healthy').length;

  const completedMatings = matings.filter(m => m.result && m.result !== 'Pending');
  const successfulMatings = completedMatings.filter(m => m.result === 'Success').length;
  const reproductionSuccessRate = completedMatings.length > 0 
    ? (successfulMatings / completedMatings.length) * 100 
    : 0;

  const data = [
    { name: 'Jan', sales: 4000, expenses: 2400 },
    { name: 'Feb', sales: 3000, expenses: 1398 },
    { name: 'Mar', sales: 2000, expenses: 9800 },
    { name: 'Apr', sales: 2780, expenses: 3908 },
    { name: 'May', sales: 1890, expenses: 4800 },
    { name: 'Jun', sales: 2390, expenses: 3800 },
  ];

  const stats = [
    { 
      label: 'Cheptel Total', 
      value: totalRabbits, 
      icon: Users, 
      className: 'stat-card cursor-pointer',
      trend: 'Lapins actifs',
      trendUp: true,
      onClick: () => onNavigate?.('rabbits')
    },
    { 
      label: 'Naissances', 
      value: totalBirths, 
      icon: Heart, 
      className: 'stat-card cursor-pointer',
      trend: 'Total cumulé',
      trendUp: true,
      onClick: () => onNavigate?.('reproduction'),
      color: 'accent'
    },
    { 
      label: 'Femelles', 
      value: femaleCount, 
      icon: Venus, 
      className: 'stat-card cursor-pointer',
      trend: 'Productrices',
      trendUp: true,
      onClick: () => onNavigate?.('rabbits', undefined, 'Female'),
      color: 'pink'
    },
    { 
      label: 'Mâles', 
      value: maleCount, 
      icon: Mars, 
      className: 'stat-card cursor-pointer',
      trend: 'Reproducteurs',
      trendUp: true,
      onClick: () => onNavigate?.('rabbits', undefined, 'Male'),
      color: 'blue'
    },
    { 
      label: 'Prêts Vente', 
      value: readyToSell, 
      icon: ShoppingBag, 
      className: 'stat-card-secondary cursor-pointer',
      trend: 'Disponibles',
      trendUp: true,
      onClick: () => onNavigate?.('rabbits', undefined, 'ReadyToSell')
    },
    { 
      label: 'Performance', 
      value: `${reproductionSuccessRate.toFixed(1)}%`, 
      icon: TrendingUp, 
      className: 'stat-card',
      trend: reproductionSuccessRate > 80 ? 'Excellent' : 'A améliorer',
      trendUp: reproductionSuccessRate > 80 
    },
    { 
      label: 'Profit Net', 
      value: formatCurrency(netProfit), 
      icon: TrendingUp, 
      className: 'stat-card-secondary font-black',
      trend: netProfit >= 0 ? '+ Gain' : '- Perte',
      trendUp: netProfit >= 0 
    },
  ];

  const birthAlerts = matings.filter(m => m.result === 'Pending' && m.palpationDone && m.nestAdded && new Date(m.expectedBirthDate) <= new Date());
  const palpationAlerts = matings.filter(m => m.result === 'Pending' && !m.palpationDone && new Date(m.expectedPalpationDate) <= new Date());
  const nestAlerts = matings.filter(m => m.result === 'Pending' && m.palpationDone && !m.nestAdded && addDays(new Date(m.expectedBirthDate), -3) <= new Date());

  const reproductionAlerts = [
    ...palpationAlerts.map(m => ({ 
      title: 'Palpation requise', 
      desc: `Lapine: ${rabbits.find(r => r.id === m.femaleId)?.name}`, 
      type: 'warning',
      action: 'palpation',
      id: m.id,
      tab: 'reproduction'
    })),
    ...nestAlerts.map(m => ({ 
      title: 'Ajout de nid requis', 
      desc: `Lapine: ${rabbits.find(r => r.id === m.femaleId)?.name}`, 
      type: 'info',
      action: 'nest',
      id: m.id,
      tab: 'reproduction'
    })),
    ...birthAlerts.map(m => ({ 
      title: 'Mise-bas attendue', 
      desc: `Lapine: ${rabbits.find(r => r.id === m.femaleId)?.name}`, 
      type: 'error',
      action: 'open-birth',
      id: m.id,
      tab: 'reproduction'
    }))
  ];

  const lowFeedAlerts = feedStock.filter(f => f.quantityAvailable <= 10).map(f => ({
    title: `Aliment ${f.category} épuisé bientôt`,
    desc: `${f.quantityAvailable.toFixed(1)}kg restants - Date estimée: ${new Date(f.probableEndDate).toLocaleDateString()}`,
    type: 'error',
    action: undefined,
    id: f.id,
    tab: 'inventory'
  }));

  const lowMedAlerts = medStock.filter(m => m.quantityAvailable <= 2).map(m => ({
    title: `Médicament Bas: ${m.name}`,
    desc: `${m.quantityAvailable} ${m.unit} restants`,
    type: 'warning',
    action: undefined,
    id: m.id,
    tab: 'inventory'
  }));

  const expiredMedAlerts = medStock.filter(m => new Date(m.expiryDate) < new Date()).map(m => ({
    title: `Médicament Expiré: ${m.name}`,
    desc: `Expiré le ${new Date(m.expiryDate).toLocaleDateString()}`,
    type: 'error',
    action: undefined,
    id: m.id,
    tab: 'inventory'
  }));

  const allAlerts: any[] = [...reproductionAlerts, ...lowFeedAlerts, ...lowMedAlerts, ...expiredMedAlerts];

  return (
    <div className="space-y-10 pb-16">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter mb-2">
            Vue d'ensemble
          </h1>
          <p className="text-gray-500 font-medium italic flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            Performance de votre élevage en temps réel
          </p>
        </div>
        <div className="flex gap-3">
           <button 
             onClick={() => onNavigate?.('inventory')}
             className="px-6 py-3 rounded-2xl bg-white border border-gray-100 text-xs font-black uppercase tracking-widest text-gray-500 hover:bg-gray-50 transition-all flex items-center gap-2"
           >
             <ShoppingBag size={16} />
             Stocks Bas ({lowFeedAlerts.length + lowMedAlerts.length})
           </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {stats.map((stat: any, i) => (
          <motion.div 
            whileHover={{ y: -5 }}
            key={i} 
            className={cn(
              stat.className,
              "card p-10 relative overflow-hidden group",
              "hover:border-primary/20"
            )}
            onClick={stat.onClick}
          >
            <div className={cn(
              "p-4 rounded-3xl w-fit mb-8 shadow-sm group-hover:scale-110 transition-transform",
              stat.color === 'pink' ? "bg-pink-50 text-pink-500" :
              stat.color === 'blue' ? "bg-blue-50 text-blue-500" :
              stat.color === 'accent' ? "bg-emerald-50 text-emerald-600" :
              stat.className.includes('secondary') ? "bg-orange-50 text-orange-600" : "bg-green-50 text-green-600"
            )}>
              <stat.icon size={24} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-1">{stat.label}</p>
              <h3 className="font-display text-4xl font-black tracking-tighter text-text leading-none">{stat.value}</h3>
              <div className="mt-4 flex items-center gap-2">
                <span className={cn(
                  "px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest",
                  stat.trendUp ? "bg-green-100 text-green-600" : "bg-red-50 text-red-600"
                )}>
                  {stat.trend}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-10">
          <div className="card !p-12">
            <div className="flex items-center justify-between mb-12">
              <div>
                <h3 className="font-display text-2xl font-black tracking-tight mb-1 italic">Rapport de Trésorerie</h3>
                <p className="text-gray-400 text-xs font-bold font-sans">Ventes vs Dépenses (6 derniers mois)</p>
              </div>
              <div className="flex items-center gap-6 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary ring-4 ring-primary/10"></span> Ventes
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-secondary ring-4 ring-secondary/10"></span> Dépenses
                </div>
              </div>
            </div>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1B5E20" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#1B5E20" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 11, fontWeight: 700}} />
                  <YAxis hide />
                  <Tooltip 
                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', padding: '16px' }}
                  />
                  <Area type="monotone" dataKey="sales" stroke="#1B5E20" fillOpacity={1} fill="url(#colorSales)" strokeWidth={4} />
                  <Bar dataKey="expenses" fill="#E65100" radius={[12, 12, 0, 0]} barSize={32} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
             <div className="card !bg-primary text-white overflow-hidden relative !border-none p-10 group">
                <div className="relative z-10">
                  <div className="bg-white/20 backdrop-blur-md w-12 h-12 rounded-2xl flex items-center justify-center mb-10 group-hover:scale-110 transition-transform">
                    <Calendar size={24} className="text-accent" />
                  </div>
                  <p className="text-white/60 font-black uppercase tracking-[0.2em] text-[10px] mb-2">Prochaine vente prévue</p>
                  <h4 className="text-3xl font-black tracking-tight mb-2">Samedi 14 Oct.</h4>
                  <p className="text-sm font-medium opacity-80">Lot de 24 lapins confirmés pour livraison</p>
                </div>
                <div className="absolute -bottom-16 -right-16 opacity-5 group-hover:opacity-10 transition-opacity">
                  <ShoppingBag size={240} />
                </div>
             </div>
             <div className="card flex flex-col justify-center !p-10">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                    <TrendingUp size={28} />
                  </div>
                  <div>
                    <h4 className="text-gray-400 font-black text-[10px] uppercase tracking-[0.2em] mb-1">Indice de Santé</h4>
                    <div className="text-3xl font-black tracking-tight leading-none text-text">98.5%</div>
                  </div>
                </div>
                <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full w-[98.5%] transition-all duration-1000"></div>
                </div>
                <div className="mt-4 flex justify-between items-center">
                  <p className="text-xs font-bold text-gray-400 italic">Objectif: 95% minimum</p>
                  <span className="text-emerald-600 text-xs font-black">+1.2%</span>
                </div>
             </div>
          </div>
        </div>

        {/* Alerts & Recent */}
        <div className="space-y-8">
          <div className="card !p-10">
            <div className="flex items-center justify-between mb-10">
              <h3 className="font-black text-xl tracking-tight leading-none">Alertes</h3>
              <div className="w-8 h-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center text-xs font-black">
                {allAlerts.length}
              </div>
            </div>
            <div className="space-y-4">
              {allAlerts.length > 0 ? allAlerts.map((alert, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={i} 
                  className={cn(
                    "p-6 rounded-[24px] border cursor-pointer hover:scale-[1.02] transition-all",
                    alert.type === 'error' ? "bg-red-50/50 border-red-100/50" : 
                    alert.type === 'warning' ? "bg-amber-50/50 border-amber-100/50" : "bg-bg border-gray-100"
                  )} 
                  onClick={() => onNavigate?.(alert.tab, alert.action, undefined, alert.id)}
                >
                  <div className="flex gap-4">
                    <div className={cn(
                      "p-3 rounded-2xl h-fit shadow-sm",
                      alert.type === 'info' ? "bg-blue-100 text-blue-600" : 
                      alert.type === 'warning' ? "bg-amber-100 text-amber-600" : "bg-red-100 text-red-600"
                    )}>
                      <AlertCircle size={20} strokeWidth={3} />
                    </div>
                    <div>
                      <h5 className={cn(
                        "font-black text-sm mb-1 uppercase tracking-tight",
                        alert.type === 'error' ? "text-red-900" :
                        alert.type === 'warning' ? "text-amber-900" : "text-gray-900"
                      )}>{alert.title}</h5>
                      <p className={cn(
                        "text-xs font-bold leading-relaxed opacity-70",
                        alert.type === 'error' ? "text-red-800" :
                        alert.type === 'warning' ? "text-amber-800" : "text-gray-500"
                      )}>{alert.desc}</p>
                    </div>
                  </div>
                </motion.div>
              )) : (
                <div className="text-center py-12 text-gray-400 text-xs font-black uppercase tracking-widest bg-bg rounded-[32px] border-2 border-dashed border-gray-100">
                   Tout est en ordre
                </div>
              )}
            </div>
          </div>

          <div className="card !p-10 !bg-gray-900 text-white !border-none">
            <h3 className="font-black text-xs uppercase tracking-[0.2em] opacity-40 mb-8">Actions Express</h3>
            <div className="grid grid-cols-1 gap-4">
              <button 
                onClick={() => onNavigate?.('rabbits', 'new-rabbit')}
                className="w-full bg-white/10 hover:bg-white/20 text-white p-6 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-between group transition-all"
              >
                <div className="flex items-center gap-4">
                  <Plus size={20} strokeWidth={3} className="text-primary" />
                  <span>Nouveau Lapin</span>
                </div>
                <ArrowUpRight size={18} className="opacity-0 group-hover:opacity-100 transition-all" />
              </button>

              <button 
                onClick={() => onNavigate?.('reproduction', 'new-mating')}
                className="w-full bg-white/10 hover:bg-white/20 text-white p-6 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-between group transition-all"
              >
                <div className="flex items-center gap-4">
                  <Heart size={20} strokeWidth={3} className="text-pink-500" />
                  <span>Nouvelle Saillie</span>
                </div>
                <ArrowUpRight size={18} className="opacity-0 group-hover:opacity-100 transition-all" />
              </button>

              <button 
                onClick={() => onNavigate?.('finance', 'new-sale')}
                className="w-full bg-white/10 hover:bg-white/20 text-white p-6 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-between group transition-all"
              >
                <div className="flex items-center gap-4">
                  <ShoppingBag size={20} strokeWidth={3} className="text-secondary" />
                  <span>Vendre Lapins</span>
                </div>
                <ArrowUpRight size={18} className="opacity-0 group-hover:opacity-100 transition-all" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
