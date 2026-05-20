import React, { useState } from 'react';
import { Rabbit as RabbitIcon, Smartphone, Lock, User as UserIcon, Store } from 'lucide-react';
import { db } from '../db/db';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface AuthProps {
  onLogin: () => void;
}

export default function Auth({ onLogin }: AuthProps) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [isEmployee, setIsEmployee] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    farmName: '',
    idOrPhone: '',
    password: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (isRegistering) {
        await db.profile.add({
          name: formData.name,
          farmName: formData.farmName,
          phone: formData.idOrPhone,
          password: formData.password,
          isLoggedIn: true
        });
        setLoginSuccess(true);
        setTimeout(onLogin, 1000);
      } else {
        if (isEmployee) {
          // Employee logic: Check employeeId and birthDate
          const employee = await db.employees.where('employeeId').equals(formData.idOrPhone).first();
          if (employee) {
            if (!employee.isAdmin) {
              alert("Accès refusé. Seuls les administrateurs ont accès à l'application.");
              setIsLoading(false);
              return;
            }
            
            if (employee.birthDate !== formData.password) {
              alert('Date de naissance incorrecte.');
              setIsLoading(false);
              return;
            }

            // Logout others
            const allProfiles = await db.profile.toArray();
            for (const p of allProfiles) {
              await db.profile.update(p.id!, { isLoggedIn: false });
            }

            const farmName = allProfiles.length > 0 ? allProfiles[0].farmName : "Ferme de Rabbitix";
            const existingSession = await db.profile.where('phone').equals(employee.employeeId).first();
            
            if (existingSession) {
              await db.profile.update(existingSession.id!, { 
                isLoggedIn: true,
                name: `${employee.firstName} ${employee.lastName}`,
                farmName
              });
            } else {
              await db.profile.add({
                name: `${employee.firstName} ${employee.lastName}`,
                farmName: farmName,
                phone: employee.employeeId,
                isLoggedIn: true
              });
            }

            setLoginSuccess(true);
            setTimeout(onLogin, 1000);
          } else {
            alert('ID Employé incorrect');
            setIsLoading(false);
          }
        } else {
          const user = await db.profile.where('phone').equals(formData.idOrPhone).first();
          if (user && user.password === formData.password) {
            const allProfiles = await db.profile.toArray();
            for (const p of allProfiles) {
              await db.profile.update(p.id!, { isLoggedIn: false });
            }
            
            await db.profile.update(user.id!, { isLoggedIn: true });
            setLoginSuccess(true);
            setTimeout(onLogin, 1000);
          } else {
            alert('Identifiants incorrects');
            setIsLoading(false);
          }
        }
      }
    } catch (err) {
      console.error(err);
      alert('Une erreur est survenue lors de la connexion.');
      setIsLoading(false);
    }
  };

  if (loginSuccess) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center p-6 text-text">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="w-24 h-24 bg-primary rounded-[32px] flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-primary/30">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", damping: 12 }}
            >
              <RabbitIcon className="text-white" size={48} />
            </motion.div>
          </div>
          <h2 className="font-display text-4xl font-black text-primary italic mb-2 tracking-tighter">Bienvenue !</h2>
          <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Ouverture de votre session...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-6 text-text">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-white rounded-[2.5rem] shadow-xl shadow-primary/5 p-10 border border-gray-50"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-primary/20">
            <RabbitIcon className="text-white" size={32} />
          </div>
          <h1 className="font-display text-4xl font-black text-primary mb-2 italic">Rabbitix Africa</h1>
          <p className="text-gray-400 text-center text-xs font-black uppercase tracking-[0.2em]">Cuniculture Professionnelle</p>
        </div>

        {!isRegistering && (
          <div className="flex bg-gray-50 p-1 rounded-2xl mb-8 border border-gray-100">
            <button 
              type="button"
              disabled={isLoading}
              onClick={() => setIsEmployee(false)}
              className={cn(
                "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                !isEmployee ? "bg-white shadow-sm text-primary" : "text-gray-400 hover:text-gray-600",
                isLoading && "opacity-50 cursor-not-allowed"
              )}
            >
              Propriétaire
            </button>
            <button 
              type="button"
              disabled={isLoading}
              onClick={() => setIsEmployee(true)}
              className={cn(
                "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                isEmployee ? "bg-white shadow-sm text-primary" : "text-gray-400 hover:text-gray-600",
                isLoading && "opacity-50 cursor-not-allowed"
              )}
            >
              Employé
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegistering && (
            <>
              <div className="relative">
                <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Votre nom complet"
                  className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="relative">
                <Store className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Nom de votre ferme"
                  className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold"
                  value={formData.farmName}
                  onChange={e => setFormData({ ...formData, farmName: e.target.value })}
                  required
                  disabled={isLoading}
                />
              </div>
            </>
          )}

          <div className="relative">
            <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type={isEmployee ? "text" : "tel"}
              placeholder={isEmployee ? "Identifiant Employé" : "Numéro de téléphone"}
              className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold"
              value={formData.idOrPhone}
              onChange={e => setFormData({ ...formData, idOrPhone: e.target.value })}
              required
              disabled={isLoading}
            />
          </div>

          <div className="relative">
            {isEmployee ? (
              <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            ) : (
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            )}
            <input
              type={isEmployee ? "date" : "password"}
              placeholder={isEmployee ? "Date de naissance" : "Mot de passe"}
              className="w-full pl-12 pr-4 py-4 rounded-2xl bg-bg border-none focus:ring-2 focus:ring-primary/20 transition-all outline-none font-bold"
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
              required
              disabled={isLoading}
            />
            {isEmployee && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                 <p className="text-[8px] font-black uppercase text-gray-300">Date de Naissance</p>
              </div>
            )}
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className={cn(
              "w-full btn-primary py-4 mt-6 shadow-xl shadow-primary/20",
              isLoading && "opacity-70 scale-95"
            )}
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Connexion...</span>
              </div>
            ) : (
              isRegistering ? "Créer un compte" : "Se connecter"
            )}
          </button>
        </form>

        <div className="mt-8 pt-8 border-t border-gray-50">
          <button 
            onClick={async () => {
              setIsLoading(true);
              // Check if any profile exists
              const profiles = await db.profile.toArray();
              if (profiles.length === 0) {
                await db.profile.add({
                  name: "Administrateur Rabbitix",
                  farmName: "Ma Ferme Moderne",
                  phone: "0000",
                  password: "admin",
                  isLoggedIn: true
                });
              } else {
                // Log in the first one found or create a session
                await db.profile.update(profiles[0].id!, { isLoggedIn: true });
              }
              setLoginSuccess(true);
              setTimeout(onLogin, 1000);
            }}
            className="w-full py-3 rounded-xl border-2 border-dashed border-gray-100 text-gray-400 font-black uppercase text-[10px] tracking-[0.2em] hover:border-primary/20 hover:text-primary transition-all group"
          >
            Accès Rapide <span className="group-hover:translate-x-1 inline-block transition-transform">→</span>
          </button>
          <p className="text-center text-[9px] text-gray-300 font-medium mt-4 uppercase tracking-widest">Utilisez l'accès rapide pour tester l'application directement</p>
        </div>

        <div className="mt-8 text-center">
          <button 
            onClick={() => setIsRegistering(!isRegistering)}
            className="text-primary font-semibold text-sm hover:underline"
          >
            {isRegistering ? "Déjà un compte ? Connectez-vous" : "Pas encore de compte ? S'inscrire"}
          </button>
        </div>
        
        <div className="mt-10 pt-8 border-t border-gray-100 flex items-center justify-center gap-4 opacity-50 grayscale">
          <div className="w-8 h-8 rounded-full bg-blue-500"></div>
          <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">Powered by Africa Tech</div>
        </div>
      </motion.div>
    </div>
  );
}
