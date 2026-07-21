import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Tablet, 
  Store, 
  ChefHat, 
  Settings, 
  Coffee, 
  Loader2,
  Sparkles,
  RefreshCw,
  Cpu
} from 'lucide-react';
import { MenuConfig, Order } from './types';
import { subscribeToActiveMenu, subscribeToOrders, updateActiveMenu } from './lib/db';
import { defaultMenu } from './lib/defaultMenu';
import CustomerView from './components/CustomerView';
import CheckoutView from './components/CheckoutView';
import KitchenView from './components/KitchenView';
import AdminView from './components/AdminView';

type TerminalView = 'customer' | 'checkout' | 'kitchen' | 'admin';

export default function App() {
  const [activeView, setActiveView] = useState<TerminalView>('customer');
  const [menu, setMenu] = useState<MenuConfig | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Subscribe to real-time updates from Firestore on mount
  useEffect(() => {
    // 1. Subscribe to Active Menu
    const unsubscribeMenu = subscribeToActiveMenu((updatedMenu) => {
      setMenu(updatedMenu);
      setIsLoading(false);
    });

    // 2. Subscribe to Orders list
    const unsubscribeOrders = subscribeToOrders((updatedOrders) => {
      setOrders(updatedOrders);
    });

    return () => {
      unsubscribeMenu();
      unsubscribeOrders();
    };
  }, []);

  const handleMenuUpdated = async (newMenu: MenuConfig) => {
    try {
      await updateActiveMenu(newMenu);
    } catch (err) {
      console.error('Error updating active menu:', err);
    }
  };

  if (isLoading || !menu) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-lg text-center space-y-4 max-w-sm flex flex-col items-center">
          <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-800">智慧點餐系統載入中...</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              正在安全連接 Google Firestore 實體資料庫，請稍候。
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans">
      
      {/* Universal Top Terminal Switcher / Control panel */}
      <header className="sticky top-0 bg-slate-900 text-white shadow-md z-30 px-4 py-3 shrink-0 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          
          {/* Brand/System identity */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center shadow-inner relative">
              <div className="w-4 h-4 bg-white rotate-45"></div>
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-bold tracking-wider">OmniOrder <span className="text-blue-400">Pro</span> Ecosystem</h1>
                <span className="text-[9px] bg-emerald-600 text-white font-bold px-1 py-0.2 rounded font-mono">
                  LIVE
                </span>
              </div>
              <p className="text-[10px] text-slate-400">多端即時同步 · 雲端資料庫儲存</p>
            </div>
          </div>

          {/* Terminal tabs */}
          <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700 w-full md:w-auto overflow-x-auto justify-start md:justify-center">
            
            <button
              onClick={() => setActiveView('customer')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                activeView === 'customer' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span>📱 顧客自助端</span>
            </button>

            <button
              onClick={() => setActiveView('checkout')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                activeView === 'checkout' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>🏪 櫃台結帳端</span>
              {orders.filter(o => o.status === 'pending_checkout').length > 0 && (
                <span className="bg-amber-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-bounce">
                  {orders.filter(o => o.status === 'pending_checkout').length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveView('kitchen')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                activeView === 'kitchen' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>🍳 廚房後廚端</span>
              {orders.filter(o => o.status === 'preparing').length > 0 && (
                <span className="bg-amber-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                  {orders.filter(o => o.status === 'preparing').length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveView('admin')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                activeView === 'admin' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>⚙️ 系統管理後台</span>
            </button>

          </div>
        </div>
      </header>

      {/* Main Dynamic Workspace Area */}
      <main className="flex-1 p-4 md:p-6 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="h-full"
          >
            {activeView === 'customer' && (
              <CustomerView 
                menu={menu} 
                onMenuUpdated={handleMenuUpdated} 
              />
            )}
            
            {activeView === 'checkout' && (
              <CheckoutView 
                orders={orders} 
              />
            )}

            {activeView === 'kitchen' && (
              <KitchenView 
                orders={orders} 
              />
            )}

            {activeView === 'admin' && (
              <AdminView 
                menu={menu} 
                orders={orders} 
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Aesthetic Footer */}
      <footer className="h-10 bg-slate-200 border-t border-slate-300 flex items-center px-8 justify-between shrink-0 text-[10px] text-slate-500">
        <div className="flex gap-4">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            <span className="font-bold uppercase">Database Connected</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            <span className="font-bold uppercase">Kitchen Display Active</span>
          </div>
        </div>
        <div className="text-slate-400">
          OmniOrder 2.4.0-stable | 授權至: 台北總店
        </div>
      </footer>

    </div>
  );
}
