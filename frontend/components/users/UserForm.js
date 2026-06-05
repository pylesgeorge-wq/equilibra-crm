'use client';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import api from '@/lib/api';

export default function UserForm({ initial, onSaved, onCancel }) {
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      name: initial?.name || '',
      email: initial?.email || '',
      role: initial?.role || 'colaborador',
      password: '',
    },
  });

  async function onSubmit(data) {
    setError('');
    try {
      const payload = { ...data };
      if (!payload.password) delete payload.password;
      if (initial?.id) {
        await api.put(`/users/${initial.id}`, payload);
      } else {
        await api.post('/users', payload);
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

      <div>
        <label className="label">Nome *</label>
        <input className="input" {...register('name', { required: 'Obrigatório' })} />
        {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
      </div>

      <div>
        <label className="label">E-mail *</label>
        <input className="input" type="email" {...register('email', { required: 'Obrigatório' })} disabled={!!initial} />
        {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
      </div>

      <div>
        <label className="label">Papel *</label>
        <select className="input" {...register('role')}>
          <option value="colaborador">Colaborador</option>
          <option value="admin">Administrador</option>
        </select>
      </div>

      <div>
        <label className="label">{initial ? 'Nova Senha (deixe em branco para não alterar)' : 'Senha *'}</label>
        <input
          className="input"
          type="password"
          placeholder="Mínimo 8 caracteres"
          {...register('password', { validate: v => initial ? true : (v.length >= 8 || 'Mínimo 8 caracteres') })}
        />
        {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancelar</button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Salvando...' : initial ? 'Salvar Alterações' : 'Criar Usuário'}
        </button>
      </div>
    </form>
  );
}
