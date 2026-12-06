import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptarAgendamento, payloadReserva, api, carregarSalao, carregarCatalogoPublico } from './salao.js';

test('reserva de dependente mantém responsável, pessoa atendida e ID real no envio', () => {
  const reserva = adaptarAgendamento({ id: 9, data: '2026-12-10', horario: '13:00:00', status: 'Confirmado', cliente: { id: 42, nome: 'Ana', sobrenome: 'Silva' }, funcionario: { id: 7, nome: 'Carlos' }, dependente: { idDependentes: 8, nome: 'Lucas Silva' }, itensServico: [{ idServico: 3, tipoServico: 'Corte', precoUnitario: 50 }] }, [{ id: 3, duracoesPorProfissional: { 7: 45 } }]);
  assert.equal(reserva.clienteId, 42);
  assert.equal(reserva.pessoaAtendida, 'Lucas Silva');
  assert.equal(reserva.titular, 'Ana Silva');
  assert.equal(payloadReserva(reserva, 42).fkDependente, 8);
});

test('catálogo público usa destaque do servidor, inclusive quando o destaque padrão foi retirado', async () => {
  const anterior = globalThis.fetch;
  globalThis.fetch = async () => Response.json([{ idServico: 4, tipoServico: 'Corte Masculino', valor: 50, destaque: false }, { idServico: 5, tipoServico: 'Barba', valor: 35, destaque: true }]);
  try { const itens = await carregarCatalogoPublico(); assert.equal(itens[0].destaque, false); assert.equal(itens[1].destaque, true); assert.equal(itens[0].profissionaisIds, undefined, "catálogo anônimo não deve tratar vínculos ainda não consultados como indisponíveis"); }
  finally { globalThis.fetch = anterior; }
});

test('catálogo novo mantém IDs da API, não inventa duração e preserva reservas de serviços antigos', async () => {
  const anterior = globalThis.fetch;
  const respostas = {
    '/api/funcionarios': [{ idFuncionario: 7, idUsuario: 8, nome: 'Carlos', sobrenome: 'Oliveira', ativo: true }],
    '/api/servicos': [{ idServico: 1, tipoServico: 'Manicure', valor: 30 }, { idServico: 14, tipoServico: 'Corte Masculino', valor: 50 }],
    '/api/agendamentos': [{ id: 9, data: '2026-03-20', horario: '10:30:00', status: 'Confirmado', cliente: { id: 1, nome: 'Ana' }, funcionario: { id: 7, nome: 'Carlos' }, itensServico: [{ idServico: 1, tipoServico: 'Manicure', precoUnitario: 30 }] }],
    '/api/servicos-funcionarios/funcionario/7': [{ tempoDuracao: 30, servico: { tipoServico: 'Manicure' } }],
  };
  globalThis.fetch = async url => { assert.ok(url in respostas, url); return Response.json(respostas[url]); };
  try {
    const dados = await carregarSalao();
    assert.equal(dados.servicos.length, 1);
    assert.equal(dados.servicos[0].id, 14);
    assert.equal(dados.servicos[0].titulo, 'Corte Masculino');
    assert.equal(dados.servicos[0].duracao, null);
    assert.deepEqual(dados.servicos[0].profissionaisIds, []);
    assert.equal(dados.agendamentos[0].servico, 'Manicure');
    assert.equal(dados.agendamentos[0].duracao, '30 min');
  } finally { globalThis.fetch = anterior; }
});
test('reserva usa IDs reais e o enum esperado pelo Java; duração vem do vínculo do funcionário', () => {
  const reserva = adaptarAgendamento({ id: 9, data: '2026-12-02', horario: '13:00:00', status: 'Concluido', cliente: { id: 42, nome: 'Ana', sobrenome: 'Silva' }, funcionario: { id: 7, nome: 'Fred', sobrenome: 'Santos' }, itensServico: [{ idServico: 3, tipoServico: 'Corte', precoUnitario: 80 }] }, [{ id: 3, duracoesPorProfissional: { 7: 90 } }]);
  assert.equal(reserva.duracao, '90 min'); assert.equal(reserva.status, 'Concluído');
  assert.deepEqual(payloadReserva(reserva, 42, 'Cancelado'), { data: '2026-12-02', horario: '13:00:00', status: 'Cancelado', fkUsuario: 42, fkFuncionario: 7, fkDependente: null, servicosIds: [3] });
});
test('cadastro envia todos os campos obrigatórios do DTO e sempre cria cliente comum', async () => {
  const anterior = globalThis.fetch;
  let body;
  globalThis.fetch = async (_, options) => { body = JSON.parse(options.body); return Response.json({ id: 1 }, { status: 201 }); };
  try { await api.cadastrar({ nome: ' Ana ', sobrenome: ' Silva ', telefone: '11987654321', email: 'ANA@EXEMPLO.COM', senha: 'Abc123', nascimento: '2000-01-01', tipoUsuario: 2 }); }
  finally { globalThis.fetch = anterior; }
  assert.equal(body.tipoUsuario, 0); assert.equal(body.ativo, true); assert.equal(body.dataNascimento, '2000-01-01'); assert.equal(body.email, 'ana@exemplo.com'); assert.match(body.dataCadastro, /^\d{4}-\d{2}-\d{2}T/);
});
