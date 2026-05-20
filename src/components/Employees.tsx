import React, { useState, useEffect } from 'react';
import { db } from '../db/db';
import { Employee, ContractType } from '../types';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Users, 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  Shield, 
  ShieldOff, 
  UserPlus,
  Calendar,
  Briefcase,
  FileText,
  Smartphone,
  Wallet
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { logger } from '../services/auditService';

export function Employees() {
  const employees = useLiveQuery(() => db.employees.toArray()) || [];
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  const [formData, setFormData] = useState<Partial<Employee>>({
    employeeId: '',
    firstName: '',
    lastName: '',
    phone: '',
    salary: 0,
    birthDate: '',
    hireDate: '',
    contractType: 'CDD',
    duration: '',
    position: '',
    isAdmin: false
  });

  useEffect(() => {
    if (editingEmployee) {
      setFormData(editingEmployee);
      setIsFormOpen(true);
    } else {
      setFormData({
        employeeId: '',
        firstName: '',
        lastName: '',
        phone: '',
        salary: 0,
        birthDate: '',
        hireDate: '',
        contractType: 'CDD',
        duration: '',
        position: '',
        isAdmin: false
      });
    }
  }, [editingEmployee]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingEmployee?.id) {
         await db.employees.update(editingEmployee.id, formData);
         await logger.log('UPDATE', 'Employee', `Modification employé: ${formData.firstName} ${formData.lastName}`, editingEmployee.id);
      } else {
         const id = await db.employees.add(formData as Employee);
         await logger.log('CREATE', 'Employee', `Ajout employé: ${formData.firstName} ${formData.lastName}`, id);
      }
      setIsFormOpen(false);
      setEditingEmployee(null);
    } catch (error) {
      console.error("Error saving employee:", error);
    }
  };

  const handleDelete = async (emp: Employee) => {
    const profile = await db.profile.toCollection().first();
    const isOwner = profile?.isLoggedIn;

    if (confirm(`Voulez-vous vraiment supprimer l'employé ${emp.firstName} ${emp.lastName} ?`)) {
      if (isOwner) {
        await db.employees.delete(emp.id!);
        await logger.log('DELETE', 'Employee', `Suppression directe employé par proprio: ${emp.firstName} ${emp.lastName}`, emp.id);
      } else {
        await logger.requestDeletion('Employee', emp.id!, `${emp.firstName} ${emp.lastName}`);
        alert("Demande de suppression envoyée au propriétaire.");
      }
    }
  };

  const filteredEmployees = employees.filter(emp => 
    `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-8 rounded-[32px] shadow-sm border border-gray-100 gap-4">
        <div>
          <h3 className="font-extrabold text-2xl mb-1 text-text">Gestion du Personnel</h3>
          <p className="text-gray-400 text-sm font-medium">Suivez vos collaborateurs et gérez les accès</p>
        </div>
        <button 
          onClick={() => {
            setEditingEmployee(null);
            setIsFormOpen(true);
          }}
          className="btn-primary"
        >
          <UserPlus size={22} strokeWidth={3} />
          <span className="uppercase tracking-widest text-xs">Nouvel Employé</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative group">
        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-primary/40 group-focus-within:text-primary transition-colors" size={18} />
        <input 
          type="text" 
          placeholder="Rechercher un employé (Nom ou ID)..."
          className="w-full pl-14 pr-6 py-4 rounded-[20px] bg-white border-2 border-transparent shadow-sm focus:border-primary/20 outline-none transition-all font-medium"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        <AnimatePresence>
          {filteredEmployees.map((emp) => (
            <motion.div
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              key={emp.id}
              className="card group border-none shadow-xl shadow-black/5 hover:shadow-2xl transition-all p-8 flex flex-col"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-bg rounded-2xl flex items-center justify-center overflow-hidden border-2 border-gray-50">
                    {emp.photo ? (
                      <img src={emp.photo} alt={emp.firstName} className="w-full h-full object-cover" />
                    ) : (
                      <Users className="text-primary opacity-20" size={32} />
                    )}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xl text-text tracking-tight">{emp.firstName} {emp.lastName}</h4>
                    <p className="text-xs font-mono font-bold text-primary italic">ID: {emp.employeeId}</p>
                  </div>
                </div>
                <div className={cn(
                  "p-2 rounded-xl h-fit",
                  emp.isAdmin ? "bg-accent/20 text-accent" : "bg-gray-100 text-gray-400"
                )}>
                  {emp.isAdmin ? <Shield size={20} /> : <ShieldOff size={20} />}
                </div>
              </div>

              <div className="space-y-4 flex-1">
                <div className="flex items-center gap-3 text-sm">
                  <Briefcase size={16} className="text-gray-400" />
                  <span className="font-bold text-gray-600">{emp.position}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Calendar size={16} className="text-gray-400" />
                  <span className="text-gray-500 italic">Embauché le: </span>
                  <span className="font-bold text-text">{new Date(emp.hireDate).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Smartphone size={16} className="text-gray-400" />
                  <span className="font-bold text-primary">{emp.phone}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Wallet size={16} className="text-gray-400" />
                  <span className="font-black text-secondary">{new Intl.NumberFormat('fr-BJ', { style: 'currency', currency: 'XOF' }).format(emp.salary)}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <FileText size={16} className="text-gray-400" />
                  <span className={cn(
                    "status-badge",
                    emp.contractType === 'CDI' ? "status-badge-cool" : "status-badge-warm"
                  )}>
                    {emp.contractType} {emp.duration && `(${emp.duration})`}
                  </span>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-100 flex items-center justify-end gap-3">
                <button 
                  onClick={() => setEditingEmployee(emp)}
                  className="w-10 h-10 flex items-center justify-center hover:bg-primary hover:text-white rounded-xl text-gray-400 transition-all shadow-sm"
                >
                  <Edit2 size={18} />
                </button>
                <button 
                  onClick={() => handleDelete(emp)}
                  className="w-10 h-10 flex items-center justify-center hover:bg-red-500 hover:text-white rounded-xl text-gray-400 transition-all shadow-sm"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Form Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="p-10 bg-primary text-white flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight">Fiche Employé</h3>
                  <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">
                    {editingEmployee ? "Modifier le profil" : "Enregistrer un nouveau collaborateur"}
                  </p>
                </div>
                <button onClick={() => setIsFormOpen(false)} className="p-3 hover:bg-white/10 rounded-2xl">
                  <Plus className="rotate-45" size={28} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-10 grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[70vh] overflow-y-auto scrollbar-hide">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">ID Employé</label>
                  <input 
                    type="text" 
                    className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold outline-none focus:ring-2 focus:ring-primary/20"
                    value={formData.employeeId}
                    onChange={e => setFormData({...formData, employeeId: e.target.value})}
                    required
                    placeholder="Ex: RBT-2023-001"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Poste / Fonction</label>
                  <input 
                    type="text" 
                    className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold outline-none focus:ring-2 focus:ring-primary/20"
                    value={formData.position}
                    onChange={e => setFormData({...formData, position: e.target.value})}
                    required
                    placeholder="Ex: Soigneur, Technicien..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Téléphone</label>
                  <input 
                    type="tel" 
                    className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold outline-none focus:ring-2 focus:ring-primary/20"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                    required
                    placeholder="Ex: +229 00000000"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Salaire Mensuel (FCFA)</label>
                  <input 
                    type="number" 
                    className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold outline-none focus:ring-2 focus:ring-primary/20"
                    value={formData.salary}
                    onChange={e => setFormData({...formData, salary: parseFloat(e.target.value)})}
                    required
                  />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Prénoms</label>
                   <input 
                      type="text" 
                      className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold outline-none focus:ring-2 focus:ring-primary/20"
                      value={formData.firstName}
                      onChange={e => setFormData({...formData, firstName: e.target.value})}
                      required
                   />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Nom de Famille</label>
                   <input 
                      type="text" 
                      className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold outline-none focus:ring-2 focus:ring-primary/20"
                      value={formData.lastName}
                      onChange={e => setFormData({...formData, lastName: e.target.value})}
                      required
                   />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Date de Naissance</label>
                   <input 
                      type="date" 
                      className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold outline-none focus:ring-2 focus:ring-primary/20"
                      value={formData.birthDate}
                      onChange={e => setFormData({...formData, birthDate: e.target.value})}
                      required
                   />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Date d'Embauche</label>
                   <input 
                      type="date" 
                      className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold outline-none focus:ring-2 focus:ring-primary/20"
                      value={formData.hireDate}
                      onChange={e => setFormData({...formData, hireDate: e.target.value})}
                      required
                   />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Type de Contrat</label>
                   <select 
                      className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold outline-none focus:ring-2 focus:ring-primary/20"
                      value={formData.contractType}
                      onChange={e => setFormData({...formData, contractType: e.target.value as ContractType})}
                      required
                   >
                      <option value="CDD">CDD</option>
                      <option value="CDI">CDI</option>
                      <option value="Stage">Stage</option>
                   </select>
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black text-primary/40 uppercase tracking-widest px-2 italic">Durée (si applicable)</label>
                   <input 
                      type="text" 
                      className="w-full px-6 py-4 rounded-2xl bg-bg border-none font-bold outline-none focus:ring-2 focus:ring-primary/20"
                      value={formData.duration}
                      onChange={e => setFormData({...formData, duration: e.target.value})}
                      placeholder="Ex: 6 mois"
                   />
                </div>
                
                <div className="md:col-span-2 p-6 rounded-2xl bg-bg flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "p-3 rounded-xl shadow-sm",
                      formData.isAdmin ? "bg-accent text-primary" : "bg-white text-gray-300"
                    )}>
                      <Shield size={24} />
                    </div>
                    <div>
                      <p className="font-extrabold text-primary">Accès Administrateur</p>
                      <p className="text-xs text-gray-400 font-bold">Permet l'accès complet à l'application</p>
                    </div>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setFormData({...formData, isAdmin: !formData.isAdmin})}
                    className={cn(
                      "w-16 h-9 rounded-full p-1 transition-all relative shadow-inner",
                      formData.isAdmin ? "bg-primary" : "bg-gray-300"
                    )}
                  >
                    <div className={cn(
                      "w-7 h-7 rounded-full bg-white shadow-md transition-all transform",
                      formData.isAdmin ? "translate-x-7" : "translate-x-0"
                    )} />
                  </button>
                </div>

                <div className="md:col-span-2 flex gap-4 pt-6">
                  <button 
                    type="button" 
                    onClick={() => setIsFormOpen(false)}
                    className="flex-1 py-5 rounded-[20px] font-black uppercase tracking-widest text-xs bg-gray-50 text-gray-400 hover:bg-gray-100 transition-colors"
                  >
                    Annuler
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] btn-primary py-5 rounded-[20px] shadow-xl shadow-primary/20 text-xs uppercase tracking-[0.2em]"
                  >
                    Enregistrer l'Employé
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
