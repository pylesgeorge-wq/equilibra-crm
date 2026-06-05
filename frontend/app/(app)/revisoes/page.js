'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import api from '@/lib/api';
import { formatDate, formatCurrency, TIPO_REVISAO_LABELS, STATUS_REVISAO_LABELS } from '@/lib/utils';
import Pagination from '@/components/ui/Pagination';

const TIPOS = Object.entries(TIPO_REVISAO_LABELS);
const STATUS_REV = Object.entries(STATUS_REVISAO_LABELS);

const STATUS_REVISAO_COLORS = {
  pendente: 'bg-gray-100 text-gray-700',
  em_andamento: 'bg-blue-100 text-blue-700',
  enviada: 'bg-purple-100 text-purple-700',
  aprovada: 'bg-green-100 text-green-800',
};

export default function RevisoesPage() {
  const [revisions, setRevisions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ tipo_revisao: '', status_revisao: '' });
  const LIMIT = 20;

  const fetchRevisions = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (filters.tipo_revisao) params.tipo_revisao = filters.tipo_revisao;
      if (filters.status_revisao) params.status_revisao = filters.status_revisao;
      const { data } = await api.get('/revisions', { params });
      setRevisions(data.data);
      setTotal(data.total);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [page, filters]);

  useEffect(() => { fetchRevisions(); }, [fetchRevisions]);

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Revisões de Projetos</h1>
        <p className="text-gray-500 text-sm mt-0.5">{total} revisão(ões) encontrada(s)</p>
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap gap-3">
          <select className="input w-auto min-w-[180px]" value={filters.tipo_revisao} onChange={e => { setFilters(f => ({ ...f, tipo_revisao: e.target.value })); setPage(1); }}>
            <option value="">Todos os tipos</option>
            {TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select className="input w-auto min-w-[180px]" value={filters.status_revisao} onChange={e => { setFilters(f => ({ ...f, status_revisao: e.target.value })); setPage(1); }}>
            <option value="">Todos os status</option>
            {STATUS_REV.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          {(filters.tipo_revisao || filters.status_revisao) && (
            <button onClick={() => { setFilters({ tipo_revisao: '', status_revisao: '' }); setPage(1); }} className="btn-secondary text-sm flex items-center gap-1">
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
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Projeto</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Cliente</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Revisão</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Data</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Tipo</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Valor Original</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Novo Valor</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">Carregando...</td></tr>
              ) : revisions.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">Nenhuma revisão encontrada.</td></tr>
              ) : revisions.map(r => (
                <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs text-gray-400">{r.project_code}</div>
                    <div className="font-medium text-gray-900 max-w-[180px] truncate">{r.nome_projeto}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-600 max-w-[140px] truncate">{r.client_razao_social}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">Rev. {String(r.num_revisao).padStart(2,'0')}</td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(r.data_revisao)}</td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{TIPO_REVISAO_LABELS[r.tipo_revisao]}</td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatCurrency(r.valor_original)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.novo_valor ? (
                      <span className={r.novo_valor > r.valor_original ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                        {formatCurrency(r.novo_valor)}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${STATUS_REVISAO_COLORS[r.status_revisao] || 'bg-gray-100 text-gray-700'}`}>
                      {STATUS_REVISAO_LABELS[r.status_revisao]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/pipeline/${r.project_id}`} className="text-xs text-brand-700 hover:underline font-medium">Ver Projeto</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={total} limit={LIMIT} onChange={setPage} />
      </div>
    </div>
  );
}
