import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  BarChart3, 
  Settings, 
  ListOrdered, 
  Trash2, 
  Plus, 
  Check, 
  X, 
  RefreshCw, 
  TrendingUp, 
  Coffee, 
  Layers, 
  DollarSign, 
  Clock,
  Sparkles,
  FileText
} from 'lucide-react';
import { MenuConfig, Order, OrderStatus, MenuItem, MenuCategory, MenuAddon } from '../types';
import { updateActiveMenu, generateShortId } from '../lib/db';
import { defaultMenu } from '../lib/defaultMenu';

interface AdminViewProps {
  menu: MenuConfig;
  orders: Order[];
}

export default function AdminView({ menu, orders }: AdminViewProps) {
  const [activeTab, setActiveTab] = useState<'analytics' | 'menu' | 'orders'>('analytics');
  
  // Menu Editing states
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemPriceL, setNewItemPriceL] = useState<number>(30);
  const [newItemPriceXL, setNewItemPriceXL] = useState<number>(35);
  
  // Addon states
  const [newAddonName, setNewAddonName] = useState('');
  const [newAddonPrice, setNewAddonPrice] = useState<number>(10);

  // Filters
  const [orderFilterStatus, setOrderFilterStatus] = useState<string>('all');
  const [orderSearchId, setOrderSearchId] = useState('');

  // 1. CALCULATE ANALYTICS
  const completedOrders = orders.filter(o => o.status === 'completed');
  const paidOrPreparingOrders = orders.filter(o => o.status === 'preparing' || o.status === 'completed');
  
  const totalRevenue = paidOrPreparingOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalOrdersCount = orders.length;
  const completedCount = completedOrders.length;
  
  const avgOrderValue = paidOrPreparingOrders.length > 0 
    ? Math.round(totalRevenue / paidOrPreparingOrders.length) 
    : 0;

  const completionRate = totalOrdersCount > 0 
    ? Math.round((completedCount / totalOrdersCount) * 100) 
    : 0;

  // Calculate top-selling products
  const productSalesMap: { [name: string]: number } = {};
  paidOrPreparingOrders.forEach(o => {
    o.items.forEach(i => {
      productSalesMap[i.name] = (productSalesMap[i.name] || 0) + i.quantity;
    });
  });

  const popularDrinks = Object.entries(productSalesMap)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  // 2. MENU EDITING HANDLERS
  const handleSaveMenu = async (newConfig: MenuConfig) => {
    try {
      await updateActiveMenu(newConfig);
    } catch (err) {
      console.error('Error updating menu:', err);
      alert('更新菜單失敗，請重試。');
    }
  };

  const handleResetToDefaultMenu = async () => {
    if (window.confirm('確定要將菜單重設為「悟茶道」預設菜單嗎？現有的修改將會被覆蓋。')) {
      await handleSaveMenu(defaultMenu);
      alert('已成功還原為悟茶道預設菜單！');
    }
  };

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    const newCategory: MenuCategory = {
      id: 'cat-' + generateShortId(),
      name: newCatName.trim(),
      items: []
    };
    const updated = {
      ...menu,
      categories: [...menu.categories, newCategory]
    };
    handleSaveMenu(updated);
    setNewCatName('');
  };

  const handleDeleteCategory = (catId: string) => {
    if (!window.confirm('確定要刪除此分類及其所有飲品嗎？')) return;
    const updated = {
      ...menu,
      categories: menu.categories.filter(c => c.id !== catId)
    };
    handleSaveMenu(updated);
  };

  const handleAddItemToCategory = (catId: string) => {
    if (!newItemName.trim()) return;
    
    const newItem: MenuItem = {
      id: 'item-' + generateShortId(),
      name: newItemName.trim(),
      prices: [
        { label: 'L', price: newItemPriceL },
        { label: 'XL', price: newItemPriceXL }
      ]
    };

    const updatedCategories = menu.categories.map(cat => {
      if (cat.id === catId) {
        return {
          ...cat,
          items: [...cat.items, newItem]
        };
      }
      return cat;
    });

    handleSaveMenu({
      ...menu,
      categories: updatedCategories
    });

    setNewItemName('');
    setNewItemPriceL(30);
    setNewItemPriceXL(35);
    setEditingCategory(null);
  };

  const handleDeleteItem = (catId: string, itemId: string) => {
    const updatedCategories = menu.categories.map(cat => {
      if (cat.id === catId) {
        return {
          ...cat,
          items: cat.items.filter(i => i.id !== itemId)
        };
      }
      return cat;
    });

    handleSaveMenu({
      ...menu,
      categories: updatedCategories
    });
  };

  const handleAddAddon = () => {
    if (!newAddonName.trim()) return;
    const newAddon: MenuAddon = {
      name: newAddonName.trim(),
      price: newAddonPrice
    };
    const updated = {
      ...menu,
      addons: [...menu.addons, newAddon]
    };
    handleSaveMenu(updated);
    setNewAddonName('');
    setNewAddonPrice(10);
  };

  const handleDeleteAddon = (addonName: string) => {
    const updated = {
      ...menu,
      addons: menu.addons.filter(a => a.name !== addonName)
    };
    handleSaveMenu(updated);
  };

  // 3. FILTERED ORDERS LIST
  const filteredOrders = orders.filter(o => {
    const matchesStatus = orderFilterStatus === 'all' || o.status === orderFilterStatus;
    const matchesId = o.id.toLowerCase().includes(orderSearchId.toLowerCase());
    return matchesStatus && matchesId;
  });

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto p-2" id="admin-view-root">
      
      {/* Top Admin Navigation Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-blue-600" />
          <h2 className="text-base font-bold text-slate-800">智慧點餐系統管理後台</h2>
        </div>

        {/* Tab switchers */}
        <div className="flex items-center bg-slate-100 rounded-xl p-1.5 shrink-0">
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === 'analytics' 
                ? 'bg-blue-600 text-white shadow' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            數據分析
          </button>
          <button
            onClick={() => setActiveTab('menu')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === 'menu' 
                ? 'bg-blue-600 text-white shadow' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            菜單設定管理
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === 'orders' 
                ? 'bg-blue-600 text-white shadow' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            歷史訂單記錄
          </button>
        </div>
      </div>

      {/* RENDER ACTIVE TAB */}
      
      {/* A. ANALYTICS VIEW */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Bento stats row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm space-y-2">
              <span className="text-sm text-slate-500 font-bold block">今日累積營業額</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-blue-600">${totalRevenue}</span>
                <span className="text-xs text-slate-400 font-medium">(已付/製作中)</span>
              </div>
              <div className="text-xs text-emerald-600 font-bold flex items-center gap-1 bg-emerald-50 w-fit px-2 py-0.5 rounded-md">
                <TrendingUp className="w-4 h-4" />
                <span>+12.4% 比昨日</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm space-y-2">
              <span className="text-sm text-slate-500 font-bold block">累積交易筆數</span>
              <p className="text-3xl font-black font-mono text-slate-800">{totalOrdersCount} 單</p>
              <p className="text-xs text-slate-400 font-medium">含待付款、製作中、已結案</p>
            </div>

            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm space-y-2">
              <span className="text-sm text-slate-500 font-bold block">平均客單消費</span>
              <p className="text-3xl font-black font-mono text-slate-800">${avgOrderValue}</p>
              <p className="text-xs text-slate-400 font-medium">已扣除未付費廢單</p>
            </div>

            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm space-y-2">
              <span className="text-sm text-slate-500 font-bold block">今日完單妥善率</span>
              <p className="text-3xl font-black font-mono text-emerald-600">{completionRate}%</p>
              <p className="text-xs text-slate-400 font-medium">已製作完成比例</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Top items leaderboard */}
            <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm lg:col-span-6 flex flex-col">
              <h3 className="font-bold text-slate-800 text-base mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                <span>熱銷飲品排行榜</span>
              </h3>

              <div className="space-y-3.5 flex-1 justify-center flex flex-col">
                {popularDrinks.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${
                      idx === 0 ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                      idx === 1 ? 'bg-slate-100 text-slate-700' :
                      'bg-slate-50 text-slate-500'
                    }`}>
                      {idx + 1}
                    </span>
                    <span className="text-sm font-bold text-slate-800 flex-1 truncate">{item.name}</span>
                    <div className="w-2/5 bg-slate-100 h-2.5 rounded-full overflow-hidden shrink-0">
                      <div 
                        className="bg-blue-600 h-full rounded-full" 
                        style={{ width: `${(item.qty / (popularDrinks[0]?.qty || 1)) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-mono font-bold text-slate-700 shrink-0 w-10 text-right">
                      {item.qty} 杯
                    </span>
                  </div>
                ))}

                {popularDrinks.length === 0 && (
                  <p className="text-sm text-slate-400 text-center py-8">暫無統計數據</p>
                )}
              </div>
            </div>

            {/* Quick action guidelines */}
            <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl lg:col-span-6 space-y-4">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-500" />
                <span>後台功能速覽與測試說明</span>
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                本系統整合 <strong>Firebase Realtime sync</strong> 技術。當您在<strong>顧客端</strong>完成點餐，櫃台結帳端與廚房後廚端便能即時更新，省去傳統點餐的手動整單流程，大大提升店內運營效率。
              </p>
              <div className="grid grid-cols-2 gap-3.5">
                <div className="bg-white border border-slate-150 p-3.5 rounded-xl">
                  <span className="text-sm font-bold text-slate-800 block mb-1">🔧 菜單維護</span>
                  <p className="text-xs text-slate-500 leading-normal">自由新增系列、商品、價格與配料，更新立刻同步所有平板端。</p>
                </div>
                <div className="bg-white border border-slate-150 p-3.5 rounded-xl">
                  <span className="text-sm font-bold text-slate-800 block mb-1">📊 即時分析</span>
                  <p className="text-xs text-slate-500 leading-normal">自動分析熱銷與營收。店長可於此迅速瀏覽當前妥善率。</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* B. MENU CONFIGURATION VIEW */}
      {activeTab === 'menu' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Categories & items editor */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm lg:col-span-8 flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <h3 className="font-bold text-slate-800 text-base">系列分類與飲品編輯</h3>
              <button
                onClick={handleResetToDefaultMenu}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 border border-slate-200 py-1.5 px-3 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" />
                <span>重設回預設「悟茶道」</span>
              </button>
            </div>

            {/* Add new Category */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-150 mb-5 flex gap-2">
              <input
                type="text"
                placeholder="新增分類名稱 (例如: 冬季限定)"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="flex-1 bg-white border border-slate-200 rounded-lg px-3.5 py-2 text-sm outline-none focus:border-blue-600 text-slate-800"
              />
              <button
                onClick={handleAddCategory}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 rounded-lg transition-colors flex items-center gap-1 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>新增系列</span>
              </button>
            </div>

            {/* List of categories */}
            <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
              {menu.categories.map((category) => (
                <div key={category.id} className="border border-slate-150 rounded-xl p-4 space-y-3 hover:border-slate-200 transition-all">
                  <div className="flex justify-between items-center bg-slate-50 -m-4 mb-0 p-3.5 rounded-t-xl border-b border-slate-150">
                    <span className="font-bold text-sm text-slate-800">{category.name}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditingCategory(editingCategory === category.id ? null : category.id)}
                        className="text-xs font-bold bg-blue-600 text-white px-2.5 py-1 rounded-md"
                      >
                        {editingCategory === category.id ? '取消' : '+ 新增飲品'}
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(category.id)}
                        className="text-red-500 hover:text-red-700 p-1 rounded"
                        title="刪除系列"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Add item to category fields */}
                  {editingCategory === category.id && (
                    <div className="bg-blue-50/50 border border-blue-100 p-3.5 rounded-lg flex flex-wrap gap-2 text-sm">
                      <input
                        type="text"
                        placeholder="商品名稱 (如 鮮奶綠茶)"
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        className="flex-1 bg-white border border-slate-200 rounded-md px-3 py-1.5 text-sm outline-none text-slate-800 min-w-[140px]"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-slate-500 font-bold">L:</span>
                        <input
                          type="number"
                          value={newItemPriceL}
                          onChange={(e) => setNewItemPriceL(parseInt(e.target.value) || 0)}
                          className="w-14 bg-white border border-slate-200 rounded-md px-2 py-1.5 text-sm outline-none text-slate-800"
                        />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-slate-500 font-bold">XL:</span>
                        <input
                          type="number"
                          value={newItemPriceXL}
                          onChange={(e) => setNewItemPriceXL(parseInt(e.target.value) || 0)}
                          className="w-14 bg-white border border-slate-200 rounded-md px-2 py-1.5 text-sm outline-none text-slate-800"
                        />
                      </div>
                      <button
                        onClick={() => handleAddItemToCategory(category.id)}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1.5 px-3 rounded.md transition-colors text-xs"
                      >
                        確認加入
                      </button>
                    </div>
                  )}

                  {/* Items inside category */}
                  <div className="divide-y divide-slate-100">
                    {category.items.map((item) => (
                      <div key={item.id} className="py-2.5 flex justify-between items-center text-sm">
                        <span className="font-bold text-slate-800">{item.name}</span>
                        <div className="flex items-center gap-4">
                          <div className="flex gap-2.5 text-xs font-mono text-slate-600 font-medium">
                            {item.prices.map((p, idx) => (
                              <span key={idx}>
                                {p.label}:<strong className="text-slate-900">${p.price}</strong>
                              </span>
                            ))}
                          </div>
                          <button
                            onClick={() => handleDeleteItem(category.id, item.id)}
                            className="text-slate-400 hover:text-red-500 transition-colors"
                            title="刪除飲品"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {category.items.length === 0 && (
                      <p className="text-xs text-slate-400 py-3 italic text-center">本分類目前尚無飲品</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Addon and Options editor */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Addons Manager */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-800 text-base">配料/加料設定</h3>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="配料"
                  value={newAddonName}
                  onChange={(e) => setNewAddonName(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-600 text-slate-800"
                />
                <input
                  type="number"
                  value={newAddonPrice}
                  onChange={(e) => setNewAddonPrice(parseInt(e.target.value) || 0)}
                  className="w-14 bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-sm outline-none focus:border-blue-600 text-slate-800 text-center font-mono font-bold"
                />
                <button
                  onClick={handleAddAddon}
                  className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg text-xs"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 max-h-[180px] overflow-y-auto pr-1">
                {menu.addons.map((addon, idx) => (
                  <div key={idx} className="py-2.5 flex justify-between items-center text-sm">
                    <span className="font-bold text-slate-800">{addon.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-blue-600 font-bold">+${addon.price}</span>
                      <button 
                        onClick={() => handleDeleteAddon(addon.name)}
                        className="text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Options display */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3.5 text-sm text-slate-600">
              <span className="font-bold text-slate-800 block text-base">系統內建規格選項</span>
              <div>
                <span className="font-bold text-slate-700 block mb-1">甜度層級:</span>
                <p className="font-mono text-slate-700 bg-white border border-slate-150 p-2.5 rounded-lg text-xs font-semibold">
                  {menu.options.sweetness.join(' 、 ')}
                </p>
              </div>
              <div>
                <span className="font-bold text-slate-700 block mb-1">冰塊層級:</span>
                <p className="font-mono text-slate-700 bg-white border border-slate-150 p-2.5 rounded-lg text-xs font-semibold">
                  {menu.options.ice.join(' 、 ')}
                </p>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* C. ORDERS HISTORY VIEW */}
      {activeTab === 'orders' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col min-h-[450px]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
            <h3 className="font-bold text-slate-800 text-base">店內所有點餐訂單記錄</h3>
            
            {/* Filter buttons and Search */}
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                placeholder="搜尋單號 (例如 #1001)"
                value={orderSearchId}
                onChange={(e) => setOrderSearchId(e.target.value)}
                className="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-lg text-sm outline-none text-slate-800 focus:border-blue-600"
              />

              <select
                value={orderFilterStatus}
                onChange={(e) => setOrderFilterStatus(e.target.value)}
                className="bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg text-sm text-slate-700 outline-none focus:border-blue-600 font-medium"
              >
                <option value="all">所有狀態</option>
                <option value="pending_checkout">待付款</option>
                <option value="preparing">製作中</option>
                <option value="completed">已完成</option>
                <option value="cancelled">已取消</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-150 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">單號</th>
                  <th className="py-3.5 px-4">建立時間</th>
                  <th className="py-3.5 px-4">飲品明細與自訂選項</th>
                  <th className="py-3.5 px-4 text-right">總金額</th>
                  <th className="py-3.5 px-4 text-center">目前狀態</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/60">
                    <td className="py-4 px-4 font-bold font-mono text-slate-900 text-base">#{order.id}</td>
                    <td className="py-4 px-4 font-mono text-slate-500 text-xs font-medium">
                      {new Date(order.createdAt).toLocaleString()}
                    </td>
                    <td className="py-4 px-4 space-y-1 max-w-xs md:max-w-md">
                      {order.items.map((i, idx) => (
                        <div key={idx} className="flex flex-wrap gap-1.5 items-center text-xs">
                          <span className="font-bold text-slate-900">{i.name} ({i.priceLabel})</span>
                          <span className="text-slate-500 font-bold">×{i.quantity}</span>
                          <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">{i.sweetness}</span>
                          <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">{i.ice}</span>
                          {i.addons.length > 0 && (
                            <span className="text-blue-600 font-bold">
                              加: {i.addons.map(a => a.name).join(',')}
                            </span>
                          )}
                        </div>
                      ))}
                    </td>
                    <td className="py-4 px-4 text-right font-bold font-mono text-blue-600 text-base">${order.totalAmount}</td>
                    <td className="py-4 px-4 text-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        order.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        order.status === 'preparing' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                        order.status === 'pending_checkout' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                        'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}>
                        {
                          order.status === 'completed' ? '已完成' :
                          order.status === 'preparing' ? '製作中' :
                          order.status === 'pending_checkout' ? '待付款' : '已取消'
                        }
                      </span>
                    </td>
                  </tr>
                ))}

                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-16 text-slate-400 italic">
                      暫無符合條件之點餐單
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
