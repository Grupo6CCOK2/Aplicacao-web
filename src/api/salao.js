import { createApi, request } from './http.js';
import { dataLocal, duracaoEmMinutos, formatarData, paraISO } from '../utils/agenda.js';
import { dadosDaTabela, servicoNoCatalogo } from '../data/servicos.js';
const nomeCompleto = pessoa => [pessoa?.nome, pessoa?.sobrenome].filter(Boolean).join(' ');
const dinheiro = valor => Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const imagem = 'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=800&q=80';
const consultaPublica = createApi({ baseUrl: import.meta.env?.VITE_API_URL || '/api' });
export async function carregarCatalogoPublico() {
  const itens = await consultaPublica('/servicos');
  let extras = {}; try { extras = JSON.parse(localStorage.getItem('fred-servicos-apresentacao') || '{}'); } catch { /* Fotos opcionais. */ }
  return (itens || []).filter(item => servicoNoCatalogo(item.tipoServico)).map(item => ({
    categoria: 'Serviços do salão', ...dadosDaTabela(item.tipoServico), ...extras[item.idServico], id: item.idServico, titulo: item.tipoServico,
    descricao: item.descricao || dadosDaTabela(item.tipoServico)?.descricao || item.tipoServico,
    preco: dinheiro(item.valor), valorNumerico: item.valor, destaque: item.destaque === true, ativo: true,
    imagem: extras[item.idServico]?.imagem || dadosDaTabela(item.tipoServico)?.imagem || imagem,
    duracao: null, profissionaisIds: undefined, profissional: '',
  }));
}
export const api = {
  login: dados => request('/clientes/login', { method: 'POST', body: dados }),
  logout: () => request('/clientes/logout', { method: 'POST' }),
  cliente: id => request(`/clientes/${Number(id)}`),
  dependentes: id => request(`/dependentes/usuario/${Number(id)}`).then(itens => (itens || []).map(item => ({ ...item, id: item.idDependentes }))),
  cadastrarDependente: (usuarioId, dados) => request('/dependentes', { method: 'POST', body: { nome: dados.nome.trim(), parentesco: dados.parentesco, dataNascimento: dados.dataNascimento, fkUsuario: Number(usuarioId) } }),
  alterarStatus: (id, status) => request(`/agendamentos/${Number(id)}/status`, { method: 'PATCH', body: { status } }),
  cadastrar: dados => request('/clientes', { method: 'POST', body: { nome: dados.nome.trim(), sobrenome: dados.sobrenome.trim(), telefone: dados.telefone, email: dados.email.trim().toLowerCase(), senha: dados.senha, ativo: true, dataNascimento: dados.nascimento, dataCadastro: `${dataLocal()}T${new Date().toTimeString().slice(0, 8)}`, tipoUsuario: 0 } }),
  salvarCliente: (original, perfil) => request(`/clientes/${original.id}`, { method: 'PUT', body: { nome: perfil.nome.trim().split(/\s+/)[0], sobrenome: perfil.nome.trim().split(/\s+/).slice(1).join(' ') || original.sobrenome, telefone: perfil.telefone.replace(/\D/g, ''), email: perfil.email.trim().toLowerCase(), senha: perfil.senha, ativo: original.ativo, dataNascimento: original.dataNascimento, dataCadastro: original.dataCadastro, tipoUsuario: original.tipoUsuario } }),
  listarAgenda: () => request('/agendamentos').then(itens => itens || []),
  salvarReserva: (body, id) => request(id == null ? '/agendamentos' : `/agendamentos/${id}`, { method: id == null ? 'POST' : 'PUT', body }),
};
export function perfilDoCliente(cliente) { return { ...cliente, nome: nomeCompleto(cliente), foto: '/avatar.svg', telefone: cliente.telefone || '' }; }
export async function carregarSalao({ incluirClientes = false, usuarioId } = {}) {
  const [funcionariosApi, servicosApi, agendaApi, clientesApi] = await Promise.all([request('/funcionarios'), request('/servicos'), api.listarAgenda(), incluirClientes ? request('/clientes') : Promise.resolve([])]);
  const funcionarios = (funcionariosApi || []).map(item => ({ ...item, id: item.idFuncionario, usuarioId: item.idUsuario, nome: nomeCompleto(item), nomeOriginal: item.nome, cargo: 'Cabeleireiro', status: item.ativo ? 'Ativo' : 'Inativo', especialidades: [], avatar: '/avatar.svg', ocupacao: 0 }));
  const associacoes = await Promise.all(funcionarios.map(async funcionario => ({ funcionario, itens: await request(`/servicos-funcionarios/funcionario/${funcionario.id}`) || [] })));
  let equipeExtras = {}, servicosExtras = {};
  try { equipeExtras = JSON.parse(localStorage.getItem('fred-equipe-apresentacao') || '{}'); servicosExtras = JSON.parse(localStorage.getItem('fred-servicos-apresentacao') || '{}'); } catch { /* Metadados visuais são opcionais. */ }
  for (const grupo of associacoes) {
    grupo.funcionario.especialidades = grupo.itens.map(item => item.servico.tipoServico);
    grupo.funcionario.cargo = equipeExtras[grupo.funcionario.id]?.cargo === 'Cabeleireira' ? 'Cabeleireira' : 'Cabeleireiro';
    grupo.funcionario.avatar = equipeExtras[grupo.funcionario.id]?.avatar || '/avatar.svg';
  }
  const servicos = (servicosApi || []).map((item, index) => {
    const duracoes = {};
    for (const grupo of associacoes) for (const vinculo of grupo.itens) if (vinculo.servico?.tipoServico === item.tipoServico) duracoes[grupo.funcionario.id] = duracaoEmMinutos(vinculo.tempoDuracao);
    const ids = Object.keys(duracoes).map(Number);
    const primeiro = funcionarios.find(funcionario => funcionario.id === ids[0]);
    const tabela = dadosDaTabela(item.tipoServico);
    return { descricao: item.tipoServico, categoria: 'Serviços do salão', destaque: index < 3, imagem, ...tabela, ...servicosExtras[item.idServico], ...(item.descricao != null ? { descricao: item.descricao } : {}), ...(item.destaque != null ? { destaque: item.destaque === true } : {}), id: item.idServico, titulo: item.tipoServico, preco: dinheiro(item.valor), valorNumerico: item.valor, duracao: ids.length ? `${duracoes[ids[0]]} min` : null, duracoesPorProfissional: duracoes, profissionaisIds: ids, profissional: primeiro?.nome || '', ativo: true };
  });
  return { clientes: (clientesApi || []).map(item => ({ ...item, nome: nomeCompleto(item), atendimentos: agendaApi.filter(ag => ag.cliente?.id === item.id).length, status: item.ativo ? 'Ativo' : 'Inativo' })), funcionarios, servicos: servicos.filter(item => servicoNoCatalogo(item.titulo)), servicosAgenda: servicos, agendamentos: agendaApi.map(item => adaptarAgendamento(item, servicos)), dependentes: usuarioId ? await api.dependentes(usuarioId) : [] };
}
export function adaptarAgendamento(item, servicos) {
  const itens = item.itensServico || [];
  const duracao = itens.reduce((total, linha) => { const servico = servicos.find(s => s.id === linha.idServico); return total + Number(servico?.duracoesPorProfissional?.[item.funcionario?.id] || 60); }, 0) || 60;
  return { id: item.id, data: formatarData(item.data), horario: item.horario.slice(0, 5), hora: item.horario.slice(0, 5), status: item.status === 'Concluido' ? 'Concluído' : item.status, clienteId: item.cliente?.id, cliente: nomeCompleto(item.cliente), titular: nomeCompleto(item.cliente), pessoaAtendida: item.dependente?.nome || nomeCompleto(item.cliente), dependenteNome: item.dependente?.nome || '', telefone: item.cliente?.telefone, email: item.cliente?.email, profissionalId: item.funcionario?.id, profissional: nomeCompleto(item.funcionario), dependenteId: item.dependente?.idDependentes ?? null, servico: itens.map(s => s.tipoServico).join(' + '), servicosIds: itens.map(s => s.idServico), duracao: `${duracao} min`, valor: dinheiro(itens.reduce((total, s) => total + Number(s.precoUnitario), 0)) };
}
export function payloadReserva(item, clienteId, status = 'Confirmado') { return { data: paraISO(item.data), horario: `${item.horario || item.hora}:00`, status, fkUsuario: Number(clienteId), fkFuncionario: item.profissionalId, fkDependente: item.dependenteId ?? null, servicosIds: item.servicosIds || [item.servicoId] }; }



