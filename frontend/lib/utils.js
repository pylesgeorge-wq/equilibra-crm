import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const s = (typeof dateStr === 'string' ? dateStr : dateStr.toISOString()).substring(0, 10);
    const [y, m, d] = s.split('-').map(Number);
    return format(new Date(y, m - 1, d), 'dd/MM/yyyy', { locale: ptBR });
  } catch {
    return '—';
  }
}

export function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value));
}

export const STATUS_LABELS = {
  lead: 'Lead',
  proposta_a_enviar: 'Proposta a Enviar',
  proposta_enviada: 'Proposta Enviada',
  negociacao: 'Negociação',
  ganho: 'Ganho',
  perdido: 'Perdido',
  cancelado: 'Cancelado',
  standby: 'Standby',
};

export const STATUS_COLORS = {
  lead: 'bg-gray-100 text-gray-700',
  proposta_a_enviar: 'bg-purple-100 text-purple-700',
  proposta_enviada: 'bg-blue-100 text-blue-700',
  negociacao: 'bg-cyan-100 text-cyan-700',
  ganho: 'bg-green-100 text-green-800',
  perdido: 'bg-red-100 text-red-700',
  cancelado: 'bg-red-200 text-red-800',
  standby: 'bg-yellow-100 text-yellow-800',
};

export const SEGMENTO_LABELS = {
  industria: 'Indústria',
  construcao_civil: 'Construção Civil',
  infraestrutura: 'Infraestrutura',
  mineracao: 'Mineração',
  oleo_e_gas: 'Óleo e Gás',
  agronegocio: 'Agronegócio',
  comercial: 'Comercial',
  outro: 'Outro',
};

export const TIPO_REVISAO_LABELS = {
  orcamento: 'Orçamento',
  escopo_tecnico: 'Escopo Técnico',
  ambos: 'Ambos',
};

export const STATUS_REVISAO_LABELS = {
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  enviada: 'Enviada',
  aprovada: 'Aprovada',
};

export function alertClass(diasRestantes) {
  if (diasRestantes === null || diasRestantes === undefined) return '';
  if (diasRestantes <= 3) return 'bg-red-50 border-red-300';
  if (diasRestantes <= 7) return 'bg-orange-50 border-orange-300';
  return '';
}

export function clsx(...classes) {
  return classes.filter(Boolean).join(' ');
}
