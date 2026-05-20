import { db } from '../db/db';
import { ActionType, AuditLog, DeletionRequest } from '../types';

export const logger = {
  async log(action: ActionType, entity: string, details: string, entityId?: number | string) {
    const profile = await db.profile.toCollection().first();
    const userId = profile?.isLoggedIn ? 'owner' : 'system';
    const userName = profile?.name || 'Système';

    const logEntry: AuditLog = {
      userId,
      userName,
      action,
      entity,
      entityId,
      details,
      timestamp: new Date().toISOString()
    };

    await db.auditLogs.add(logEntry);
  },

  async requestDeletion(entity: string, entityId: number, entityLabel: string) {
     const profile = await db.profile.toCollection().first();
     const requestedBy = profile?.isLoggedIn ? 'owner' : 'employee';
     const requestedByName = profile?.name || 'Employé';

     const request: DeletionRequest = {
       entity,
       entityId,
       entityLabel,
       requestedBy,
       requestedByName,
       status: 'Pending',
       timestamp: new Date().toISOString()
     };

     await db.deletionRequests.add(request);
     await this.log('DELETE', entity, `Demande de suppression pour ${entityLabel}`, entityId);
  }
};
