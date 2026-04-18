import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { Employee } from '../../types';
import { Table } from '../ui/Table';
import { Modal } from '../ui/Modal';
import { FormField, Input, Button } from '../ui/FormField';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const ROLES = ['Manager', 'Sales Rep', 'Warehouse Staff', 'Accountant', 'HR', 'IT', 'Driver', 'Other'];
const DEPARTMENTS = ['Sales', 'Warehouse', 'Finance', 'HR', 'IT', 'Logistics', 'Management'];

const empty = (): Omit<Employee, 'id' | 'created_at'> => ({
  name: '', email: '', role: 'Other', department: 'Sales',
});

export const EmployeePage: React.FC = () => {
  const [data, setData] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState(empty());
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data: rows, error } = await supabase.from('employees').select('*').order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    else setData(rows || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(empty()); setModalOpen(true); };
  const openEdit = (item: Employee) => {
    setEditing(item);
    setForm({ name: item.name, email: item.email, role: item.role, department: item.department });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.name || !form.email) return toast.error('Name and email are required');
    setSaving(true);
    if (editing) {
      const { error } = await supabase.from('employees').update(form).eq('id', editing.id);
      if (error) toast.error(error.message);
      else { toast.success('Employee updated'); setModalOpen(false); fetch(); }
    } else {
      const { error } = await supabase.from('employees').insert(form);
      if (error) toast.error(error.message);
      else { toast.success('Employee created'); setModalOpen(false); fetch(); }
    }
    setSaving(false);
  };

  const remove = async (item: Employee) => {
    if (!confirm(`Delete employee "${item.name}"?`)) return;
    const { error } = await supabase.from('employees').delete().eq('id', item.id);
    if (error) toast.error(error.message);
    else { toast.success('Deleted'); fetch(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Employees</h1>
          <p className="text-gray-400 text-sm mt-1">Manage your workforce</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> New Employee</Button>
      </div>

      <Table
        loading={loading}
        data={data}
        onEdit={openEdit}
        onDelete={remove}
        emptyMessage="No employees yet."
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Role', render: e => (
            <span className="px-2 py-0.5 text-xs rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">{e.role}</span>
          )},
          { key: 'department', label: 'Department', render: e => (
            <span className="px-2 py-0.5 text-xs rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">{e.department}</span>
          )},
          { key: 'created_at', label: 'Added', render: e => new Date(e.created_at).toLocaleDateString() },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Employee' : 'New Employee'}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Name" required>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Jane Smith" />
            </FormField>
            <FormField label="Email" required>
              <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="jane@company.com" />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Role">
              <select
                value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </FormField>
            <FormField label="Department">
              <select
                value={form.department}
                onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </FormField>
          </div>
          <div className="flex gap-3 pt-2">
            <Button onClick={save} loading={saving} className="flex-1">{editing ? 'Save Changes' : 'Create'}</Button>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
