import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Check, 
  Search, 
  QrCode, 
  Clock, 
  CreditCard, 
  DollarSign, 
  X, 
  Receipt,
  Printer,
  ChevronRight,
  Coffee,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { updateOrderStatus } from '../lib/db';

interface CheckoutViewProps {
  orders: Order[];
}

export default function CheckoutView({ orders }: CheckoutViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'linepay' | 'applepay'>('cash');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [scannedCodeText, setScannedCodeText] = useState('');
  const [scannerError, setScannerError] = useState<string | null>(null);

  // Filter only pending checkout orders
  const pendingOrders = orders.filter(o => o.status === 'pending_checkout');

  // Find order by search (either ID matching exactly or containing it)
  const filteredPending = pendingOrders.filter(o => 
    o.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Simulate scanning a customer's QR code
  const handleSimulateScan = (e: React.FormEvent) => {
    e.preventDefault();
    setScannerError(null);
    if (!scannedCodeText.trim()) return;

    try {
      // The QR Payload we generate is stringified JSON, like:
      // {"action":"pay_order","orderId":"1001","amount":120}
      let orderId = scannedCodeText.trim();
      if (scannedCodeText.includes('orderId')) {
        const parsed = JSON.parse(scannedCodeText);
        if (parsed.orderId) {
          orderId = parsed.orderId;
        }
      }

      const found = orders.find(o => o.id === orderId);
      if (found) {
        if (found.status !== 'pending_checkout') {
          setScannerError(`此訂單 #${orderId} 的狀態為 [${
            found.status === 'preparing' ? '製作中/已付款' : 
            found.status === 'completed' ? '已完成' : '已取消'
          }]，無法重複結帳。`);
          setSelectedOrder(null);
        } else {
          setSelectedOrder(found);
          setScannedCodeText('');
        }
      } else {
        setScannerError(`找不到單號為 #${orderId} 的待結帳訂單。`);
        setSelectedOrder(null);
      }
    } catch (err) {
      // If parsing fails, try finding directly as ID
      const directFound = orders.find(o => o.id === scannedCodeText.trim());
      if (directFound) {
        if (directFound.status === 'pending_checkout') {
          setSelectedOrder(directFound);
          setScannedCodeText('');
        } else {
          setScannerError(`此訂單已結帳或已取消。`);
        }
      } else {
        setScannerError('無法解析掃描內容，請確認是否為合法的點餐 QR Code 或單號。');
      }
    }
  };

  const handleConfirmPayment = async () => {
    if (!selectedOrder) return;
    setIsProcessing(true);

    try {
      // Update order status to 'preparing' (which moves it to kitchen!)
      await updateOrderStatus(selectedOrder.id, 'preparing');
      
      // Update internal state or show printable receipt
      setShowReceipt(true);
    } catch (err) {
      console.error('Error confirming payment:', err);
      alert('確認付款失敗，請重試。');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCloseReceipt = () => {
    setShowReceipt(false);
    setSelectedOrder(null);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 w-full max-w-7xl mx-auto p-2" id="checkout-view-root">
      
      {/* Left 5 columns: Search QR scanner simulation and pending orders list */}
      <div className="xl:col-span-5 flex flex-col gap-6">
        
        {/* Sim QR code scanning section */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-800">
            <QrCode className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm font-semibold">條碼掃描機 (模擬器)</h2>
          </div>
          
          <form onSubmit={handleSimulateScan} className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="輸入單號 (如 #1001) 或貼上 QR 碼內容"
                value={scannedCodeText}
                onChange={(e) => setScannedCodeText(e.target.value)}
                className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-1 focus:ring-blue-600 focus:border-blue-600 outline-none text-slate-800"
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
            </div>
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-4 rounded-xl font-medium transition-colors"
            >
              模擬掃描
            </button>
          </form>

          {scannerError && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl flex items-start gap-2 text-[11px]">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{scannerError}</span>
            </div>
          )}
        </div>

        {/* Pending list */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex-1 flex flex-col min-h-[400px]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-800">待結帳訂單</h2>
            </div>
            <span className="text-xs bg-blue-100 text-blue-700 font-bold px-2 py-0.5 rounded-full">
              {pendingOrders.length} 單
            </span>
          </div>

          {/* Quick search input */}
          <div className="relative mb-3.5">
            <input
              type="text"
              placeholder="搜尋單號..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-blue-600 focus:border-blue-600 outline-none text-slate-800"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3.5" />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 text-xs font-semibold">
                清除
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[420px] pr-1">
            {filteredPending.map((order) => {
              const isSelected = selectedOrder?.id === order.id;
              const itemsCount = order.items.reduce((s, i) => s + i.quantity, 0);

              return (
                <button
                  key={order.id}
                  onClick={() => {
                    setSelectedOrder(order);
                    setScannerError(null);
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex justify-between items-center ${
                    isSelected 
                      ? 'border-blue-600 bg-blue-50 shadow-sm' 
                      : 'border-slate-150 bg-white hover:bg-slate-50/50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-800 font-mono">#{order.id}</span>
                      <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded font-mono">
                        {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate max-w-[200px]">
                      {order.items.map(i => `${i.name}×${i.quantity}`).join(', ')}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold font-mono text-blue-600">${order.totalAmount}</p>
                    <p className="text-[10px] text-slate-400">{itemsCount} 個品項</p>
                  </div>
                </button>
              );
            })}

            {filteredPending.length === 0 && (
              <div className="py-20 text-center text-stone-400 flex flex-col items-center justify-center">
                <CheckCircle className="w-10 h-10 text-emerald-400 mb-2 stroke-[1.5]" />
                <p className="text-xs">目前暫無待結帳之點餐單</p>
                {searchQuery && <p className="text-[11px] text-stone-400 mt-1">請更換關鍵字重新搜尋</p>}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Right 7 columns: Billing & detailed order editor */}
      <div className="xl:col-span-7">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm min-h-[565px] flex flex-col relative overflow-hidden">
          
          {selectedOrder ? (
            <div className="flex-1 flex flex-col h-full">
              
               {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <div className="space-y-0.5">
                  <h3 className="font-bold text-base text-slate-800">
                    點餐明細 <span># {selectedOrder.id}</span>
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    建立時間：{new Date(selectedOrder.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Items Table */}
              <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 max-h-[250px] mb-4 border-b border-slate-50 pb-4">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-start text-xs border-b border-slate-50 pb-2.5 last:border-none">
                    <div className="space-y-1 max-w-[70%]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-slate-800 text-sm">{item.name}</span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1 rounded font-bold font-mono">
                          {item.priceLabel}
                        </span>
                      </div>
                      
                      {/* Options */}
                      <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-slate-500 font-medium">
                        <span>{item.sweetness}</span>
                        <span>{item.ice}</span>
                        {item.addons.length > 0 && (
                          <span className="text-blue-600">
                            加料: {item.addons.map(a => a.name).join(', ')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-semibold text-slate-800 block">${item.unitPrice} × {item.quantity}</span>
                      <span className="font-bold font-mono text-blue-600 mt-0.5 block">${item.itemTotalPrice}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total Summary */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-5">
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>品項數量</span>
                  <span>{selectedOrder.items.reduce((s, i) => s + i.quantity, 0)} 品項</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-800">
                  <span>應收金額總計</span>
                  <span className="text-base font-mono text-blue-600">${selectedOrder.totalAmount}</span>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2 mb-6">
                <span className="text-xs font-bold text-slate-700 block">選擇付款方式</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    onClick={() => setPaymentMethod('cash')}
                    className={`py-3 px-2 border rounded-xl flex flex-col items-center gap-1.5 transition-all ${
                      paymentMethod === 'cash' 
                        ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold shadow-sm' 
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <DollarSign className="w-4 h-4" />
                    <span className="text-[11px]">現金支付</span>
                  </button>

                  <button
                    onClick={() => setPaymentMethod('linepay')}
                    className={`py-3 px-2 border rounded-xl flex flex-col items-center gap-1.5 transition-all ${
                      paymentMethod === 'linepay' 
                        ? 'border-green-600 bg-green-50 text-green-700 font-bold shadow-sm' 
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <QrCode className="w-4 h-4 text-green-500" />
                    <span className="text-[11px]">LINE Pay</span>
                  </button>

                  <button
                    onClick={() => setPaymentMethod('card')}
                    className={`py-3 px-2 border rounded-xl flex flex-col items-center gap-1.5 transition-all ${
                      paymentMethod === 'card' 
                        ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold shadow-sm' 
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-blue-500" />
                    <span className="text-[11px]">信用卡</span>
                  </button>

                  <button
                    onClick={() => setPaymentMethod('applepay')}
                    className={`py-3 px-2 border rounded-xl flex flex-col items-center gap-1.5 transition-all ${
                      paymentMethod === 'applepay' 
                        ? 'border-slate-800 bg-slate-100 text-slate-800 font-bold shadow-sm' 
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-slate-700" />
                    <span className="text-[11px]">Apple Pay</span>
                  </button>
                </div>
              </div>

              {/* Checkout Action Button */}
              <button
                onClick={handleConfirmPayment}
                disabled={isProcessing}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 mt-auto"
              >
                {isProcessing ? (
                  <span>正在處理收款...</span>
                ) : (
                  <>
                    <Check className="w-5 h-5" />
                    <span>確認收款並同步送至後廚 (${selectedOrder.totalAmount})</span>
                  </>
                )}
              </button>

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-24 text-slate-400 my-auto">
              <Receipt className="w-12 h-12 mb-3 stroke-[1.2]" />
              <p className="text-sm font-semibold text-slate-700">尚未選擇結帳點餐單</p>
              <p className="text-xs text-slate-400 mt-1 max-w-[260px] mx-auto leading-relaxed">
                請在左側點選待付款訂單，或在上方使用模擬掃描機讀取顧客平板產出的 QR 碼。
              </p>
            </div>
          )}

          {/* Checkout Complete Receipt Popover */}
          <AnimatePresence>
            {showReceipt && selectedOrder && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 z-20"
              >
                <motion.div
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.95 }}
                  className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col"
                >
                  <div className="bg-emerald-600 text-white px-5 py-3.5 flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      <span className="font-semibold text-sm">交易成功 / 廚房製作中</span>
                    </div>
                    <button onClick={handleCloseReceipt} className="text-emerald-100 hover:text-white">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-6 space-y-4 flex-1 overflow-y-auto max-h-[350px]">
                    <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-200">
                      <p className="text-[10px] text-slate-400 tracking-wider uppercase font-bold">OmniOrder Pro 智慧出單系統</p>
                      <p className="text-lg font-bold font-mono text-slate-800">單號：#{selectedOrder.id}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        付款方式：{
                          paymentMethod === 'cash' ? '現金支付' :
                          paymentMethod === 'linepay' ? 'LINE Pay' :
                          paymentMethod === 'card' ? '信用卡' : 'Apple Pay'
                        }
                      </p>
                    </div>

                    {/* Simple Receipt List */}
                    <div className="space-y-2 text-xs font-mono text-slate-700">
                      {selectedOrder.items.map((i, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>{i.name} ({i.priceLabel}) × {i.quantity}</span>
                          <span>${i.itemTotalPrice}</span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-dashed border-slate-200 pt-3 flex justify-between text-sm font-bold text-slate-800 font-mono">
                      <span>應收總計</span>
                      <span>${selectedOrder.totalAmount}</span>
                    </div>

                    <div className="bg-slate-50 border border-slate-150 p-2.5 rounded-lg text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5">
                      <Printer className="w-3.5 h-3.5" />
                      <span>正在模擬呼叫熱感應出單機...</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 px-5 py-3 border-t border-slate-150 flex gap-2">
                    <button
                      onClick={() => alert('已模擬傳送列印命令！')}
                      className="flex-1 border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs py-2 rounded-xl font-semibold transition-colors flex items-center justify-center gap-1"
                    >
                      <Printer className="w-4 h-4" />
                      <span>補印小白單</span>
                    </button>
                    <button
                      onClick={handleCloseReceipt}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2 rounded-xl font-semibold transition-colors"
                    >
                      關閉並重設
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>

    </div>
  );
}
