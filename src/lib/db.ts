import { 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  addDoc, 
  updateDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  limit, 
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { MenuConfig, Order, OrderStatus } from '../types';
import { defaultMenu } from './defaultMenu';

const MENU_DOC_PATH = 'menus/active_menu';
const ORDERS_COLL_PATH = 'orders';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper to generate a short readable order ID (e.g. 1001, 1002...)
// We can use the current hour/minute/second or a simple random short code
export function generateShortId(): string {
  const chars = '0123456789';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Get or initialize active menu
export async function getOrCreateActiveMenu(): Promise<MenuConfig> {
  const menuDocRef = doc(db, MENU_DOC_PATH);
  try {
    const menuSnap = await getDoc(menuDocRef);
    if (menuSnap.exists()) {
      return menuSnap.data() as MenuConfig;
    } else {
      // Initialize with default menu
      await setDoc(menuDocRef, defaultMenu);
      return defaultMenu;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, MENU_DOC_PATH);
    throw error;
  }
}

// Update active menu in Firestore
export async function updateActiveMenu(menuConfig: MenuConfig): Promise<void> {
  const menuDocRef = doc(db, MENU_DOC_PATH);
  try {
    await setDoc(menuDocRef, {
      ...menuConfig,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, MENU_DOC_PATH);
  }
}

// Subscribe to active menu
export function subscribeToActiveMenu(onUpdate: (menu: MenuConfig) => void) {
  const menuDocRef = doc(db, MENU_DOC_PATH);
  return onSnapshot(menuDocRef, (docSnap) => {
    if (docSnap.exists()) {
      onUpdate(docSnap.data() as MenuConfig);
    } else {
      // If it doesn't exist, create it
      setDoc(menuDocRef, defaultMenu).then(() => {
        onUpdate(defaultMenu);
      }).catch((error) => {
        handleFirestoreError(error, OperationType.WRITE, MENU_DOC_PATH);
      });
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, MENU_DOC_PATH);
  });
}

// Create a new order in Firestore
export async function createOrder(orderData: Omit<Order, 'createdAt'>): Promise<string> {
  const orderRef = doc(db, ORDERS_COLL_PATH, orderData.id);
  const dataToSave = {
    ...orderData,
    createdAt: serverTimestamp()
  };
  try {
    await setDoc(orderRef, dataToSave);
    return orderData.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ORDERS_COLL_PATH}/${orderData.id}`);
    throw error;
  }
}

// Update order status
export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const orderRef = doc(db, ORDERS_COLL_PATH, orderId);
  const updates: any = { status };
  
  if (status === 'preparing') {
    updates.paidAt = serverTimestamp();
  } else if (status === 'completed') {
    updates.completedAt = serverTimestamp();
  }
  
  try {
    await updateDoc(orderRef, updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ORDERS_COLL_PATH}/${orderId}`);
  }
}

// Subscribe to all orders
export function subscribeToOrders(onUpdate: (orders: Order[]) => void) {
  const ordersRef = collection(db, ORDERS_COLL_PATH);
  // Sort by date descending or ID
  const q = query(ordersRef);
  
  return onSnapshot(q, (snapshot) => {
    const orders: Order[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      // Handle Firestore Timestamp conversions
      orders.push({
        ...data,
        id: docSnap.id,
        createdAt: data.createdAt ? (data.createdAt as Timestamp).toDate().toISOString() : new Date().toISOString(),
        paidAt: data.paidAt ? (data.paidAt as Timestamp).toDate().toISOString() : undefined,
        completedAt: data.completedAt ? (data.completedAt as Timestamp).toDate().toISOString() : undefined
      } as Order);
    });
    
    // Sort in code to be robust against missing indexes on Timestamp ordering in fresh Firestore
    orders.sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    
    onUpdate(orders);
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, ORDERS_COLL_PATH);
  });
}
