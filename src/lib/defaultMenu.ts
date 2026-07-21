import { MenuConfig } from '../types';

export const defaultMenu: MenuConfig = {
  categories: [
    {
      id: 'cat-1',
      name: '原茶系列',
      items: [
        { id: 'item-101', name: '古早の紅茶', prices: [{ label: 'L', price: 25 }, { label: 'XL', price: 30 }] },
        { id: 'item-102', name: '蔗香綠茶', prices: [{ label: 'L', price: 25 }, { label: 'XL', price: 30 }] },
        { id: 'item-103', name: '二七青', prices: [{ label: 'L', price: 25 }, { label: 'XL', price: 30 }] },
        { id: 'item-104', name: '台灣冬片', prices: [{ label: 'L', price: 25 }, { label: 'XL', price: 30 }] },
        { id: 'item-105', name: '桂香烏龍', prices: [{ label: 'L', price: 25 }, { label: 'XL', price: 30 }] },
        { id: 'item-106', name: '烏龍綠茶', prices: [{ label: 'L', price: 25 }, { label: 'XL', price: 30 }] },
        { id: 'item-107', name: '麥茶', prices: [{ label: 'L', price: 25 }, { label: 'XL', price: 30 }] },
        { id: 'item-108', name: '嬋蜜紅茶', prices: [{ label: 'L', price: 30 }, { label: 'XL', price: 35 }] }
      ]
    },
    {
      id: 'cat-2',
      name: '奶香系列',
      items: [
        { id: 'item-201', name: '奶香紅茶', prices: [{ label: 'L', price: 35 }, { label: 'XL', price: 40 }] },
        { id: 'item-202', name: '奶香綠茶', prices: [{ label: 'L', price: 35 }, { label: 'XL', price: 40 }] },
        { id: 'item-203', name: '奶香青茶', prices: [{ label: 'L', price: 35 }, { label: 'XL', price: 40 }] },
        { id: 'item-204', name: '奶香烏龍', prices: [{ label: 'L', price: 35 }, { label: 'XL', price: 40 }] },
        { id: 'item-205', name: '波霸奶茶', prices: [{ label: 'L', price: 35 }, { label: 'XL', price: 40 }] },
        { id: 'item-206', name: '麥香奶茶', prices: [{ label: 'L', price: 35 }, { label: 'XL', price: 40 }] },
        { id: 'item-207', name: '奶茶の兄弟', prices: [{ label: 'L', price: 50 }, { label: 'XL', price: 55 }] }
      ]
    },
    {
      id: 'cat-3',
      name: '鮮奶系列',
      items: [
        { id: 'item-301', name: '古早の奶茶', prices: [{ label: 'L', price: 40 }, { label: 'XL', price: 45 }] },
        { id: 'item-302', name: '鮮奶紅茶', prices: [{ label: 'L', price: 45 }, { label: 'XL', price: 50 }] },
        { id: 'item-303', name: '鮮奶綠茶', prices: [{ label: 'L', price: 45 }, { label: 'XL', price: 50 }] },
        { id: 'item-304', name: '鮮奶青茶', prices: [{ label: 'L', price: 45 }, { label: 'XL', price: 50 }] },
        { id: 'item-305', name: '鮮奶烏龍', prices: [{ label: 'L', price: 45 }, { label: 'XL', price: 50 }] },
        { id: 'item-306', name: '冬瓜鮮奶', prices: [{ label: 'L', price: 45 }, { label: 'XL', price: 50 }] },
        { id: 'item-307', name: '麥香鮮奶茶', prices: [{ label: 'L', price: 45 }, { label: 'XL', price: 50 }] },
        { id: 'item-308', name: '波霸鮮奶茶', prices: [{ label: 'L', price: 45 }, { label: 'XL', price: 50 }] }
      ]
    },
    {
      id: 'cat-4',
      name: '冬瓜系列',
      items: [
        { id: 'item-401', name: '冬瓜茶', prices: [{ label: 'L', price: 25 }, { label: 'XL', price: 30 }] },
        { id: 'item-402', name: '冬瓜青茶', prices: [{ label: 'L', price: 30 }, { label: 'XL', price: 35 }] },
        { id: 'item-403', name: '冬瓜綠茶', prices: [{ label: 'L', price: 30 }, { label: 'XL', price: 35 }] },
        { id: 'item-404', name: '冬瓜紅茶', prices: [{ label: 'L', price: 30 }, { label: 'XL', price: 35 }] },
        { id: 'item-405', name: '冬瓜麥茶', prices: [{ label: 'L', price: 30 }, { label: 'XL', price: 35 }] },
        { id: 'item-406', name: '冬瓜烏龍', prices: [{ label: 'L', price: 30 }, { label: 'XL', price: 35 }] },
        { id: 'item-407', name: '冬瓜檸檬', prices: [{ label: 'L', price: 35 }, { label: 'XL', price: 40 }] }
      ]
    },
    {
      id: 'cat-5',
      name: '特調系列',
      items: [
        { id: 'item-501', name: '百香QQ綠', prices: [{ label: 'L', price: 55 }, { label: 'XL', price: 60 }] },
        { id: 'item-502', name: '百香QQ青', prices: [{ label: 'L', price: 55 }, { label: 'XL', price: 60 }] },
        { id: 'item-503', name: '金桔檸檬', prices: [{ label: 'L', price: 50 }, { label: 'XL', price: 60 }] },
        { id: 'item-504', name: '梅子綠茶', prices: [{ label: 'L', price: 45 }, { label: 'XL', price: 50 }] },
        { id: 'item-505', name: '梅子青茶', prices: [{ label: 'L', price: 45 }, { label: 'XL', price: 50 }] },
        { id: 'item-506', name: '多多綠茶', prices: [{ label: 'L', price: 45 }, { label: 'XL', price: 55 }] },
        { id: 'item-507', name: '阿華田', prices: [{ label: 'L', price: 50 }, { label: 'XL', price: 55 }] },
        { id: 'item-508', name: '特調咖啡', prices: [{ label: 'L', price: 50 }, { label: 'XL', price: 55 }] },
        { id: 'item-509', name: '芋頭鮮奶', prices: [{ label: 'L', price: 55 }, { label: 'XL', price: 60 }] },
        { id: 'item-510', name: '芋見幸福のㄓㄨ', prices: [{ label: 'L', price: 65 }, { label: 'XL', price: 70 }] },
        { id: 'item-511', name: '冰淇淋紅茶', prices: [{ label: 'L', price: 50 }, { label: 'XL', price: 50 }] },
        { id: 'item-512', name: '冰淇淋綠茶', prices: [{ label: 'L', price: 50 }, { label: 'XL', price: 50 }] }
      ]
    }
  ],
  addons: [
    { name: '珍珠', price: 10 },
    { name: '波霸', price: 10 },
    { name: '椰果', price: 10 },
    { name: '布丁', price: 15 },
    { name: '鮮奶', price: 20 }
  ],
  options: {
    sweetness: ['無糖', '1分糖', '微糖', '半糖', '8分糖', '正常糖'],
    ice: ['溫熱', '常溫', '去冰', '微冰', '少冰', '正常冰']
  },
  updatedAt: new Date().toISOString()
};
