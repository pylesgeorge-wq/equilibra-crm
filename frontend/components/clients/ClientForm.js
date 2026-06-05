'use client';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import api from '@/lib/api';

const SEGMENTOS = [
  { v: 'industria', l: 'Indústria' }, { v: 'construcao_civil', l: 'Construção Civil' },
  { v: 'infraestrutura', l: 'Infraestrutura' }, { v: 'mineracao', l: 'Mineração' },
  { v: 'oleo_e_gas', l: 'Óleo e Gás' }, { v: 'agronegocio', l: 'Agronegócio' },
  { v: 'comercial', l: 'Comercial' }, { v: 'outro', l: 'Outro' },
];

const ESTADOS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

export default function ClientForm({ initial, onSaved, onCancel }) {
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      razao_social: initial?.razao_social || '',
      nome_fantasia: initial?.nome_fantasia || '',
      cnpj: initial?.cnpj || '',
      segmento: initial?.segmento || '',
      contato_principal_nome: initial?.contato_principal_nome || '',
      contato_principal_cargo: initial?.contato_principal_cargo || '',
      contato_principal_telefone: initial?.contato_principal_telefone || '',
      contato_principal_email: initial?.contato_principal_email || '',
      contato_secundario_nome: initial?.contato_secundario_nome || '',
      contato_secundario_cargo: initial?.contato_secundario_cargo || '',
      contato_secundario_telefone: initial?.contato_secundario_telefone || '',
      contato_secundario_email: initial?.contato_secundario_email || '',
      cidade: initial?.cidade || '',
      estado: initial?.estado || '',
      observacoes: initial?.observacoes || '',
    },
  });

  async function onSubmit(data) {
    setError('');
    try {
      if (initial?.id) {
        await api.put(`/clients/${initial.id}`, data);
      } else {
        await api.post('/clients', data);
      }
      onSaved();
    } catch (err) {
      const msgs = err.response?.data?.errors?.map(e => e.msg).join(', ');
      setError(msgs || err.response?.data?.error || 'Erro ao salvar');
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">{error}</div>}

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 w-full">Dados da Empresa</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label">Razão Social *</label>
            <input className="input" {...register('razao_social', { required: 'Obrigatório' })} />
            {errors.razao_social && <p className="text-red-500 text-xs mt-1">{errors.razao_social.message}</p>}
          </div>
          <div>
            <label className="label">Nome Fantasia</label>
            <input className="input" {...register('nome_fantasia')} />
          </div>
          <div>
            <label className="label">CNPJ</label>
            <input className="input" placeholder="XX.XXX.XXX/XXXX-XX" {...register('cnpj')} />
            {errors.cnpj && <p className="text-red-500 text-xs mt-1">{errors.cnpj.message}</p>}
          </div>
          <div>
            <label className="label">Segmento</label>
            <select className="input" {...register('segmento')}>
              <option value="">Selecionar...</option>
              {SEGMENTOS.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Cidade</label>
            <input className="input" {...register('cidade')} />
          </div>
          <div>
            <label className="label">Estado</label>
            <select className="input" {...register('estado')}>
              <option value="">UF</option>
              {ESTADOS.map(uf => <option key={uf} value={uf}>{uf}</option>)}
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 w-full">Contato Principal</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label">Nome</label>
            <input className="input" {...register('contato_principal_nome')} />
          </div>
          <div>
            <label className="label">Cargo</label>
            <input className="input" {...register('contato_principal_cargo')} />
          </div>
          <div>
            <label className="label">Telefone</label>
            <input className="input" placeholder="(XX) XXXXX-XXXX" {...register('contato_principal_telefone')} />
          </div>
          <div>
            <label className="label">E-mail</label>
            <input className="input" type="email" {...register('contato_principal_email')} />
            {errors.contato_principal_email && <p className="text-red-500 text-xs mt-1">{errors.contato_principal_email.message}</p>}
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 w-full">Contato Secundário (opcional)</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label">Nome</label>
            <input className="input" {...register('contato_secundario_nome')} />
          </div>
          <div>
            <label className="label">Cargo</label>
            <input className="input" {...register('contato_secundario_cargo')} />
          </div>
          <div>
            <label className="label">Telefone</label>
            <input className="input" placeholder="(XX) XXXXX-XXXX" {...register('contato_secundario_telefone')} />
          </div>
          <div>
            <label className="label">E-mail</label>
            <input className="input" type="email" {...register('contato_secundario_email')} />
          </div>
        </div>
      </fieldset>

      <div>
        <label className="label">Observações</label>
        <textarea className="input" rows={3} {...register('observacoes')} />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancelar</button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Salvando...' : initial ? 'Salvar Alterações' : 'Criar Cliente'}
        </button>
      </div>
    </form>
  );
}
