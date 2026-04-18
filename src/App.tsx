import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { WarehousePage } from './components/pages/WarehousePage';
import { ProductPage } from './components/pages/ProductPage';
import { InventoryPage } from './components/pages/InventoryPage';
import { SupplierPage } from './components/pages/SupplierPage';
import { CustomerPage } from './components/pages/CustomerPage';
import { EmployeePage } from './components/pages/EmployeePage';
import { OrderPage } from './components/pages/OrderPage';
import { PurchasePage } from './components/pages/PurchasePage';
import { CustomerPaymentPage } from './components/pages/CustomerPaymentPage';
import { SupplierPaymentPage } from './components/pages/SupplierPaymentPage';
import { SetupPage } from './components/pages/SetupPage';
import { NavSection } from './types';

const App: React.FC = () => {
  const [section, setSection] = useState<NavSection>('dashboard');

  const renderPage = () => {
    switch (section) {
      case 'dashboard': return <Dashboard />;
      case 'warehouses': return <WarehousePage />;
      case 'products': return <ProductPage />;
      case 'inventory': return <InventoryPage />;
      case 'suppliers': return <SupplierPage />;
      case 'customers': return <CustomerPage />;
      case 'employees': return <EmployeePage />;
      case 'orders': return <OrderPage />;
      case 'purchases': return <PurchasePage />;
      case 'customer-payments': return <CustomerPaymentPage />;
      case 'supplier-payments': return <SupplierPaymentPage />;
      case 'setup': return <SetupPage />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-950 text-white">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #374151',
            borderRadius: '12px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#6366f1', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />

      <Sidebar active={section} onChange={setSection} />

      <main className="flex-1 min-h-screen overflow-auto">
        <div className="max-w-7xl mx-auto px-6 py-8 lg:pl-8">
          {/* Mobile top padding for hamburger */}
          <div className="lg:hidden h-12" />
          {renderPage()}
        </div>
      </main>
    </div>
  );
};

export default App;
