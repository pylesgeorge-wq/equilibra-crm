'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Pencil } from 'lucide-react';
import api from '@/lib/api';
import { formatDate, formatCurrency, SEGMENTO_LABELS } from '@/lib/utils';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import ClientForm from '@/components/clients/ClientForm';

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between py-2 border-b border-gray-100 last:border-0 text-sm">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-900 text-right max-w-[60%]">{value || '—'}</dd>
    </div>
  );
}

export default function ClientDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);

  async function load() {
    try {
      const { data } = await api.get(`/clients/${id}`);
      setClient(data);
    } catch { router.push('/clientes'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [id]);

  if (loading) return <div className="p-8 text-gray-500">Carregando...</div>;
  if (!client) return null;

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <Link href="/clientes" className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
          <ArrowLeft size={18} className="text-gray-600" />
        </Link>
        <div className="flex-1">
          <span className="font-mono text-sm text-gray-400">{client.client_code}</span>
          <h1 className="text-xl font-bold text-gray-900">{client.razao_social}</h1>
          {client.nome_fantasia && <p className="text-gray-500 text-sm">{client.nome_fantasia}</p>}
        </div>
        <button onClick={() => setShowEdit(true)} className="btn-secondary flex items-center gap-2 text-sm">
          <Pencil size={14} /> Editar
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-2">Dados da Empresa</h2>
          <dl>
            <InfoRow label="CNPJ" value={client.cnpj} />
            <InfoRow label="Segmento" value={SEGMENTO_LABELS[client.segmento]} />
            <InfoRow label="Cidade/Estado" value={client.cidade ? `${client.cidade}/${client.estado}` : null} />
          </dl>
        </div>

        <div className="card space-y-4">
          <div>
            <h2 className="font-semibold text-gray-800 mb-2">Contato Principal</h2>
            <dl>
              <InfoRow label="Nome" value={client.contato_principal_nome} />
              <InfoRow label="Cargo" value={client.contato_principal_cargo} />
              <InfoRow label="Telefone" value={client.contato_principal_telefone} />
              <InfoRow label="E-mail" value={client.contato_principal_email} />
            </dl>
          </div>
          {client.contato_secundario_nome && (
            <div>
              <h2 className="font-semibold text-gray-800 mb-2">Contato Secundário</h2>
              <dl>
                <InfoRow label="Nome" value={client.contato_secundario_nome} />
                <InfoRow label="Cargo" value={client.contato_secundario_cargo} />
                <InfoRow label="Telefone" value={client.contato_secundario_telefone} />
                <InfoRow label="E-mail" value={client.contato_secundario_email} />
              </dl>
            </div>
          )}
        </div>
      </div>

      {client.observacoes && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-2">Observações</h2>
          <p className="text-sm text-gray-700 whitespace-pre-line">{client.observacoes}</p>
        </div>
      )}

      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-4">Projetos ({client.projects?.length || 0})</h2>
        {client.projects?.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum projeto vinculado.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Código</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Projeto</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Prazo Envio</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Valor</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {client.projects.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs text-gray-500">{p.project_code}</td>
                    <td className="px-3 py-2 font-medium text-gray-900">{p.nome_projeto}</td>
                    <td className="px-3 py-2"><StatusBadge status={p.status} /></td>
                    <td className="px-3 py-2 text-gray-600">{formatDate(p.prazo_envio_orcamento)}</td>
                    <td className="px-3 py-2 text-gray-900 font-medium">{formatCurrency(p.valor_proposta)}</td>
                    <td className="px-3 py-2">
                      <Link href={`/pipeline/${p.id}`} className="text-xs text-brand-700 hover:underline font-medium">Ver</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Editar Cliente" size="lg">
        <ClientForm initial={client} onSaved={() => { setShowEdit(false); load(); }} onCancel={() => setShowEdit(false)} />
      </Modal>
    </div>
  );
}
