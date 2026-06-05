'use client';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

const TIPOS = [
  { v: 'orcamento', l: 'Orçamento' }, { v: 'escopo_tecnico', l: 'Escopo Técnico' }, { v: 'ambos', l: 'Ambos' },
];
const STATUS_REV = [
  { v: 'pendente', l: 'Pendente' }, { v: 'em_andamento', l: 'Em andamento' },
  { v: 'enviada', l: 'Enviada' }, { v: 'aprovada', l: 'Aprovada' },
];

function toInputDate(d) { return d ? d.substring(0, 10) : ''; }

export default function RevisionForm({ projectId, valorOriginal, initial, onSaved, onCancel }) {
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      project_id: projectId || initial?.project_id || '',
      data_revisao: toInputDate(initial?.data_revisao),
      tipo_revisao: initial?.tipo_revisao || 'orcamento',
      motivo_revisao: initial?.motivo_revisao || '',
      novo_valor: initial?.novo_valor || '',
      status_revisao: initial?.status_revisao || 'pendente',
      observacoes: initial?.observacoes || '',
    },
  });

  async function onSubmit(data) {
    setError('');
    try {
      const payload = {
        ...data,
        novo_valor: data.novo_valor ? parseFloat(String(data.novo_valor).replace(',', '.')) : null,
        data_revisao: data.data_revisao || null,
      };
      if (initial?.id) {
        await api.put(`/revisions/${initial.id}`, payload);
      } else {
        await api.post('/revisions', payload);
      }
      onSaved();
    } catch (err) {
      const msgs = err.response?.data?.errors?.map(e => e.msg).join(', ');
      setError(msgs || err.response?.data?.error || 'Erro ao salvar');
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">{error}</div>}
      <input type="hidden" {...register('project_id')} />

      {valorOriginal && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 text-sm text-blue-700">
          Valor original da proposta: <strong>{formatCurrency(valorOriginal)}</strong>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="label">Data da Revisão</label>
          <input className="input" type="date" {...register('data_revisao')} />
        </div>

        <div>
          <label className="label">Tipo de Revisão *</label>
          <select className="input" {...register('tipo_revisao', { required: true })}>
            {TIPOS.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
          </select>
        </div>

        <div>
          <label className="label">Novo Valor (R$)</label>
          <input className="input" type="number" step="0.01" min="0" placeholder="Deixe vazio se não aplicável" {...register('novo_valor')} />
        </div>

        <div>
          <label className="label">Status da Revisão</label>
          <select className="input" {...register('status_revisao')}>
            {STATUS_REV.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="label">Motivo da Revisão</label>
          <textarea className="input" rows={2} {...register('motivo_revisao')} />
        </div>

        <div className="sm:col-span-2">
          <label className="label">Observações</label>
          <textarea className="input" rows={2} {...register('observacoes')} />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancelar</button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Salvando...' : initial ? 'Salvar Alterações' : 'Criar Revisão'}
        </button>
      </div>
    </form>
  );
}
