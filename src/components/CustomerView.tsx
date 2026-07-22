import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Sparkles, 
  ShoppingBag, 
  Plus, 
  Minus, 
  QrCode, 
  Check, 
  Trash2, 
  Coffee, 
  Layers, 
  ChevronRight, 
  RotateCcw,
  AlertCircle,
  Loader2
} from 'lucide-react';
import QRCode from 'qrcode';
import { MenuConfig, OrderItem, Order, MenuItem } from '../types';
import { createOrder, generateShortId, updateOrderStatus } from '../lib/db';

interface CustomerViewProps {
  menu: MenuConfig;
  onMenuUpdated: (newMenu: MenuConfig) => void;
}

interface CartItem {
  id: string; // unique cart line item id
  item: MenuItem;
  categoryName: string;
  priceLabel: string; // 'L' or 'XL' etc
  unitPrice: number;
  quantity: number;
  sweetness: string;
  ice: string;
  addons: { name: string; price: number }[];
}

export default function CustomerView({ menu, onMenuUpdated }: CustomerViewProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isScanningMenu, setIsScanningMenu] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  
  // Customization modal state
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>('');
  const [customSize, setCustomSize] = useState<string>('L');
  const [customSweetness, setCustomSweetness] = useState<string>('半糖');
  const [customIce, setCustomIce] = useState<string>('去冰');
  const [customAddons, setCustomAddons] = useState<{ name: string; price: number }[]>([]);
  const [customQuantity, setCustomQuantity] = useState<number>(1);

  // Checkout modal / QR Code state
  const [checkoutOrder, setCheckoutOrder] = useState<Order | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [checkoutComplete, setCheckoutComplete] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Set default size when item changes
  useEffect(() => {
    if (selectedItem && selectedItem.prices.length > 0) {
      setCustomSize(selectedItem.prices[0].label);
      setCustomSweetness(menu.options.sweetness[3] || '半糖');
      setCustomIce(menu.options.ice[2] || '去冰');
      setCustomAddons([]);
      setCustomQuantity(1);
    }
  }, [selectedItem, menu]);

  // Handle menu file upload
  const handleMenuUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanningMenu(true);
    setScanError(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const base64 = event.target?.result as string;
        
        const response = await fetch('/api/recognize-menu', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ imageBase64: base64 })
        });

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || '無法辨識該菜單，請確認圖片是否清晰，或稍後再試。');
        }

        onMenuUpdated(data.menu);
        setCart([]); // Clear cart since menu changed
      } catch (err: any) {
        console.error(err);
        setScanError(err.message || '辨識失敗，請檢查網路連線。');
      } finally {
        setIsScanningMenu(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Add customized item to cart
  const handleAddToCart = () => {
    if (!selectedItem) return;

    const unitPrice = selectedItem.prices.find(p => p.label === customSize)?.price || 0;
    const addonsTotal = customAddons.reduce((sum, addon) => sum + addon.price, 0);
    const finalUnitPrice = unitPrice + addonsTotal;

    // Check if matching item already in cart (same item, size, sweetness, ice, addons)
    const existingIndex = cart.findIndex(c => 
      c.item.id === selectedItem.id &&
      c.priceLabel === customSize &&
      c.sweetness === customSweetness &&
      c.ice === customIce &&
      c.addons.length === customAddons.length &&
      c.addons.every(a => customAddons.some(ca => ca.name === a.name))
    );

    if (existingIndex > -1) {
      const updatedCart = [...cart];
      updatedCart[existingIndex].quantity += customQuantity;
      setCart(updatedCart);
    } else {
      const newCartItem: CartItem = {
        id: generateShortId(),
        item: selectedItem,
        categoryName: selectedCategoryName,
        priceLabel: customSize,
        unitPrice: finalUnitPrice,
        quantity: customQuantity,
        sweetness: customSweetness,
        ice: customIce,
        addons: [...customAddons]
      };
      setCart([...cart, newCartItem]);
    }

    setSelectedItem(null);
  };

  // Quick increment/decrement inside Cart summary
  const updateCartQuantity = (cartId: string, delta: number) => {
    const updated = cart.map(c => {
      if (c.id === cartId) {
        const newQty = c.quantity + delta;
        return { ...c, quantity: Math.max(1, newQty) };
      }
      return c;
    });
    setCart(updated);
  };

  const removeCartItem = (cartId: string) => {
    setCart(cart.filter(c => c.id !== cartId));
  };

  const totalCartAmount = cart.reduce((sum, c) => sum + (c.unitPrice * c.quantity), 0);

  // Proceed to Checkout: Create order in Firebase and generate QR code
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsCreatingOrder(true);
    
    try {
      const orderId = generateShortId();
      
      const orderItems: OrderItem[] = cart.map(c => ({
        itemId: c.item.id,
        name: c.item.name,
        category: c.categoryName,
        priceLabel: c.priceLabel,
        unitPrice: c.unitPrice,
        quantity: c.quantity,
        sweetness: c.sweetness,
        ice: c.ice,
        addons: c.addons,
        itemTotalPrice: c.unitPrice * c.quantity
      }));

      const newOrder: Order = {
        id: orderId,
        items: orderItems,
        totalAmount: totalCartAmount,
        status: 'pending_checkout',
        createdAt: new Date().toISOString()
      };

      await createOrder(newOrder);

      // Create QR code containing the order ID and some checkout simulation info
      const qrPayload = JSON.stringify({
        action: 'pay_order',
        orderId: orderId,
        amount: totalCartAmount,
        timestamp: Date.now()
      });

      const qrCode = await QRCode.toDataURL(qrPayload, {
        width: 250,
        margin: 2,
        color: {
          dark: '#0f172a', // deep slate
          light: '#ffffff' // white
        }
      });

      setQrCodeUrl(qrCode);
      setCheckoutOrder(newOrder);
      setCart([]); // Clear cart
    } catch (err) {
      console.error('Error creating order:', err);
      alert('建立訂單失敗，請再試一次。');
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const toggleAddon = (addon: { name: string; price: number }) => {
    if (customAddons.some(a => a.name === addon.name)) {
      setCustomAddons(customAddons.filter(a => a.name !== addon.name));
    } else {
      setCustomAddons([...customAddons, addon]);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full max-w-7xl mx-auto h-full p-2" id="customer-view-root">
      
      {/* Left side: iPad Tablet preview (Menu display & Order system) */}
      <div className="flex-1 bg-slate-50 border border-slate-200 rounded-3xl shadow-xl flex flex-col overflow-hidden max-w-md mx-auto w-full aspect-[9/16] min-h-[750px] relative">
        
        {/* Tablet Top bezel/camera */}
        <div className="w-full h-8 bg-slate-100 flex items-center justify-center border-b border-slate-200 shrink-0">
          <div className="w-3 h-3 rounded-full bg-slate-300"></div>
        </div>

        {/* Brand Banner */}
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between shadow-sm shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-blue-500 rounded flex items-center justify-center shrink-0">
              <div className="w-3.5 h-3.5 bg-white rotate-45"></div>
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-wide">OmniOrder Pro · 自助點餐</h1>
              <p className="text-xs text-slate-400">Wu Cha Dao Interactive Kiosk</p>
            </div>
          </div>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-xs text-white px-3 py-1.5 rounded-full font-medium transition-colors shadow-sm"
            title="上傳新菜單辨識"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>AI 換菜單</span>
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleMenuUpload} 
            accept="image/*" 
            className="hidden" 
          />
        </div>

        {/* Main Tablet Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 pb-24">
          
          {/* AI Scanner Banner */}
          {isScanningMenu && (
            <div className="bg-blue-50 border border-blue-100 text-blue-800 p-4 rounded-xl flex items-center gap-3 animate-pulse">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600 shrink-0" />
              <div className="text-sm">
                <span className="font-semibold block text-base">AI 智慧菜單辨識中...</span>
                <span className="text-xs text-blue-700">Gemini 2.5 正在為您精準提取商品、價格與分類...</span>
              </div>
            </div>
          )}

          {scanError && (
            <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-start gap-2.5 text-sm">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block mb-0.5 text-base">辨識發生錯誤</span>
                <span>{scanError}</span>
              </div>
            </div>
          )}

          {/* Menu display lists */}
          {!isScanningMenu && menu.categories.map((category) => (
            <div key={category.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5 mb-3">
                <div className="w-2 h-5 bg-blue-600 rounded-full"></div>
                <h3 className="font-bold text-slate-800 text-base tracking-wide">{category.name}</h3>
                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-semibold ml-auto">
                  {category.items.length} 項
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {category.items.map((item) => {
                  const itemInCart = cart.filter(c => c.item.id === item.id);
                  const inCartQty = itemInCart.reduce((s, c) => s + c.quantity, 0);

                  return (
                    <div key={item.id} className="py-3 flex items-center justify-between group">
                      <div className="flex-1 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-bold text-slate-800">{item.name}</span>
                          {inCartQty > 0 && (
                            <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                              已選 {inCartQty}
                            </span>
                          )}
                        </div>
                        {/* Display size options & pricing */}
                        <div className="flex flex-wrap gap-2 mt-1.5">
                          {item.prices.map((p, idx) => (
                            <span key={idx} className="text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded px-2 py-0.5">
                              {p.label}: <span className="font-bold text-slate-800">${p.price}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Add Button */}
                      <button
                        onClick={() => {
                          setSelectedItem(item);
                          setSelectedCategoryName(category.name);
                        }}
                        className="flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl px-4 py-2 transition-all shadow-sm active:scale-95 shrink-0 ml-2"
                      >
                        <Plus className="w-4 h-4" />
                        <span>點餐</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Placeholder for fresh store */}
          {menu.categories.length === 0 && (
            <div className="py-20 text-center space-y-4">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
              <div className="text-slate-500 text-base">
                菜單尚無資料，請點擊上方 <span className="font-bold text-blue-600">AI 換菜單</span> 載入。
              </div>
            </div>
          )}

        </div>

        {/* Tablet Bottom Cart Overlay / Action */}
        {cart.length > 0 && (
          <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/70 p-4 flex items-center justify-between shrink-0 z-10">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center relative shrink-0">
                <ShoppingBag className="w-6 h-6" />
                <span className="absolute -top-1.5 -right-1.5 bg-blue-600 text-white text-xs font-bold w-5.5 h-5.5 rounded-full flex items-center justify-center border-2 border-white">
                  {cart.reduce((sum, c) => sum + c.quantity, 0)}
                </span>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">已選品項總計</p>
                <p className="text-xl font-bold text-blue-600 font-mono">${totalCartAmount}</p>
              </div>
            </div>
            
            <button
              onClick={handleCheckout}
              disabled={isCreatingOrder}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold text-base px-6 py-3 rounded-xl transition-all shadow-md active:scale-95"
            >
              {isCreatingOrder ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>建立中...</span>
                </>
              ) : (
                <>
                  <span>確認結帳</span>
                  <ChevronRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        )}

        {/* Home indicator bar (Tablet look) */}
        <div className="w-full h-4 bg-slate-100 flex items-center justify-center border-t border-slate-200 shrink-0">
          <div className="w-28 h-1 rounded-full bg-slate-300"></div>
        </div>

      </div>

      {/* Right side: Cart Summary, Menu recognition info & Checkout panel */}
      <div className="flex-1 flex flex-col gap-6">
        
        {/* Cart items details & config panel */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col flex-1 min-h-[300px]">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-blue-600" />
            <span>目前購物車明細</span>
            <span className="text-sm text-slate-500 font-medium ml-auto">
              (共 {cart.reduce((s, c) => s + c.quantity, 0)} 品項)
            </span>
          </h2>

          <div className="flex-1 overflow-y-auto space-y-3.5 max-h-[340px] pr-1">
            {cart.map((cartItem) => (
              <div key={cartItem.id} className="bg-slate-50/70 hover:bg-slate-50 border border-slate-150 rounded-xl p-3.5 flex justify-between items-start transition-colors">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-base text-slate-800">{cartItem.item.name}</span>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold">
                      {cartItem.categoryName}
                    </span>
                    <span className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-bold font-mono">
                      {cartItem.priceLabel}
                    </span>
                  </div>
                  
                  {/* Customizations display */}
                  <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-sm text-slate-600 font-medium">
                    <span>{cartItem.sweetness}</span>
                    <span className="text-slate-300">|</span>
                    <span>{cartItem.ice}</span>
                    {cartItem.addons.length > 0 && (
                      <>
                        <span className="text-slate-300">|</span>
                        <span className="text-blue-600 font-bold">
                          加: {cartItem.addons.map(a => a.name).join(', ')}
                        </span>
                      </>
                    )}
                  </div>

                  <p className="text-xs font-mono font-bold text-slate-600">
                    單價: ${cartItem.unitPrice} × {cartItem.quantity}
                  </p>
                </div>

                {/* Counter & Action */}
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span className="text-base font-bold font-mono text-blue-600">
                    ${cartItem.unitPrice * cartItem.quantity}
                  </span>
                  
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateCartQuantity(cartItem.id, -1)}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 active:scale-90"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-bold font-mono px-2 text-slate-800">
                      {cartItem.quantity}
                    </span>
                    <button
                      onClick={() => updateCartQuantity(cartItem.id, 1)}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 active:scale-90"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeCartItem(cartItem.id)}
                      className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-100 text-red-500 ml-1 transition-colors active:scale-90"
                      title="刪除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {cart.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 text-slate-400">
                <ShoppingBag className="w-12 h-12 mb-3 stroke-[1.5]" />
                <p className="text-sm font-medium">請點擊左側平板進行點餐</p>
              </div>
            )}
          </div>

          {cart.length > 0 && (
            <div className="border-t border-slate-150 pt-4 mt-auto">
              <div className="flex justify-between items-center text-slate-800 font-bold mb-3.5">
                <span className="text-base">結帳金額總計:</span>
                <span className="text-2xl font-mono text-blue-600">${totalCartAmount}</span>
              </div>
              <button
                onClick={() => setCart([])}
                className="w-full text-sm font-bold text-slate-600 hover:text-slate-800 border border-slate-200 py-2.5 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>清空購物車</span>
              </button>
            </div>
          )}
        </div>

        {/* AI Guide / Instruction Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5">
          <div className="flex items-center gap-2 text-blue-600">
            <Sparkles className="w-5 h-5 text-blue-500" />
            <h3 className="text-base font-bold">智慧平板自助點餐指南</h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            此點餐機提供全自動化的顧客自助服務。點選左側飲品/餐點，設定專屬的
            <span className="font-bold text-slate-800"> 尺寸規格與客製化加料</span>，
            完成後點擊 <span className="font-bold text-slate-800">確認結帳</span> 即會自動產生專屬付費 QR Code。
          </p>
          <div className="bg-slate-50 border border-slate-150 rounded-xl p-3.5 text-xs text-slate-600 space-y-1.5">
            <span className="font-bold text-slate-800 block text-sm">💡 商家測試提示:</span>
            <ul className="list-disc pl-4 space-y-1 text-xs">
              <li>點選左上方 <span className="text-blue-600 font-bold">AI 換菜單</span> 可上傳任意飲料或餐點菜單圖片！</li>
              <li>上傳後 Gemini 會自動識別系列名稱、品名與價格規格。</li>
            </ul>
          </div>
        </div>

      </div>

      {/* 1. Item Customization Modal */}
      <AnimatePresence>
         {selectedItem && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200"
            >
              <div className="bg-slate-900 text-white px-6 py-4.5 flex items-center justify-between">
                <div>
                  <span className="text-xs tracking-wider text-blue-400 uppercase font-bold">{selectedCategoryName}</span>
                  <h3 className="text-lg font-bold">{selectedItem.name}</h3>
                </div>
                <button 
                  onClick={() => setSelectedItem(null)}
                  className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                >
                  <Minus className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[480px] overflow-y-auto">
                {/* 1. Size Selection */}
                <div className="space-y-2">
                  <span className="text-sm font-bold text-slate-800 block">規格 / 尺寸</span>
                  <div className="flex gap-2.5">
                    {selectedItem.prices.map((p, i) => (
                      <button
                        key={i}
                        onClick={() => setCustomSize(p.label)}
                        className={`flex-1 py-2.5 px-3 border rounded-xl text-center transition-all ${
                          customSize === p.label 
                            ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold shadow-sm' 
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block text-sm">{p.label}</span>
                        <span className="block text-sm font-mono font-bold mt-0.5">${p.price}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Sweetness Selection */}
                <div className="space-y-2">
                  <span className="text-sm font-bold text-slate-800 block">甜度選擇</span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {menu.options.sweetness.map((s, i) => (
                      <button
                        key={i}
                        onClick={() => setCustomSweetness(s)}
                        className={`py-2.5 px-2 border rounded-xl text-center text-sm transition-all ${
                          customSweetness === s 
                            ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold shadow-sm' 
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Ice Selection */}
                <div className="space-y-2">
                  <span className="text-sm font-bold text-slate-800 block">冰塊選擇</span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {menu.options.ice.map((ic, i) => (
                      <button
                        key={i}
                        onClick={() => setCustomIce(ic)}
                        className={`py-2.5 px-2 border rounded-xl text-center text-sm transition-all ${
                          customIce === ic 
                            ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold shadow-sm' 
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {ic}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Addons Selection */}
                {menu.addons.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-sm font-bold text-slate-800 block">加料專區 (可多選)</span>
                    <div className="flex flex-wrap gap-2.5">
                      {menu.addons.map((addon, i) => {
                        const isSelected = customAddons.some(a => a.name === addon.name);
                        return (
                          <button
                            key={i}
                            onClick={() => toggleAddon(addon)}
                            className={`py-2 px-3.5 border rounded-xl text-sm transition-all flex items-center gap-1.5 ${
                              isSelected 
                                ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold' 
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <span>{addon.name}</span>
                            <span className="text-xs font-mono text-slate-400">+${addon.price}</span>
                            {isSelected && <Check className="w-4 h-4 text-blue-600 ml-0.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 5. Quantity Select */}
                <div className="flex items-center justify-between border-t border-slate-150 pt-4">
                  <span className="text-sm font-bold text-slate-800">購買數量</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setCustomQuantity(Math.max(1, customQuantity - 1))}
                      className="w-9 h-9 rounded-full border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono font-bold text-base text-slate-800 w-8 text-center">
                      {customQuantity}
                    </span>
                    <button
                      onClick={() => setCustomQuantity(customQuantity + 1)}
                      className="w-9 h-9 rounded-full border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>

              {/* Action Buttons */}
              <div className="bg-slate-50 px-6 py-4 border-t border-slate-150 flex gap-3">
                <button
                  onClick={() => setSelectedItem(null)}
                  className="flex-1 border border-slate-300 py-3 rounded-xl text-slate-700 hover:bg-slate-100 font-bold text-sm transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleAddToCart}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold text-sm transition-all shadow-sm active:scale-95"
                >
                  加入購物車
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. Checkout QR Code Modal */}
      <AnimatePresence>
        {checkoutOrder && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 text-slate-800"
            >
              {/* Header */}
              <div className="bg-slate-900 text-white px-6 py-5 text-center">
                <h3 className="font-bold text-lg">點餐完成！請出示付款碼</h3>
                <p className="text-sm text-slate-300 mt-1">
                  單號：<span className="font-mono font-bold text-blue-400">#{checkoutOrder.id}</span>
                </p>
              </div>

              {/* QR Code and Pricing */}
              <div className="p-6 flex flex-col items-center text-center space-y-4">
                <div className="p-3.5 bg-white rounded-2xl border border-slate-150 shadow-inner">
                  {qrCodeUrl ? (
                    <img src={qrCodeUrl} alt="Payment QR Code" className="w-52 h-52 block" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-52 h-52 bg-slate-100 animate-pulse flex items-center justify-center rounded-lg">
                      <QrCode className="w-12 h-12 text-slate-400" />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-sm text-slate-500 font-medium">應付金額</p>
                  <p className="text-3xl font-bold font-mono text-blue-600">${checkoutOrder.totalAmount}</p>
                </div>

                <div className="bg-blue-50 text-blue-900 text-xs p-3.5 rounded-xl border border-blue-100 leading-relaxed max-w-[300px]">
                  <span>請攜帶手機掃描此 QR code 或直接前往<strong>結帳櫃台</strong>出示此畫面給店員掃碼結帳。您的訂單已同步傳送至店員端！</span>
                </div>
              </div>

              {/* Simulation triggers for testing */}
              <div className="px-6 py-3.5 bg-slate-100 border-t border-b border-slate-200 flex flex-col gap-2">
                <span className="text-xs text-slate-600 font-bold tracking-wider uppercase block text-center">
                  💡 系統模擬功能 (點擊可立即測試流程)
                </span>
                <button
                  onClick={async () => {
                    // Simulate client paying via scanning, which updates firebase status
                    await updateOrderStatus(checkoutOrder.id, 'preparing');
                    setCheckoutComplete(true);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>模擬顧客直接手機付款成功</span>
                </button>
              </div>

              {/* Action */}
              <div className="bg-slate-50 px-6 py-4 flex gap-3 justify-center">
                <button
                  onClick={() => {
                    setCheckoutOrder(null);
                    setCheckoutComplete(false);
                  }}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold text-sm transition-colors shadow-sm text-center"
                >
                  {checkoutComplete ? '回到主畫面' : '完成，關閉視窗'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
