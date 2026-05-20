import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { 
  History, 
  Search, 
  Download,
  Calendar,
  User,
  Activity,
  Trash2,
  CheckCircle,
  XCircle,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { AuditLog, DeletionRequest } from '../types';

export default function AuditSystem() {
  const [activeSubTab, setActiveSubTab] = useState<'logs' | 'deletions'>('logs');
  const [searchTerm, setSearchTerm] = useState('');
  
  const logs = useLiveQuery(() => 
    db.auditLogs.orderBy('timestamp').reverse().toArray()
  ) || [];

  const deletionRequests = useLiveQuery(() => 
    db.deletionRequests.orderBy('timestamp').reverse().toArray()
  ) || [];

  const filteredLogs = logs.filter(log => 
    log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.entity.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.action.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleApproveDeletion = async (request: DeletionRequest) => {
    try {
      // Perform the actual deletion based on entity type
      const table = (db as any)[request.entity.toLowerCase() + 's'] || (db as any)[request.entity.toLowerCase()];
      if (table) {
        await table.delete(request.entityId);
      }
      
      // Update request status
      await db.deletionRequests.update(request.id!, { status: 'Approved' });
      
      // Log the action
      await db.auditLogs.add({
        userId: 'owner',
        userName: 'Propriétaire',
        action: 'DELETE',
        entity: request.entity,
        entityId: request.entityId,
        details: `Validation suppression: ${request.entityLabel} (par ${request.requestedByName})`,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Erreur lors de l'approbation:", error);
    }
  };

  const handleRejectDeletion = async (request: DeletionRequest) => {
    await db.deletionRequests.update(request.id!, { status: 'Rejected' });
  };

  const generateDailyReport = () => {
    const today = new Date().toISOString().split('T')[0];
    const dailyLogs = logs.filter(l => l.timestamp.startsWith(today));
    
    let report = `RAPPORT D'ACTIVITÉ QUOTIDIEN - ${new Date().toLocaleDateString()}\n`;
    report += `==================================================\n\n`;
    
    dailyLogs.forEach(log => {
      report += `[${new Date(log.timestamp).toLocaleTimeString()}] ${log.userName} a effectué ${log.action} sur ${log.entity} (${log.details})\n`;
    });

    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rapport_lapinix_${today}.txt`;
    link.click();
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row justify-between items-center bg-white p-8 rounded-[32px] shadow-sm border border-gray-100 gap-4">
        <div>
          <h3 className="font-extrabold text-2xl mb-1 text-text">Traçabilité & Contrôle</h3>
          <p className="text-gray-400 text-sm font-medium">Historique des actions et gestion des suppressions</p>
        </div>
        <div className="flex gap-4">
           <button 
             onClick={generateDailyReport}
             className="btn-secondary"
           >
             <Download size={18} />
             <span className="uppercase tracking-widest text-xs">Rapport du Jour</span>
           </button>
        </div>
      </div>

      <div className="flex bg-white p-2 rounded-2xl w-fit shadow-sm border border-gray-50 self-center mx-auto">
        <button 
          onClick={() => setActiveSubTab('logs')}
          className={cn(
            "px-8 py-3 rounded-xl text-sm font-black uppercase tracking-widest transition-all",
            activeSubTab === 'logs' ? "bg-primary text-white shadow-lg" : "text-gray-400 hover:text-primary"
          )}
        >
          Journaux d'activités
        </button>
        <button 
          onClick={() => setActiveSubTab('deletions')}
          className={cn(
            "px-8 py-3 rounded-xl text-sm font-black uppercase tracking-widest transition-all relative",
            activeSubTab === 'deletions' ? "bg-primary text-white shadow-lg" : "text-gray-400 hover:text-primary"
          )}
        >
          Demandes de suppression
          {deletionRequests.filter(r => r.status === 'Pending').length > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-[10px] flex items-center justify-center border-2 border-white text-white">
              {deletionRequests.filter(r => r.status === 'Pending').length}
            </span>
          )}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeSubTab === 'logs' ? (
          <motion.div 
            key="logs"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div className="relative max-w-md">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300" size={20} />
              <input 
                type="text"
                placeholder="Rechercher une action, un utilisateur..."
                className="w-full pl-14 pr-6 py-4 rounded-2xl bg-white border-none shadow-sm font-bold outline-none focus:ring-2 focus:ring-primary/20"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="bg-white rounded-[32px] shadow-xl shadow-black/5 overflow-hidden border border-gray-50">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50/50">
                      <th className="px-8 py-5 text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] italic">Horodatage</th>
                      <th className="px-8 py-5 text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] italic">Utilisateur</th>
                      <th className="px-8 py-5 text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] italic">Action</th>
                      <th className="px-8 py-5 text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] italic">Entité</th>
                      <th className="px-8 py-5 text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] italic">Détails</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredLogs.map(log => (
                      <tr key={log.id} className="hover:bg-bg/40 transition-colors">
                        <td className="px-8 py-5">
                          <div className="flex flex-col">
                            <span className="font-bold text-gray-700">{new Date(log.timestamp).toLocaleDateString()}</span>
                            <span className="text-[10px] font-bold text-gray-400 font-mono italic">{new Date(log.timestamp).toLocaleTimeString()}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                              <User size={14} />
                            </div>
                            <span className="font-black text-text tracking-tight">{log.userName}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <span className={cn(
                            "status-badge scale-90",
                            log.action === 'CREATE' ? "status-badge-cool" :
                            log.action === 'UPDATE' ? "status-badge-warm" : "bg-red-100 text-red-600"
                          )}>
                            {log.action}
                          </span>
                        </td>
                        <td className="px-8 py-5 font-bold text-gray-500 uppercase text-[11px] tracking-widest">{log.entity}</td>
                        <td className="px-8 py-5 text-sm font-medium text-gray-600">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="deletions"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {deletionRequests.length === 0 && (
              <div className="col-span-full py-20 text-center flex flex-col items-center gap-4 opacity-30">
                <History size={100} />
                <p className="font-black uppercase tracking-widest text-sm">Aucune demande en attente</p>
              </div>
            )}
            {deletionRequests.map(req => (
              <div key={req.id} className="card p-8 border-none shadow-xl shadow-black/5 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-6">
                    <div className={cn(
                      "p-4 rounded-2xl",
                      req.status === 'Pending' ? "bg-orange-100 text-orange-600" :
                      req.status === 'Approved' ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                    )}>
                      <Trash2 size={24} />
                    </div>
                    <span className="text-[10px] font-black text-gray-300 font-mono italic">
                      ID: {req.entityId}
                    </span>
                  </div>

                  <h4 className="font-black text-xl text-text mb-2">{req.entityLabel}</h4>
                  <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-6 italic">Type: {req.entity}</p>

                  <div className="space-y-4 mb-8">
                     <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-400 font-bold">Demandé par</span>
                        <span className="font-black text-primary italic">{req.requestedByName}</span>
                     </div>
                     <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-400 font-bold">Statut</span>
                        <span className={cn(
                          "font-black uppercase tracking-widest text-[10px]",
                          req.status === 'Pending' ? "text-orange-500" :
                          req.status === 'Approved' ? "text-green-500" : "text-red-500"
                        )}>{req.status}</span>
                     </div>
                  </div>
                </div>

                {req.status === 'Pending' ? (
                  <div className="flex gap-3">
                    <button 
                      onClick={() => handleRejectDeletion(req)}
                      className="flex-1 py-4 bg-gray-100 rounded-2xl text-gray-400 hover:bg-red-50 hover:text-red-500 transition-all flex items-center justify-center"
                    >
                      <XCircle size={20} />
                    </button>
                    <button 
                      onClick={() => handleApproveDeletion(req)}
                      className="flex-[2] btn-primary py-4 rounded-2xl shadow-lg shadow-primary/20"
                    >
                      <CheckCircle size={18} className="mr-2" />
                      Approuver
                    </button>
                  </div>
                ) : (
                  <div className="p-4 bg-bg rounded-2xl text-center text-[10px] font-black uppercase tracking-widest text-gray-300">
                    Action traitée le {new Date(req.timestamp).toLocaleDateString()}
                  </div>
                )}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
