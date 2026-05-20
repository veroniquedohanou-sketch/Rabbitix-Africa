/**
 * Types globaux pour Rabbitix Africa
 */

export type RabbitStatus = 'Nursing' | 'Growth' | 'Selection' | 'Reproduction' | 'Fattening' | 'Sold' | 'Dead';
export type HealthStatus = 'Healthy' | 'Sick' | 'Under Treatment' | 'Recovered';
export type Sex = 'Male' | 'Female';

export interface Rabbit {
  id?: number;
  uniqueTag: string;
  name: string;
  sex: Sex;
  breed: string;
  color: string;
  birthDate: string;
  weight: number;
  status: RabbitStatus;
  healthStatus: HealthStatus;
  cageId?: number; // Référence à une cage physique
  cageNumber: string; // Gardé pour compatibilité ou affichage direct
  motherId?: number;
  fatherId?: number;
  origin?: 'Internal' | 'External';
  notes: string;
  image?: string;
  createdAt: string;
}

export type CageType = 'Reproduction' | 'Sevrage' | 'Engraissement';

export interface Cage {
  id?: number;
  code: string;
  type: CageType;
  capacity: number;
  notes?: string;
}

export interface Equipment {
  id?: number;
  name: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  purchaseDate: string;
}

export interface Mating {
  id?: number;
  femaleId: number;
  maleId: number;
  matingDate: string;
  expectedPalpationDate: string;
  expectedBirthDate: string;
  actualBirthDate?: string;
  result?: 'Success' | 'Failure' | 'Pending';
  palpationDone?: boolean;
  nestAdded?: boolean;
  weaned?: boolean;
  fatteningConfirmed?: boolean;
  kitsLive?: number;
  kitsDead?: number;
  cageId?: number; // Cage used during mating or weaning
  notes: string;
}

export interface HealthRecord {
  id?: number;
  rabbitId: number;
  disease: string;
  treatment: string;
  medication: string;
  veterinarian: string;
  treatmentDate: string;
  recoveryStatus: 'Ongoing' | 'Recovered' | 'Failed';
}

export interface Sale {
  id?: number;
  rabbitId?: number; // Optional if selling specific rabbit
  customerName: string;
  rabbitCount: number;
  unitPrice: number;
  totalPrice: number;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid';
  saleDate: string;
}

export interface Expense {
  id?: number;
  category: 'Feed' | 'Medication' | 'Equipment' | 'Transport' | 'Labor' | 'Other';
  description: string;
  amount: number;
  expenseDate: string;
}

export type ContractType = 'CDD' | 'CDI' | 'Stage';

export interface Employee {
  id?: number;
  employeeId: string; // ID interne
  firstName: string;
  lastName: string;
  phone: string; // Nouveau
  salary: number; // Nouveau
  birthDate: string;
  hireDate: string;
  contractType: ContractType;
  duration?: string; // e.g. "6 mois" for CDD/Stage
  photo?: string;
  isAdmin: boolean; // Restriction d'accès
  position: string;
}

export type FeedCategory = 'Reproduction' | 'Engraissement';
export type StockSource = 'Fabriquer' | 'Acheter';

export interface FeedStock {
  id?: number;
  category: FeedCategory;
  quantityAvailable: number; // en kg
  unit: string;
  purchaseDate: string;
  consumptionPerDay: number; // pour calculer la date probable de fin
  probableEndDate: string;
  source: StockSource;
  supplier?: string; // Fournisseur
  notes?: string;
}

export interface MedStock {
  id?: number;
  name: string;
  quantityAvailable: number;
  unit: string; // flacons, boîtes, etc.
  expiryDate: string;
  purchaseDate: string;
  supplier?: string; // Fournisseur
  description?: string;
}

export interface UserProfile {
  id?: number;
  name: string;
  farmName: string;
  phone: string;
  password?: string; // Local simple auth
  isLoggedIn: boolean;
}

export type ActionType = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT';

export interface AuditLog {
  id?: number;
  userId: string;
  userName: string;
  action: ActionType;
  entity: string;
  entityId?: number | string;
  details: string;
  timestamp: string;
}

export interface DeletionRequest {
  id?: number;
  entity: string;
  entityId: number;
  entityLabel: string;
  requestedBy: string;
  requestedByName: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  timestamp: string;
}
