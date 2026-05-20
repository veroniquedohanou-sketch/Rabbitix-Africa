import Dexie, { Table } from 'dexie';
import { 
  Rabbit, 
  Mating, 
  HealthRecord, 
  Sale, 
  Expense, 
  UserProfile, 
  Employee,
  FeedStock,
  MedStock,
  Cage,
  Equipment,
  AuditLog,
  DeletionRequest
} from '../types';

export class RabbitixDB extends Dexie {
  rabbits!: Table<Rabbit>;
  matings!: Table<Mating>;
  healthRecords!: Table<HealthRecord>;
  sales!: Table<Sale>;
  expenses!: Table<Expense>;
  profile!: Table<UserProfile>;
  employees!: Table<Employee>;
  feedStock!: Table<FeedStock>;
  medStock!: Table<MedStock>;
  cages!: Table<Cage>;
  equipment!: Table<Equipment>;
  auditLogs!: Table<AuditLog>;
  deletionRequests!: Table<DeletionRequest>;

  constructor() {
    super('RabbitixDB');
    this.version(1).stores({
      rabbits: '++id, uniqueTag, sex, cageNumber, farmId',
      matings: '++id, femaleId, maleId, result, weaned, fatteningConfirmed, farmId',
      healthRecords: '++id, rabbitId, date',
      sales: '++id, rabbitId, date',
      expenses: '++id, category, date',
      profile: '++id, phone, isLoggedIn',
      employees: '++id, employeeId, contractType',
      feedStock: '++id, category',
      medStock: '++id, name',
      cages: '++id, code, type',
      equipment: '++id, name',
      auditLogs: '++id, userId, action, timestamp',
      deletionRequests: '++id, entity, entityId, status'
    });
  }
}

export const db = new RabbitixDB();
