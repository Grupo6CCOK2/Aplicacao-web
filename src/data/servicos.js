const fotoCortes = 'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=800&q=80';
const fotoTratamentos = 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=800&q=80';

// Tabela fornecida pelo salão. Durações e profissionais ainda não foram definidos.
export const servicosIniciais = [
  ['Corte Masculino', 'Cortes', 50],
  ['Corte Feminino', 'Cortes', 60],
  ['Corte Infantil', 'Cortes', 45],
  ['Corte c/ Máquina', 'Cortes', 45],
  ['Corte dos Lados', 'Cortes', 40],
  ['Barba', 'Cortes', 35],
  ['Sobrancelha', 'Cortes', 25],
  ['Pezinho', 'Cortes', 25],
  ['Alisante — Só em cima', 'Alisante', 30],
  ['Alisante — Cabelo todo', 'Alisante', 50],
  ['Luzes — Só em cima', 'Luzes', 70],
  ['Luzes — Cabelo todo', 'Luzes', 100],
].map(([titulo, categoria, valorNumerico], index) => ({
  id: `tabela-${index + 1}`, titulo, categoria, valorNumerico,
  preco: valorNumerico.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
  descricao: categoria === 'Cortes' ? 'Cuidado e acabamento para o seu visual.' : 'Atendimento na região escolhida do cabelo.',
  imagem: categoria === 'Cortes' ? fotoCortes : fotoTratamentos,
  ativo: true, destaque: index < 3, profissional: '', profissionaisIds: [], duracao: null,
}));
export const normalizarServico = titulo => String(titulo || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const dadosDaTabela = titulo => servicosIniciais.find(item => normalizarServico(item.titulo) === normalizarServico(titulo));
// Serviços do banco inicial permanecem apenas nas reservas antigas.
const servicosRetirados = ['Corte de Cabelo', 'Manicure', 'Massagem Relaxante'].map(normalizarServico);
export const servicoNoCatalogo = titulo => !servicosRetirados.includes(normalizarServico(titulo));
export const chaveCatalogo = 'fred-catalogo-servicos-v1';
export function carregarServicos() { return servicosIniciais; }
