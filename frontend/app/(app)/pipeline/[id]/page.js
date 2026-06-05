'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus, Pencil } from 'lucide-react';
import api from '@/lib/api';
import { formatDate, formatCurrency, STATUS_LABELS, TIPO_REVISAO_LABELS, STATUS_REVISAO_LABELS, clsx } from '@/lib/utils';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import ProjectForm from '@/components/pipeline/ProjectForm';
import RevisionForm from '@/components/revisions/RevisionForm';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);
  const [showEdit, setShowEdit] = useState(false);
  const [showRevision, setShowRevision] = useState(false);
  const [editRevision, setEditRevision] = useState(null);

  async function load() {
    try {
      const [pRes, cRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get('/clients', { params: { limit: 200 } }),
      ]);
      setProject(pRes.data);
      setClients(cRes.data.data);
    } catch { router.push('/pipeline'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [id]);

  if (loading) return <div className="p-8 text-gray-500">Carregando...</div>;
  if (!project) return null;

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <Link href="/pipeline" className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
          <ArrowLeft size={18} className="text-gray-600" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm text-gray-500">{project.project_code}</span>
            <StatusBadge status={project.status} />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mt-0.5">{project.nome_projeto}</h1>
        </div>
        <button onClick={() => setShowEdit(true)} className="btn-secondary flex items-center gap-2 text-sm">
          <Pencil size={14} /> Editar
        </button>
      </div>

      {/* Detalhes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card space-y-3">
          <h2 className="font-semibold text-gray-800">Informações do Projeto</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Cliente</dt><dd className="font-medium text-right">{project.client_razao_social}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">CNPJ</dt><dd>{project.client_cnpj || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Responsável</dt><dd>{project.contato_responsavel || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Recebimento</dt><dd>{formatDate(project.data_recebimento)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Prazo de Envio</dt><dd className={clsx(parseInt(project.dias_restantes_prazo) <= 3 && project.prazo_envio_orcamento ? 'text-red-600 font-semibold' : '')}>{formatDate(project.prazo_envio_orcamento)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Envio da Proposta</dt><dd>{formatDate(project.data_envio_proposta)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Valor</dt><dd className="font-semibold text-gray-900">{formatCurrency(project.valor_proposta)}</dd></div>
            {project.tipo_revisao && <div className="flex justify-between"><dt className="text-gray-500">Tipo de Revisão</dt><dd>{TIPO_REVISAO_LABELS[project.tipo_revisao]}</dd></div>}
          </dl>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-3">Observações</h2>
          <p className="text-sm text-gray-700 whitespace-pre-line">{project.observacoes || 'Nenhuma observação.'}</p>
        </div>
      </div>

      {/* Histórico de status */}
      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-3">Histórico de Status</h2>
        {project.status_history?.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum registro.</p>
        ) : (
          <div className="space-y-2">
            {project.status_history?.map(h => (
              <div key={h.id} className="flex items-center gap-3 text-sm py-2 border-b border-gray-100 last:border-0">
                <span className="text-gray-400 text-xs whitespace-nowrap">{new Date(h.changed_at).toLocaleString('pt-BR')}</span>
                <div className="flex items-center gap-2">
                  {h.status_anterior && <StatusBadge status={h.status_anterior} />}
                  {h.status_anterior && <span className="text-gray-400">→</span>}
                  <StatusBadge status={h.status_novo} />
                </div>
                <span className="text-gray-500">{h.changed_by_name || '—'}</span>
                {h.observacao && <span className="text-gray-400 italic">"{h.observacao}"</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Revisões */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Revisões ({project.revisions?.length || 0})</h2>
          <button onClick={() => setShowRevision(true)} className="btn-primary text-sm flex items-center gap-2">
            <Plus size={14} /> Nova Revisão
          </button>
        </div>
        {project.revisions?.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhuma revisão registrada.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Nº</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Data</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Tipo</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Motivo</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Novo Valor</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {project.revisions.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs">Rev. {String(r.num_revisao).padStart(2,'0')}</td>
                    <td className="px-3 py-2">{formatDate(r.data_revisao)}</td>
                    <td className="px-3 py-2">{TIPO_REVISAO_LABELS[r.tipo_revisao]}</td>
                    <td className="px-3 py-2 text-gray-600 max-w-[200px] truncate">{r.motivo_revisao || '—'}</td>
                    <td className="px-3 py-2 font-medium">
                      {r.novo_valor ? (
                        <span className={r.novo_valor > project.valor_proposta ? 'text-green-600' : 'text-red-600'}>
                          {formatCurrency(r.novo_valor)}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">
                        {STATUS_REVISAO_LABELS[r.status_revisao]}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <button
                        onClick={() => setEditRevision(r)}
                        className="p-1 rounded hover:bg-gray-200 transition-colors text-gray-400 hover:text-gray-700"
                        title="Editar revisão"
                      >
                        <Pencil size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Editar Proposta" size="lg">
        <ProjectForm initial={project} clients={clients} onSaved={() => { setShowEdit(false); load(); }} onCancel={() => setShowEdit(false)} />
      </Modal>

      <Modal isOpen={showRevision} onClose={() => setShowRevision(false)} title="Nova Revisão">
        <RevisionForm projectId={project.id} valorOriginal={project.valor_proposta} onSaved={() => { setShowRevision(false); load(); }} onCancel={() => setShowRevision(false)} />
      </Modal>

      <Modal isOpen={!!editRevision} onClose={() => setEditRevision(null)} title="Editar Revisão">
        {editRevision && (
          <RevisionForm
            projectId={project.id}
            valorOriginal={project.valor_proposta}
            initial={editRevision}
            onSaved={() => { setEditRevision(null); load(); }}
            onCancel={() => setEditRevision(null)}
          />
        )}
      </Modal>
    </div>
  );
}
