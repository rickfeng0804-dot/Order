import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Check, 
  Clock, 
  ChefHat, 
  Flame, 
  Layers, 
  Volume2, 
  AlertCircle,
  BellRing,
  Coffee
} from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { updateOrderStatus } from '../lib/db';

interface KitchenViewProps {
  orders: Order[];
}

// Function to synthesize a clean, high-craft beep sound when an order is finished!
function playCompletionSound() {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    
    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    // Create a happy high-pitched notification "ding"
    oscillator.type = 'sine';
    // Sequence frequency changes: E5 -> A5
    oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime); // E5
    oscillator.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.1); // A5
    
    gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.4);
  } catch (err) {
    console.warn('HTML5 Web Audio play blocked or failed:', err);
  }
}

export default function KitchenView({ orders }: KitchenViewProps) {
  // We want to keep track of elapsed seconds for each order to display a timer
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Filter only 'preparing' orders
  const preparingOrders = orders.filter(o => o.status === 'preparing');

  const handleOrderDone = async (orderId: string) => {
    try {
      playCompletionSound();
      await updateOrderStatus(orderId, 'completed');
    } catch (err) {
      console.error('Error completing order:', err);
      alert('更新訂單狀態失敗。');
    }
  };

  // Helper to calculate elapsed time text
  const getElapsedMinutes = (createdAtStr: string) => {
    const createdTime = new Date(createdAtStr).getTime();
    const diffMs = now.getTime() - createdTime;
    const diffSecs = Math.floor(diffMs / 1000);
    const mins = Math.floor(diffSecs / 60);
    const secs = diffSecs % 60;
    return `${mins} 分 ${secs.toString().padStart(2, '0')} 秒`;
  };

  // Helper to determine color based on waiting time (e.g., > 5 mins turns orange, > 10 mins turns red)
  const getTimerColorClass = (createdAtStr: string) => {
    const createdTime = new Date(createdAtStr).getTime();
    const diffMins = (now.getTime() - createdTime) / 60000;
    if (diffMins > 10) return 'text-red-600 bg-red-50 border-red-150 animate-pulse';
    if (diffMins > 5) return 'text-amber-600 bg-amber-50 border-amber-150';
    return 'text-emerald-700 bg-emerald-50 border-emerald-100';
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto p-2" id="kitchen-view-root">
      
      {/* Upper overview stats bar */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center shrink-0">
            <ChefHat className="w-6 h-6 text-blue-200" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-wide">廚房出餐工作端 (KDS)</h2>
            <p className="text-sm text-slate-300">請依單號順序配料、調茶、並點擊完成出餐</p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-center">
          <div className="bg-slate-800 px-4 py-2 rounded-xl border border-slate-700">
            <p className="text-xs text-slate-400 font-medium">目前待製作</p>
            <p className="text-xl font-bold font-mono text-blue-400">{preparingOrders.length} 單</p>
          </div>
          <div className="bg-slate-800 px-4 py-2 rounded-xl border border-slate-700">
            <p className="text-xs text-slate-400 font-medium">系統音效</p>
            <div className="flex items-center gap-1.5 mt-0.5 justify-center">
              <Volume2 className="w-4 h-4 text-emerald-400" />
              <span className="text-sm text-emerald-400 font-bold">已啟動</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid of Kitchen Tickets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {preparingOrders.map((order, index) => {
            const itemsCount = order.items.reduce((s, i) => s + i.quantity, 0);
            const timerClass = getTimerColorClass(order.createdAt);

            return (
              <motion.div
                key={order.id}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, x: -30 }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col min-h-[350px]"
              >
                {/* Ticket Header */}
                <div className="bg-slate-50 border-b border-slate-200 px-4 py-3.5 flex justify-between items-center">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-blue-600 text-xl">#{order.id}</span>
                      <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                        第 {preparingOrders.length - index} 順位
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-500 font-medium">
                      結帳：{order.paidAt ? new Date(order.paidAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '模擬付費'}
                    </p>
                  </div>

                  {/* Timer */}
                  <div className={`px-3 py-1.5 rounded-xl border text-sm font-bold font-mono flex items-center gap-1.5 ${timerClass}`}>
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>{getElapsedMinutes(order.createdAt)}</span>
                  </div>
                </div>

                {/* Ticket Content */}
                <div className="p-4.5 flex-1 overflow-y-auto space-y-3.5">
                  {order.items.map((item, itemIdx) => (
                    <div key={itemIdx} className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-3.5 space-y-1.5">
                      
                      {/* Title & Quantity */}
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-base text-slate-800">{item.name}</span>
                        <span className="font-black font-mono text-base bg-blue-600 text-white px-3 py-0.5 rounded-lg shrink-0 ml-2 shadow-sm">
                          × {item.quantity}
                        </span>
                      </div>

                      {/* Drink Size */}
                      <div className="flex items-center gap-1">
                        <span className="text-xs bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-bold font-mono">
                          {item.priceLabel} 規格
                        </span>
                      </div>

                      {/* Sweetness and Ice list */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div className="bg-blue-50/60 border border-blue-100/80 px-2 py-1.5 rounded-lg text-center">
                          <span className="text-xs text-blue-700 block uppercase font-bold">甜度</span>
                          <span className="text-sm font-black text-blue-950">{item.sweetness}</span>
                        </div>
                        <div className="bg-slate-100 border border-slate-200 px-2 py-1.5 rounded-lg text-center">
                          <span className="text-xs text-slate-600 block uppercase font-bold">冰塊</span>
                          <span className="text-sm font-black text-slate-800">{item.ice}</span>
                        </div>
                      </div>

                      {/* Addons highlight */}
                      {item.addons.length > 0 && (
                        <div className="bg-red-50 border border-red-200 p-2.5 rounded-lg text-sm mt-1.5 flex items-start gap-1.5">
                          <Flame className="w-4 h-4 text-red-600 shrink-0 mt-0.5 animate-bounce" />
                          <div>
                            <span className="font-bold text-red-900 block text-xs">加配料 (務必注意)：</span>
                            <span className="text-red-700 font-bold text-sm">
                              {item.addons.map(a => a.name).join('、')}
                            </span>
                          </div>
                        </div>
                      )}

                    </div>
                  ))}
                </div>

                {/* Completion Action */}
                <div className="p-3.5 bg-slate-50 border-t border-slate-100 shrink-0">
                  <button
                    onClick={() => handleOrderDone(order.id)}
                    className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-black text-base py-3 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
                  >
                    <Check className="w-5 h-5" />
                    <span>製作完畢，送單！</span>
                  </button>
                </div>

              </motion.div>
            );
          })}
        </AnimatePresence>

        {preparingOrders.length === 0 && (
          <div className="col-span-1 md:col-span-2 lg:col-span-3 bg-white border border-slate-200 rounded-3xl p-16 text-center shadow-sm flex flex-col items-center justify-center space-y-3.5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
              <ChefHat className="w-8 h-8 text-emerald-600" />
            </div>
            <div>
              <p className="font-bold text-slate-800 text-base">目前無待製作飲品</p>
              <p className="text-sm text-slate-500 mt-1 max-w-[280px] mx-auto leading-relaxed">
                所有訂單均已製作完成！請等待前台顧客下單並付款。
              </p>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
