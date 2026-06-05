'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Search, X } from 'lucide-react';
import api from '@/lib/api';
import { SEGMENTO_LABELS } from '@/lib/utils';
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import ClientForm from '@/components/clients/ClientForm';

const SEGMENTOS = Object.entries(SEGMENTO_LABELS);

export default function ClientesPage() {
  const [clients, setClients] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editClient, setEditClient] = useState(null);
  const [filters, setFilters] = useState({ search: '', segmento: '' });
  const LIMIT = 20;

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (filters.search) params.search = filters.search;
      if (filters.segmento) params.segmento = filters.segmento;
      const { data } = await api.get('/clients', { params });
      setClients(data.data);
      setTotal(data.total);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [page, filters]);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  function handleSaved() { setShowForm(false); setEditClient(null); fetchClients(); }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
          <p className="text-gray-500 text-sm mt-0.5">{total} cliente(s) cadastrado(s)</p>
        </div>
        <button onClick={() => { setEditClient(null); setShowForm(true); }} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={16} /> Novo Cliente
        </button>
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              className="input pl-9"
              placeholder="Buscar por razão social, CNPJ..."
              value={filters.search}
              onChange={e => { setFilters(f => ({ ...f, search: e.target.value })); setPage(1); }}
            />
          </div>
          <select className="input w-auto min-w-[180px]" value={filters.segmento} onChange={e => { setFilters(f => ({ ...f, segmento: e.target.value })); setPage(1); }}>
            <option value="">Todos os segmentos</option>
            {SEGMENTOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          {(filters.search || filters.segmento) && (
            <button onClick={() => { setFilters({ search: '', segmento: '' }); setPage(1); }} className="btn-secondary text-sm flex items-center gap-1">
              <X size={14} /> Limpar
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Código</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Razão Social</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">CNPJ</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Segmento</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Cidade/UF</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Contato</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Projetos</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Carregando...</td></tr>
              ) : clients.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Nenhum cliente encontrado.</td></tr>
              ) : clients.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{c.client_code}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <div>{c.razao_social}</div>
                    {c.nome_fantasia && <div className="text-xs text-gray-400">{c.nome_fantasia}</div>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.cnpj || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{SEGMENTO_LABELS[c.segmento] || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{c.cidade ? `${c.cidade}/${c.estado}` : '—'}</td>
                  <td className="px-4 py-3">
                    {c.contato_principal_nome && (
                      <div>
                        <div className="text-gray-700 font-medium text-xs">{c.contato_principal_nome}</div>
                        <div className="text-gray-400 text-xs">{c.contato_principal_email}</div>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="bg-brand-100 text-brand-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                      {c.total_projetos || 0}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <Link href={`/clientes/${c.id}`} className="text-xs text-brand-700 hover:underline font-medium">Ver</Link>
                      <button onClick={() => { setEditClient(c); setShowForm(true); }} className="text-xs text-gray-500 hover:text-gray-900 font-medium">Editar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={total} limit={LIMIT} onChange={setPage} />
      </div>

      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditClient(null); }} title={editClient ? 'Editar Cliente' : 'Novo Cliente'} size="lg">
        <ClientForm initial={editClient} onSaved={handleSaved} onCancel={() => { setShowForm(false); setEditClient(null); }} />
      </Modal>
    </div>
  );
}
