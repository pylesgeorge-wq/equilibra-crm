import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import pool from '@/lib/db';
import { requireAuth } from '@/lib/apiHelpers';

const STATUS_LABELS = {
  lead: 'Lead', proposta_a_enviar: 'Proposta a Enviar',
  proposta_enviada: 'Proposta Enviada', negociacao: 'Negociação',
  ganho: 'Ganho', perdido: 'Perdido', cancelado: 'Cancelado', standby: 'Standby',
};

export async function GET(request) {
  const { error } = await requireAuth(request);
  if (error) return error;
  try {
    const { rows } = await pool.query(`
      SELECT
        p.project_code, p.nome_projeto, c.razao_social AS cliente,
        p.contato_responsavel, p.status,
        TO_CHAR(p.data_recebimento, 'DD/MM/YYYY') AS data_recebimento,
        TO_CHAR(p.prazo_envio_orcamento, 'DD/MM/YYYY') AS prazo_envio,
        TO_CHAR(p.data_envio_proposta, 'DD/MM/YYYY') AS data_envio_proposta,
        p.valor_proposta,
        CASE WHEN COUNT(r.id) > 0 THEN 'Sim' ELSE 'Não' END AS possui_revisao,
        COUNT(r.id)::int AS num_revisoes,
        p.observacoes
      FROM projects p
      LEFT JOIN clients c ON c.id = p.client_id
      LEFT JOIN revisions r ON r.project_id = p.id
      GROUP BY p.id, c.id
      ORDER BY p.project_code
    `);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Pipeline de Propostas');

    const COLS = [
      { key: 'project_code', header: 'Código', width: 12 },
      { key: 'nome_projeto', header: 'Projeto', width: 35 },
      { key: 'cliente', header: 'Cliente', width: 30 },
      { key: 'contato_responsavel', header: 'Responsável', width: 22 },
      { key: 'status', header: 'Status', width: 20 },
      { key: 'data_recebimento', header: 'Recebimento', width: 14 },
      { key: 'prazo_envio', header: 'Prazo Envio', width: 14 },
      { key: 'data_envio_proposta', header: 'Envio Proposta', width: 15 },
      { key: 'valor_proposta', header: 'Valor (R$)', width: 18 },
      { key: 'possui_revisao', header: 'Revisão?', width: 10 },
      { key: 'num_revisoes', header: 'Nº Rev.', width: 8 },
      { key: 'observacoes', header: 'Observações', width: 40 },
    ];

    sheet.columns = COLS;
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A365D' } };
    headerRow.alignment = { horizontal: 'center' };

    const STATUS_BG = {
      ganho: 'FFD4EDDA', perdido: 'FFF8D7DA', cancelado: 'FFF8D7DA',
      negociacao: 'FFCCE5FF', standby: 'FFFFF3CD',
    };

    rows.forEach(row => {
      const r = sheet.addRow({ ...row, status: STATUS_LABELS[row.status] || row.status });
      const bg = STATUS_BG[row.status];
      if (bg) r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      if (row.valor_proposta) r.getCell('valor_proposta').numFmt = 'R$ #,##0.00';
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return new Response(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename=pipeline-equilibra.xlsx',
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro ao gerar exportação' }, { status: 500 });
  }
}
