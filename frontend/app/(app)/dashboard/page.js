'use client';
import { useEffect, useState } from 'react';
import { TrendingUp, DollarSign, Send, Award, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import api from '@/lib/api';
import { formatCurrency, formatDate, STATUS_LABELS, clsx } from '@/lib/utils';

const STATUS_CHART_COLORS = {
  lead: '#94a3b8', proposta_a_enviar: '#a78bfa', proposta_enviada: '#60a5fa',
  negociacao: '#22d3ee', ganho: '#4ade80', perdido: '#f87171',
  cancelado: '#ef4444', standby: '#fbbf24',
};

function KpiCard({ label, value, sub, icon: Icon, color = 'blue' }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600', green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600', purple: 'bg-purple-50 text-purple-600',
  };
  return (
    <div className="card flex items-center gap-4">
      <div className={clsx('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0', colors[color])}>
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900 truncate">{value}</p>
        {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(r => setData(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-gray-500">Carregando dashboard...</div>;
  if (!data) return <div className="p-8 text-red-500">Erro ao carregar dados.</div>;

  const { kpis, alerts, by_status, monthly } = data;

  const pieData = by_status.map(s => ({
    name: STATUS_LABELS[s.status] || s.status,
    value: parseInt(s.total),
    color: STATUS_CHART_COLORS[s.status] || '#94a3b8',
  }));

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Visão geral do pipeline comercial</p>
      </div>

      {/* KPIs principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Propostas em Negociação" value={kpis.negociacao} icon={TrendingUp} color="blue" />
        <KpiCard label="Ganhos no Mês" value={kpis.ganhos_mes} sub={formatCurrency(kpis.valor_ganho_mes)} icon={Award} color="green" />
        <KpiCard label="Enviadas no Mês" value={kpis.enviadas_mes} icon={Send} color="purple" />
        <KpiCard label="Taxa de Conversão" value={`${kpis.taxa_conversao}%`} sub="propostas enviadas → ganhas" icon={TrendingUp} color="yellow" />
      </div>

      {/* KPIs de valor */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <KpiCard label="Valor Total em Negociação" value={formatCurrency(kpis.valor_negociacao)} icon={DollarSign} color="blue" />
        <KpiCard label="Valor Ganho no Mês" value={formatCurrency(kpis.valor_ganho_mes)} icon={DollarSign} color="green" />
      </div>

      {/* Status counts */}
      <div className="card">
        <h2 className="text-base font-semibold text-gray-800 mb-4">Propostas por Status</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { key: 'lead', label: 'Lead' },
            { key: 'proposta_a_enviar', label: 'A Enviar' },
            { key: 'proposta_enviada', label: 'Enviada' },
            { key: 'negociacao', label: 'Negociação' },
            { key: 'ganho', label: 'Ganho' },
            { key: 'perdido', label: 'Perdido' },
            { key: 'cancelado', label: 'Cancelado' },
            { key: 'standby', label: 'Standby' },
          ].map(({ key, label }) => (
            <div key={key} className="text-center p-3 rounded-lg bg-gray-50">
              <p className="text-2xl font-bold text-gray-900">{kpis[key] || 0}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Alertas */}
      {alerts.length > 0 && (
        <div className="card border-orange-200">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-orange-500" />
            <h2 className="text-base font-semibold text-gray-800">Alertas de Prazo</h2>
          </div>
          <div className="space-y-2">
            {alerts.map(a => (
              <div
                key={a.id}
                className={clsx(
                  'flex items-center justify-between px-4 py-3 rounded-lg border',
                  a.dias_restantes <= 3 ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'
                )}
              >
                <div>
                  <span className="font-medium text-sm text-gray-900">{a.project_code}</span>
                  <span className="mx-2 text-gray-400">·</span>
                  <span className="text-sm text-gray-700">{a.nome_projeto}</span>
                  <span className="mx-2 text-gray-400">·</span>
                  <span className="text-sm text-gray-500">{a.client_razao_social}</span>
                </div>
                <div className="text-right flex-shrink-0 ml-4">
                  <p className="text-sm font-semibold text-gray-900">{formatDate(a.prazo_envio_orcamento)}</p>
                  <p className={clsx('text-xs font-medium', a.dias_restantes <= 3 ? 'text-red-600' : 'text-orange-600')}>
                    {a.dias_restantes === 0 ? 'Vence hoje' : `${a.dias_restantes} dia(s)`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Gráficos */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Distribuição por Status</h2>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`} labelLine={false}>
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v) => [`${v} proposta(s)`, '']} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Propostas nos Últimos 6 Meses</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthly} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="mes_label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="criadas" name="Criadas" fill="#60a5fa" radius={[4,4,0,0]} />
              <Bar dataKey="ganhas" name="Ganhas" fill="#4ade80" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
