import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Button, FormField, Input } from '../ui/FormField';
import { Database, CheckCircle2, AlertCircle, Copy, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

const SQL_SCHEMA = `-- Run this in your Supabase SQL Editor
-- Go to: https://supabase.com/dashboard → Your Project → SQL Editor

CREATE TABLE IF NOT EXISTS warehouses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL, location TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL, sku TEXT UNIQUE NOT NULL, description TEXT DEFAULT '',
  category TEXT NOT NULL, unit_price NUMERIC(10,2) NOT NULL DEFAULT 0, created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS inventory (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  warehouse_id UUID REFERENCES warehouses(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 0, min_stock_level INTEGER NOT NULL DEFAULT 10,
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS suppliers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT DEFAULT '', address TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS customers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT DEFAULT '', address TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS employees (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL, email TEXT NOT NULL, role TEXT NOT NULL, department TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending', total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  order_date DATE NOT NULL DEFAULT CURRENT_DATE, created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS order_details (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL, unit_price NUMERIC(10,2) NOT NULL
);
CREATE TABLE IF NOT EXISTS customer_payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  amount NUMERIC(12,2) NOT NULL, payment_method TEXT NOT NULL DEFAULT 'cash',
  status TEXT NOT NULL DEFAULT 'pending', payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS purchases (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending', total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  purchase_date DATE NOT NULL DEFAULT CURRENT_DATE, created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS purchase_details (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  purchase_id UUID REFERENCES purchases(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL, unit_price NUMERIC(10,2) NOT NULL
);
CREATE TABLE IF NOT EXISTS supplier_payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  purchase_id UUID REFERENCES purchases(id) ON DELETE SET NULL,
  amount NUMERIC(12,2) NOT NULL, payment_method TEXT NOT NULL DEFAULT 'bank_transfer',
  status TEXT NOT NULL DEFAULT 'pending', payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS + open policies (demo - restrict in production)
DO $$ DECLARE t TEXT; BEGIN
  FOR t IN SELECT unnest(ARRAY['warehouses','products','inventory','suppliers','customers',
    'employees','orders','order_details','customer_payments','purchases','purchase_details','supplier_payments'])
  LOOP EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    BEGIN EXECUTE format('CREATE POLICY "Allow all" ON %I FOR ALL USING (true) WITH CHECK (true)', t);
    EXCEPTION WHEN duplicate_object THEN NULL; END;
  END LOOP;
END $$;`;

export const SetupPage: React.FC = () => {
  const [url, setUrl] = useState(localStorage.getItem('sb_url') || '');
  const [key, setKey] = useState(localStorage.getItem('sb_key') || '');
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'ok' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const testConnection = async () => {
    if (!url || !key) return toast.error('Enter URL and Anon Key');
    setTesting(true);
    setStatus('idle');
    try {
      const { error } = await supabase.from('warehouses').select('id').limit(1);
      if (error && error.message.includes('does not exist')) {
        setStatus('ok');
        toast.success('Connected! Tables not set up yet — run the SQL below.');
      } else if (error) {
        setStatus('error');
        setErrorMsg(error.message);
      } else {
        setStatus('ok');
        toast.success('Connected successfully!');
      }
    } catch (e) {
      setStatus('error');
      setErrorMsg(String(e));
    }
    setTesting(false);
  };

  const saveCredentials = () => {
    localStorage.setItem('sb_url', url);
    localStorage.setItem('sb_key', key);
    toast.success('Credentials saved. Refresh the page to apply.');
  };

  const copySQL = () => {
    navigator.clipboard.writeText(SQL_SCHEMA);
    toast.success('SQL copied to clipboard!');
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Setup & Configuration</h1>
        <p className="text-gray-400 text-sm mt-1">Connect your Supabase project and initialize the database schema</p>
      </div>

      {/* Step 1: Supabase Credentials */}
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white shrink-0">1</div>
          <h2 className="text-base font-semibold text-white">Supabase Credentials</h2>
        </div>
        <p className="text-sm text-gray-400">
          Get your project URL and anon key from{' '}
          <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline inline-flex items-center gap-1">
            Supabase Dashboard <ExternalLink size={12} />
          </a>{' '}
          → Settings → Data API
        </p>
        <p className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
          ⚠️ In this demo, credentials are read from <code className="font-mono">VITE_SUPABASE_URL</code> and <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> environment variables. 
          Create a <code className="font-mono">.env.local</code> file in your project root with those values.
        </p>
        <div className="space-y-3">
          <FormField label="Supabase Project URL">
            <Input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://xxxx.supabase.co" />
          </FormField>
          <FormField label="Anon Public Key">
            <Input value={key} onChange={e => setKey(e.target.value)} placeholder="eyJhbGci..." type="password" />
          </FormField>
        </div>
        <div className="flex gap-3">
          <Button onClick={testConnection} loading={testing} variant="secondary">
            <Database size={14} /> Test Connection
          </Button>
          <Button onClick={saveCredentials} variant="ghost">Save to localStorage</Button>
        </div>
        {status === 'ok' && (
          <div className="flex items-center gap-2 text-green-400 text-sm">
            <CheckCircle2 size={16} /> Connected successfully
          </div>
        )}
        {status === 'error' && (
          <div className="flex items-start gap-2 text-red-400 text-sm">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Step 2: Database Schema */}
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white shrink-0">2</div>
          <h2 className="text-base font-semibold text-white">Initialize Database Schema</h2>
        </div>
        <p className="text-sm text-gray-400">
          Copy the SQL below and run it in your Supabase{' '}
          <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline inline-flex items-center gap-1">
            SQL Editor <ExternalLink size={12} />
          </a>
          . This creates all 12 tables with proper relationships.
        </p>
        <div className="relative">
          <pre className="bg-gray-950 border border-gray-700 rounded-xl p-4 text-xs text-gray-300 overflow-auto max-h-64 font-mono leading-relaxed">
            {SQL_SCHEMA}
          </pre>
          <button
            onClick={copySQL}
            className="absolute top-3 right-3 p-2 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white rounded-lg transition-colors"
          >
            <Copy size={14} />
          </button>
        </div>
        <Button onClick={copySQL} variant="secondary"><Copy size={14} /> Copy SQL to Clipboard</Button>
      </div>

      {/* Step 3: Tables Overview */}
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white shrink-0">3</div>
          <h2 className="text-base font-semibold text-white">Tables Overview</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { name: 'warehouses', color: 'text-cyan-400 border-cyan-500/20 bg-cyan-500/5' },
            { name: 'products', color: 'text-indigo-400 border-indigo-500/20 bg-indigo-500/5' },
            { name: 'inventory', color: 'text-green-400 border-green-500/20 bg-green-500/5' },
            { name: 'suppliers', color: 'text-yellow-400 border-yellow-500/20 bg-yellow-500/5' },
            { name: 'customers', color: 'text-pink-400 border-pink-500/20 bg-pink-500/5' },
            { name: 'employees', color: 'text-purple-400 border-purple-500/20 bg-purple-500/5' },
            { name: 'orders', color: 'text-blue-400 border-blue-500/20 bg-blue-500/5' },
            { name: 'order_details', color: 'text-blue-300 border-blue-400/20 bg-blue-400/5' },
            { name: 'customer_payments', color: 'text-violet-400 border-violet-500/20 bg-violet-500/5' },
            { name: 'purchases', color: 'text-orange-400 border-orange-500/20 bg-orange-500/5' },
            { name: 'purchase_details', color: 'text-orange-300 border-orange-400/20 bg-orange-400/5' },
            { name: 'supplier_payments', color: 'text-amber-400 border-amber-500/20 bg-amber-500/5' },
          ].map(t => (
            <div key={t.name} className={`px-3 py-2 rounded-lg border font-mono text-xs ${t.color}`}>
              {t.name}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
