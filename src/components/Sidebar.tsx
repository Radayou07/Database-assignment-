import React, { useState } from 'react';
import {
  LayoutDashboard, Warehouse, Package, BarChart3, Truck,
  Users, UserCheck, ShoppingCart, CreditCard, ClipboardList,
  DollarSign, Settings, ChevronLeft, ChevronRight, Menu, X
} from 'lucide-react';
import { NavSection } from '../types';

interface NavItem {
  section: NavSection;
  label: string;
  icon: React.ReactNode;
  group?: string;
}

const NAV_ITEMS: NavItem[] = [
  { section: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { section: 'warehouses', label: 'Warehouses', icon: <Warehouse size={18} />, group: 'Inventory' },
  { section: 'products', label: 'Products', icon: <Package size={18} />, group: 'Inventory' },
  { section: 'inventory', label: 'Stock Levels', icon: <BarChart3 size={18} />, group: 'Inventory' },
  { section: 'suppliers', label: 'Suppliers', icon: <Truck size={18} />, group: 'Supply Chain' },
  { section: 'purchases', label: 'Purchases', icon: <ClipboardList size={18} />, group: 'Supply Chain' },
  { section: 'supplier-payments', label: 'Supplier Payments', icon: <DollarSign size={18} />, group: 'Supply Chain' },
  { section: 'customers', label: 'Customers', icon: <Users size={18} />, group: 'Sales' },
  { section: 'orders', label: 'Orders', icon: <ShoppingCart size={18} />, group: 'Sales' },
  { section: 'customer-payments', label: 'Customer Payments', icon: <CreditCard size={18} />, group: 'Sales' },
  { section: 'employees', label: 'Employees', icon: <UserCheck size={18} />, group: 'HR' },
  { section: 'setup', label: 'Setup', icon: <Settings size={18} /> },
];

interface SidebarProps {
  active: NavSection;
  onChange: (s: NavSection) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ active, onChange }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const groups = Array.from(new Set(NAV_ITEMS.map(i => i.group).filter(Boolean)));

  const renderItem = (item: NavItem) => (
    <button
      key={item.section}
      onClick={() => { onChange(item.section); setMobileOpen(false); }}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all
        ${active === item.section
          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
          : 'text-gray-400 hover:text-white hover:bg-gray-800'
        }
        ${collapsed ? 'justify-center' : ''}
      `}
      title={collapsed ? item.label : undefined}
    >
      <span className="shrink-0">{item.icon}</span>
      {!collapsed && <span className="truncate">{item.label}</span>}
    </button>
  );

  const sidebarContent = (
    <div className={`flex flex-col h-full ${collapsed ? 'w-16' : 'w-64'} transition-all duration-200`}>
      {/* Logo */}
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-4 py-5 border-b border-gray-700`}>
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
              <BarChart3 size={14} className="text-white" />
            </div>
            <span className="font-bold text-white text-sm">InventoryPro</span>
          </div>
        )}
        {collapsed && (
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
            <BarChart3 size={14} className="text-white" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(c => !c)}
          className={`p-1 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors hidden lg:flex ${collapsed ? 'mt-0' : ''}`}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {/* Dashboard (no group) */}
        {NAV_ITEMS.filter(i => !i.group && i.section !== 'setup').map(renderItem)}

        {/* Grouped items */}
        {groups.map(group => (
          <div key={group} className="pt-2">
            {!collapsed && (
              <p className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">{group}</p>
            )}
            {collapsed && <div className="border-t border-gray-700/50 my-2" />}
            {NAV_ITEMS.filter(i => i.group === group).map(renderItem)}
          </div>
        ))}
      </nav>

      {/* Setup at bottom */}
      <div className="px-3 py-4 border-t border-gray-700">
        {renderItem(NAV_ITEMS.find(i => i.section === 'setup')!)}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-gray-900 border border-gray-700 rounded-xl text-gray-400 hover:text-white"
      >
        <Menu size={20} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative bg-gray-900 border-r border-gray-700 flex flex-col">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-white"
            >
              <X size={18} />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col bg-gray-900 border-r border-gray-700 h-screen sticky top-0 shrink-0">
        {sidebarContent}
      </aside>
    </>
  );
};
