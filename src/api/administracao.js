import { request } from './http.js';
import { duracaoEmMinutos } from '../utils/agenda.js';
const valor = preco => Number(String(preco).replace(/[^\d,]/g, '').replace(',', '.'));
export const duracaoParaApi = duracao => { const minutos=duracaoEmMinutos(duracao); return `${String(Math.floor(minutos/60)).padStart(2,'0')}:${String(minutos%60).padStart(2,'0')}:00`; };
const rotaVinculo = (funcionario,servico) => `/servicos-funcionarios/funcionario/${funcionario}/servico/${servico}`;
export async function salvarCatalogo(novos, antigos, funcionarios) {
  if (novos.filter(item=>item.ativo!==false&&item.destaque).length>3) throw new Error('Escolha no máximo três serviços para aparecerem na página inicial.');
  const alterados=novos.filter(item=>JSON.stringify(item)!==JSON.stringify(antigos.find(antigo=>antigo.id===item.id)));
  for(const item of alterados) {
    if(item.ativo===false)throw new Error('A API ainda não permite pausar serviços. Nenhuma alteração foi salva.');
    if(item.titulo.length>45||valor(item.preco)<=0)throw new Error('Use um nome com até 45 caracteres e preço maior que zero.');
    if((item.descricao||'').length>45)throw new Error('A descrição deve ter no máximo 45 caracteres, conforme o banco.');
    if(item.profissional&&!funcionarios.some(f=>f.nome===item.profissional))throw new Error('Selecione um profissional cadastrado.');
  }
  const extras=JSON.parse(localStorage.getItem('fred-servicos-apresentacao')||'{}');
  // Libera vagas de destaque antes de aplicar as novas escolhas.
  alterados.sort((a,b)=>Number(Boolean(a.destaque))-Number(Boolean(b.destaque)));
  for(const item of alterados) {
    const antigo=antigos.find(s=>s.id===item.id);
    const salvo=await request(antigo?`/servicos/${item.id}`:'/servicos',{method:antigo?'PUT':'POST',body:{tipoServico:item.titulo,valor:valor(item.preco),descricao:item.descricao,destaque:Boolean(item.destaque)}});
    const anterior=funcionarios.find(f=>f.nome===antigo?.profissional);
    const atual=funcionarios.find(f=>f.nome===item.profissional);
    if(anterior&&anterior.id!==atual?.id)await request(rotaVinculo(anterior.id,salvo.idServico),{method:'DELETE'});
    if(atual) {
      const associado=Boolean(antigo?.profissionaisIds?.includes(atual.id))||anterior?.id===atual.id;
      const duracaoAnterior=antigo?.duracoesPorProfissional?.[atual.id]||antigo?.duracao;
      if(!associado||duracaoEmMinutos(duracaoAnterior)!==duracaoEmMinutos(item.duracao))await request(associado?rotaVinculo(atual.id,salvo.idServico):'/servicos-funcionarios',{method:associado?'PUT':'POST',body:{funcionario:atual.id,servico:salvo.idServico,tempoDuracao:duracaoParaApi(item.duracao)}});
    }
    extras[salvo.idServico]={categoria:item.categoria,imagem:item.imagem};
  }
  localStorage.setItem('fred-servicos-apresentacao',JSON.stringify(extras));
}
export async function salvarFuncionario(funcionario,original,servicos) {
  const removidos=(original?.especialidades||[]).filter(nome=>!funcionario.especialidades.includes(nome));
  const catalogo=removidos.length?await request('/servicos'):[];
  const partes=funcionario.nome.trim().split(/\s+/);
  const body={nome:partes.shift(),sobrenome:partes.join(' '),telefone:funcionario.telefone.replace(/\D/g,''),email:funcionario.email,senha:funcionario.senha,ativo:funcionario.status!=='Inativo',dataNascimento:funcionario.dataNascimento};
  const salvo=await request(original?`/funcionarios/${original.id}`:'/funcionarios',{method:original?'PUT':'POST',body});
  for(const nome of removidos) {const servico=catalogo.find(item=>item.tipoServico===nome);if(servico)await request(rotaVinculo(salvo.idFuncionario,servico.idServico),{method:'DELETE'});}
  for(const nome of funcionario.especialidades.filter(nome=>!original?.especialidades.includes(nome))) {
    const servico=servicos.find(item=>item.titulo===nome);
    if(servico)await request('/servicos-funcionarios',{method:'POST',body:{funcionario:salvo.idFuncionario,servico:servico.id,tempoDuracao:duracaoParaApi(servico.duracao)}});
  }
  const extras=JSON.parse(localStorage.getItem('fred-equipe-apresentacao')||'{}');
  extras[salvo.idFuncionario]={cargo:funcionario.cargo,avatar:funcionario.avatar};
  localStorage.setItem('fred-equipe-apresentacao',JSON.stringify(extras));
  return salvo;
}
export const removerFuncionario=id=>request(`/funcionarios/${id}`,{method:'DELETE'});
