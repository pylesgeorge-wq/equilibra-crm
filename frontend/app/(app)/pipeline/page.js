'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Search, Download, ChevronUp, ChevronDown, X } from 'lucide-react';
import api from '@/lib/api';
import { formatDate, formatCurrency, STATUS_LABELS, clsx } from '@/lib/utils';
import StatusBadge from '@/components/ui/StatusBadge';
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import ProjectForm from '@/components/pipeline/ProjectForm';

const STATUSES = ['lead','proposta_a_enviar','proposta_enviada','negociacao','ganho','perdido','cancelado','standby'];

export default function PipelinePage() {
  const [projects, setProjects] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [filters, setFilters] = useState({ search: '', status: '', client_id: '' });
  const [sort, setSort] = useState({ col: 'created_at', order: 'desc' });
  const [clients, setClients] = useState([]);

  const LIMIT = 20;

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT, sort: sort.col, order: sort.order };
      if (filters.search) params.search = filters.search;
      if (filters.status) params.status = filters.status;
      if (filters.client_id) params.client_id = filters.client_id;
      const { data } = await api.get('/projects', { params });
      setProjects(data.data);
      setTotal(data.total);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [page, filters, sort]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);
  useEffect(() => {
    api.get('/clients', { params: { limit: 200 } }).then(r => setClients(r.data.data)).catch(console.error);
  }, []);

  function toggleSort(col) {
    setSort(s => s.col === col ? { col, order: s.order === 'asc' ? 'desc' : 'asc' } : { col, order: 'asc' });
    setPage(1);
  }

  function SortIcon({ col }) {
    if (sort.col !== col) return <ChevronUp size={12} className="text-gray-300" />;
    return sort.order === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />;
  }

  async function handleExport() {
    const response = await api.get('/projects/export', { responseType: 'blob' });
    const url = URL.createObjectURL(response.data);
    const a = document.createElement('a'); a.href = url; a.download = 'pipeline-equilibra.xlsx'; a.click();
    URL.revokeObjectURL(url);
  }

  function alertRowClass(row) {
    const d = parseInt(row.dias_restantes_prazo);
    if (!row.prazo_envio_orcamento || !['lead','proposta_a_enviar'].includes(row.status)) return '';
    if (d <= 3) return 'bg-red-50';
    if (d <= 7) return 'bg-orange-50';
    return '';
  }

  function handleSaved() {
    setShowForm(false);
    setEditProject(null);
    fetchProjects();
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pipeline de Propostas</h1>
          <p className="text-gray-500 text-sm mt-0.5">{total} proposta(s) encontrada(s)</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn-secondary flex items-center gap-2 text-sm">
            <Download size={16} /> Exportar
          </button>
          <button onClick={() => { setEditProject(null); setShowForm(true); }} className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={16} /> Nova Proposta
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="card p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              className="input pl-9"
              placeholder="Buscar por projeto, cliente ou código..."
              value={filters.search}
              onChange={e => { setFilters(f => ({ ...f, search: e.target.value })); setPage(1); }}
            />
          </div>
          <select
            className="input w-auto min-w-[180px]"
            value={filters.status}
            onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setPage(1); }}
          >
            <option value="">Todos os status</option>
            {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
          <select
            className="input w-auto min-w-[180px]"
            value={filters.client_id}
            onChange={e => { setFilters(f => ({ ...f, client_id: e.target.value })); setPage(1); }}
          >
            <option value="">Todos os clientes</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.razao_social}</option>)}
          </select>
          {(filters.search || filters.status || filters.client_id) && (
            <button onClick={() => { setFilters({ search: '', status: '', client_id: '' }); setPage(1); }} className="btn-secondary text-sm flex items-center gap-1">
              <X size={14} /> Limpar
            </button>
          )}
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {[
                  ['project_code', 'Código'],
                  ['nome_projeto', 'Projeto'],
                  ['client_razao_social', 'Cliente'],
                  ['status', 'Status'],
                  ['prazo_envio_orcamento', 'Prazo Envio'],
                  ['dias_restantes_prazo', 'Dias Restantes'],
                  ['data_envio_proposta', 'Envio Proposta'],
                  ['valor_proposta', 'Valor'],
                ].map(([col, label]) => (
                  <th
                    key={col}
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-900 whitespace-nowrap"
                    onClick={() => toggleSort(col)}
                  >
                    <span className="flex items-center gap-1">{label} <SortIcon col={col} /></span>
                  </th>
                ))}
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Revisões</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">Carregando...</td></tr>
              ) : projects.length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">Nenhuma proposta encontrada.</td></tr>
              ) : projects.map(p => (
                <tr key={p.id} className={clsx('hover:bg-gray-50 transition-colors', alertRowClass(p))}>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600 whitespace-nowrap">{p.project_code}</td>
                  <td className="px-4 py-3 font-medium text-gray-900 max-w-[220px] truncate">{p.nome_projeto}</td>
                  <td className="px-4 py-3 text-gray-600 max-w-[160px] truncate">{p.client_razao_social}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(p.prazo_envio_orcamento)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {p.dias_restantes_prazo !== null ? (
                      <span className={clsx('font-medium', parseInt(p.dias_restantes_prazo) <= 3 ? 'text-red-600' : parseInt(p.dias_restantes_prazo) <= 7 ? 'text-orange-600' : 'text-gray-600')}>
                        {p.dias_restantes_prazo === '0' ? 'Hoje' : `${p.dias_restantes_prazo}d`}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(p.data_envio_proposta)}</td>
                  <td className="px-4 py-3 text-gray-900 font-medium whitespace-nowrap">{formatCurrency(p.valor_proposta)}</td>
                  <td className="px-4 py-3 text-center">
                    {parseInt(p.num_revisoes) > 0 && (
                      <span className="bg-purple-100 text-purple-700 text-xs font-medium px-2 py-0.5 rounded-full">
                        {p.num_revisoes} rev.
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <Link href={`/pipeline/${p.id}`} className="text-xs text-brand-700 hover:underline font-medium">Ver</Link>
                      <button
                        onClick={() => { setEditProject(p); setShowForm(true); }}
                        className="text-xs text-gray-500 hover:text-gray-900 font-medium"
                      >Editar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={total} limit={LIMIT} onChange={setPage} />
      </div>

      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditProject(null); }} title={editProject ? 'Editar Proposta' : 'Nova Proposta'} size="lg">
        <ProjectForm initial={editProject} clients={clients} onSaved={handleSaved} onCancel={() => { setShowForm(false); setEditProject(null); }} />
      </Modal>
    </div>
  );
}
