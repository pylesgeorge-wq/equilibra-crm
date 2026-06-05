'use client';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import api from '@/lib/api';

const STATUSES = [
  { v: 'lead', l: 'Lead' }, { v: 'proposta_a_enviar', l: 'Proposta a Enviar' },
  { v: 'proposta_enviada', l: 'Proposta Enviada' }, { v: 'negociacao', l: 'Negociação' },
  { v: 'ganho', l: 'Ganho' }, { v: 'perdido', l: 'Perdido' },
  { v: 'cancelado', l: 'Cancelado' }, { v: 'standby', l: 'Standby' },
];

const TIPOS = [
  { v: 'orcamento', l: 'Orçamento' }, { v: 'escopo_tecnico', l: 'Escopo Técnico' }, { v: 'ambos', l: 'Ambos' },
];

function toInputDate(d) {
  if (!d) return '';
  return d.substring(0, 10);
}

export default function ProjectForm({ initial, clients, onSaved, onCancel }) {
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      nome_projeto: initial?.nome_projeto || '',
      client_id: initial?.client_id || '',
      contato_responsavel: initial?.contato_responsavel || '',
      status: initial?.status || 'lead',
      data_recebimento: toInputDate(initial?.data_recebimento),
      prazo_envio_orcamento: toInputDate(initial?.prazo_envio_orcamento),
      data_envio_proposta: toInputDate(initial?.data_envio_proposta),
      valor_proposta: initial?.valor_proposta || '',
      tipo_revisao: initial?.tipo_revisao || '',
      observacoes: initial?.observacoes || '',
    },
  });

  async function onSubmit(data) {
    setError('');
    try {
      const payload = {
        ...data,
        valor_proposta: data.valor_proposta ? parseFloat(String(data.valor_proposta).replace(',', '.')) : null,
        tipo_revisao: data.tipo_revisao || null,
        data_recebimento: data.data_recebimento || null,
        prazo_envio_orcamento: data.prazo_envio_orcamento || null,
        data_envio_proposta: data.data_envio_proposta || null,
      };
      if (initial?.id) {
        await api.put(`/projects/${initial.id}`, payload);
      } else {
        await api.post('/projects', payload);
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="label">Nome do Projeto *</label>
          <input className="input" {...register('nome_projeto', { required: 'Obrigatório' })} />
          {errors.nome_projeto && <p className="text-red-500 text-xs mt-1">{errors.nome_projeto.message}</p>}
        </div>

        <div>
          <label className="label">Cliente *</label>
          <select className="input" {...register('client_id', { required: 'Obrigatório' })}>
            <option value="">Selecionar cliente...</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.razao_social}</option>)}
          </select>
          {errors.client_id && <p className="text-red-500 text-xs mt-1">{errors.client_id.message}</p>}
        </div>

        <div>
          <label className="label">Contato Responsável</label>
          <input className="input" {...register('contato_responsavel')} />
        </div>

        <div>
          <label className="label">Status *</label>
          <select className="input" {...register('status', { required: true })}>
            {STATUSES.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
          </select>
        </div>

        <div>
          <label className="label">Valor da Proposta (R$)</label>
          <input className="input" type="number" step="0.01" min="0" placeholder="0,00" {...register('valor_proposta')} />
        </div>

        <div>
          <label className="label">Data de Recebimento</label>
          <input className="input" type="date" {...register('data_recebimento')} />
        </div>

        <div>
          <label className="label">Prazo de Envio do Orçamento</label>
          <input className="input" type="date" {...register('prazo_envio_orcamento')} />
        </div>

        <div>
          <label className="label">Data de Envio da Proposta</label>
          <input className="input" type="date" {...register('data_envio_proposta')} />
        </div>

        <div>
          <label className="label">Tipo de Revisão</label>
          <select className="input" {...register('tipo_revisao')}>
            <option value="">Nenhuma</option>
            {TIPOS.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="label">Observações / Ações</label>
          <textarea className="input" rows={3} {...register('observacoes')} />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancelar</button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Salvando...' : initial ? 'Salvar Alterações' : 'Criar Proposta'}
        </button>
      </div>
    </form>
  );
}
