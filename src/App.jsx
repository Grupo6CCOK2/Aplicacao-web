import { useEffect, useRef, useState } from 'react';
import { api, adaptarAgendamento, carregarCatalogoPublico, carregarSalao, payloadReserva, perfilDoCliente } from './api/salao';
import { horarioDisponivel, paraISO, validarCancelamento, validarStatusAtendimento } from './utils/agenda';
import { servicosIniciais } from './data/servicos';
import { funcionariosIniciais } from './data/funcionarios';
import { request } from './api/http';
import { salvarCatalogo, salvarFuncionario, removerFuncionario } from './api/administracao';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import HomeSections from './components/HomeSections';
import ServicesPage from './components/ServicesPage';
import AuthPage from './components/AuthPage';
import BookingPage from './components/BookingPage';
import ContactPage from './components/ContactPage';
import ClientDashboard from './components/ClientDashboard';
import EmployeeDashboard from './components/EmployeeDashboard';
import Footer from './components/Footer';
import AdminDashboard from './components/AdminDashboard';

const inicioDaArea = usuario => Number(usuario.tipoUsuario) === 2 ? 'admin' : Number(usuario.tipoUsuario) === 1 ? 'funcionario' : 'cliente';
export default function App() {
  const [sessao, setSessao] = useState(null);
  const [paginaAtual, setPaginaAtual] = useState('inicio');
  const [abaClienteInicial, setAbaClienteInicial] = useState('inicio');
  const [paginaPendente, setPaginaPendente] = useState('cliente');
  const [servicoPreSelecionado, setServicoPreSelecionado] = useState('Corte Masculino');
  const [servicos, setServicos] = useState(servicosIniciais);
  const [servicosAgenda, setServicosAgenda] = useState([]);
  const [funcionarios, setFuncionarios] = useState(funcionariosIniciais);
  const [agendamentos, setAgendamentos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [dependentes, setDependentes] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [restaurando, setRestaurando] = useState(() => typeof sessionStorage !== 'undefined' && /^\d+$/.test(sessionStorage.getItem('fred-usuario-id') || ''));
  const [erro, setErro] = useState('');
  const [dadosProntos, setDadosProntos] = useState(false);
  const sessaoAtual = useRef(null);
  const meusAgendamentos = agendamentos.filter(item => item.clienteId === sessao?.id);
  const carregarCatalogo = async () => { try { const itens = await carregarCatalogoPublico(); if (!sessaoAtual.current) setServicos(itens); } catch { /* Mantém a tabela local quando o servidor está indisponível. */ } };
  const recarregar = async () => {
    const identidade = sessaoAtual.current;
    setCarregando(true); setErro('');
    try {
      const dados = await carregarSalao({ incluirClientes: Number(identidade?.tipoUsuario) === 2, usuarioId: identidade?.id });
      if (identidade !== sessaoAtual.current) return;
      setClientes(dados.clientes); setServicos(dados.servicos); setServicosAgenda(dados.servicosAgenda); setFuncionarios(dados.funcionarios); setAgendamentos(dados.agendamentos); setDependentes(dados.dependentes); setDadosProntos(true);
    } catch (error) { setErro(error.message); setDadosProntos(false); }
    finally { setCarregando(false); }
  };
  const limparSessao = () => { sessionStorage.removeItem('fred-usuario-id'); setSessao(null); sessaoAtual.current = null; setAgendamentos([]); setClientes([]); setServicos(servicosIniciais); setFuncionarios(funcionariosIniciais); setDadosProntos(false); setPaginaAtual('login'); };
  useEffect(() => {
    let ativo = true;
    carregarCatalogoPublico().then(itens => { if (ativo && !sessaoAtual.current) setServicos(itens); }).catch(() => {});
    const id = sessionStorage.getItem('fred-usuario-id');
    if (id && /^\d+$/.test(id)) api.cliente(id).then(cliente => { if (ativo) { sessaoAtual.current = cliente; setSessao(cliente); void recarregar(); } }).catch(() => { if (ativo) sessionStorage.removeItem('fred-usuario-id'); }).finally(() => { if (ativo) setRestaurando(false); });
    const expirar = () => { limparSessao(); setErro('Sua sessão expirou. Entre novamente.'); };
    window.addEventListener('fred-session-expired', expirar);
    return () => { ativo = false; window.removeEventListener('fred-session-expired', expirar); };
  }, []);
  const mudarPagina = (pagina, aba = 'inicio') => {
    const protegida = ['agendamento', 'cliente', 'funcionario', 'admin'].includes(pagina);
    if (protegida && !sessao) { setPaginaPendente(pagina); setPaginaAtual('login'); }
    else if ((pagina === 'admin' && Number(sessao?.tipoUsuario) !== 2) || (pagina === 'funcionario' && ![1, 2].includes(Number(sessao?.tipoUsuario)))) { setErro('Essa área está disponível apenas para a equipe autorizada.'); setPaginaAtual(inicioDaArea(sessao)); }
    else { if (pagina === 'cliente') setAbaClienteInicial(aba); setPaginaAtual(pagina); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const entrar = async credenciais => {
    try {
      const login = await api.login(credenciais);
      const cliente = await api.cliente(login.userId);
      sessionStorage.setItem('fred-usuario-id', String(cliente.id)); setSessao(cliente); sessaoAtual.current = cliente; await recarregar();
      const destino = paginaPendente;
      setPaginaAtual(destino === 'agendamento' ? destino : destino === 'cliente' ? inicioDaArea(cliente) : destino === 'admin' && Number(cliente.tipoUsuario) === 2 ? destino : destino === 'funcionario' && [1, 2].includes(Number(cliente.tipoUsuario)) ? destino : inicioDaArea(cliente));
      return { ok: true };
    } catch (error) { return { ok: false, erro: error.message }; }
  };
  const cadastrar = async dados => {
    try { await api.cadastrar(dados); return { ok: true, cadastrado: true }; }
    catch (error) { return { ok: false, erro: error.message }; }
  };
  const sair = async () => { try { await api.logout(); limparSessao(); setDependentes([]); setPaginaAtual('inicio'); setErro(''); void carregarCatalogo(); } catch (error) { setErro(error.message); } };
  const iniciarAgendamento = nome => { if (typeof nome === 'string') setServicoPreSelecionado(nome); mudarPagina('agendamento'); };
  const adicionarAgendamento = async novo => {
    if (!sessao || !dadosProntos) return { ok: false, erro: 'Entre novamente ou aguarde o carregamento da agenda.' };
    try {
      const atuais = (await api.listarAgenda()).map(item => adaptarAgendamento(item, servicosAgenda));
      setAgendamentos(atuais);
      if (!horarioDisponivel(paraISO(novo.data), novo.horario, novo, atuais)) return { ok: false, erro: 'Este horário ficou indisponível. Escolha outro.' };
      const criado = await api.salvarReserva(payloadReserva(novo, sessao.id));
      let salvo = adaptarAgendamento(criado, servicosAgenda);
      setAgendamentos(atuais => [salvo, ...atuais.filter(item => item.id !== salvo.id)]);
      if (criado.status === 'Pendente') {
        try { salvo = adaptarAgendamento(await api.alterarStatus(criado.id, 'Confirmado'), servicosAgenda); setAgendamentos(atuais => atuais.map(item => item.id === salvo.id ? salvo : item)); }
        catch { return { ok: false, erro: 'Sua reserva foi criada como pendente, mas não foi possível confirmar. Consulte Meus agendamentos antes de tentar novamente.' }; }
      }
      return { ok: true };
    } catch (error) { return { ok: false, erro: error.message }; }
  };
  const cancelarAgendamento = async (id, motivo) => {
    try {
      const item = agendamentos.find(ag => ag.id === id && ag.clienteId === sessao?.id);
      const problema = validarCancelamento(item, motivo);
      if (problema) return { ok: false, erro: problema };
      const salvo = adaptarAgendamento(await api.alterarStatus(id, 'Cancelado'), servicosAgenda);
      setAgendamentos(atuais => atuais.map(ag => ag.id === id ? { ...salvo, motivoCancelamento: motivo.trim(), canceladoPor: 'cliente' } : ag));
      return { ok: true };
    } catch (error) { return { ok: false, erro: error.message }; }
  };
  const salvarPerfil = async perfil => {
    try { await api.login({ email: sessao.email, senha: perfil.senha }); const salvo = await api.salvarCliente(sessao, perfil); setSessao(salvo); sessaoAtual.current = salvo; return { ok: true }; }
    catch (error) { return { ok: false, erro: error.message }; }
  };
  const cadastrarDependente = async dados => {
    try { const salvo = await api.cadastrarDependente(sessao.id, dados); setDependentes(atuais => [...atuais, { ...salvo, id: salvo.idDependentes }]); return { ok: true }; }
    catch (error) { return { ok: false, erro: error.message }; }
  };
  const salvarServicos = async novos => {
    try { await salvarCatalogo(novos, servicos, funcionarios); await recarregar(); return { ok: true }; }
    catch (error) { return { ok: false, erro: error.message }; }
  };
  const salvarEquipe = async funcionario => {
    try { await salvarFuncionario(funcionario, funcionarios.find(item => item.id === funcionario.id), servicos); await recarregar(); return { ok: true }; }
    catch (error) { return { ok: false, erro: error.message }; }
  };
  const excluirFuncionario = async id => {
    try { await removerFuncionario(id); await recarregar(); return { ok: true }; }
    catch (error) { return { ok: false, erro: error.message }; }
  };
  const desativarCliente = async id => {
    try { if (id === sessao.id) throw new Error('Não é possível desativar sua própria conta por esta tela.'); await request(`/clientes/${id}`, { method: 'DELETE' }); await recarregar(); return { ok: true }; }
    catch (error) { setErro(error.message); return { ok: false, erro: error.message }; }
  };
  const salvarPerfilFuncionario = async perfil => {
    try { await api.login({ email: sessao.email, senha: perfil.senha }); return await salvarEquipe(perfil); }
    catch (error) { return { ok: false, erro: error.message }; }
  };
  const indisponivel = () => { const mensagem = 'Esta operação ainda depende de suporte no back-end. Nenhuma alteração foi salva.'; setErro(mensagem); return { ok: false, erro: mensagem }; };
  const salvarAgenda = async atualizador => {
    const novos = typeof atualizador === 'function' ? atualizador(agendamentos) : atualizador;
    try {
      for (const item of novos.filter(novo => agendamentos.some(antigo => antigo.id === novo.id && antigo.status !== novo.status))) {
        if (['Confirmado', 'Concluído'].includes(item.status)) {
          const problema = validarStatusAtendimento(agendamentos.find(antigo => antigo.id === item.id), item.status);
          if (problema) throw new Error(problema);
        }
        await api.alterarStatus(item.id, item.status === 'Concluído' ? 'Concluido' : item.status);
      }
      await recarregar(); return { ok: true };
    } catch (error) { setErro(error.message); return { ok: false, erro: error.message }; }
  };
  const interna = ['agendamento', 'cliente', 'funcionario', 'admin'].includes(paginaAtual);
  const perfil = sessao ? perfilDoCliente(sessao) : null;
  const funcionario = funcionarios.find(item => item.usuarioId === sessao?.id) || null;
  return <div>
    <Navbar paginaAtual={paginaAtual} mudarPagina={mudarPagina} usuarioLogado={perfil?.nome} tipoUsuario={sessao?.tipoUsuario} aoSair={sair} />
    {erro && <div className="app-message" role="alert">{erro}{sessao && <button onClick={recarregar}>Tentar novamente</button>}</div>}
    <main>
      {paginaAtual === 'inicio' && <><Hero aoAgendar={iniciarAgendamento} /><HomeSections funcionarios={funcionarios} servicos={servicos} aoVerServicos={() => mudarPagina('servicos')} aoAgendar={iniciarAgendamento} /><ContactPage /></>}
      {paginaAtual === 'servicos' && <ServicesPage servicos={servicos} aoAgendar={iniciarAgendamento} />}
      {['login', 'cadastro'].includes(paginaAtual) && <AuthPage key={paginaAtual} modoInicial={paginaAtual} aoConcluirAuth={entrar} aoConcluirCadastro={cadastrar} />}
      {interna && (restaurando || carregando) && <p className="app-message" role="status">Carregando seus dados...</p>}
      {interna && sessao && dadosProntos && <>
        {paginaAtual === 'agendamento' && <BookingPage key={servicoPreSelecionado} funcionarios={funcionarios} servicos={servicos} servicoInicial={servicoPreSelecionado} dependentes={dependentes} nomeTitular={perfil.nome} aoGerenciarDependentes={() => mudarPagina('cliente', 'perfil')} meusAgendamentos={meusAgendamentos} agendaCompleta={agendamentos} aoVerMeusAgendamentos={() => mudarPagina('cliente', 'agendamentos')} aoAdicionarAgendamento={adicionarAgendamento} />}
        {paginaAtual === 'cliente' && <ClientDashboard key={abaClienteInicial} abaInicial={abaClienteInicial} perfilCliente={perfil} aoSalvarPerfil={salvarPerfil} dependentes={dependentes} aoCadastrarDependente={cadastrarDependente} setDependentes={indisponivel} agendamentos={meusAgendamentos} cancelarAgendamento={cancelarAgendamento} aoIrParaAgendamento={() => mudarPagina('agendamento')} aoSair={sair} integrado />}
        {paginaAtual === 'funcionario' && <EmployeeDashboard funcionario={funcionario} funcionarios={funcionarios} agendamentos={agendamentos} setAgendamentos={salvarAgenda} aoSalvarPerfil={salvarPerfilFuncionario} integrado />}
        {paginaAtual === 'admin' && <AdminDashboard clientesApi={clientes} aoDesativarCliente={desativarCliente} nomeAdministrador={perfil.nome} administradorId={sessao.id} usuarioLogado={perfil.nome} funcionarios={funcionarios} setFuncionarios={indisponivel} servicos={servicos} aoSalvarServicos={salvarServicos} agendamentos={agendamentos} setAgendamentos={salvarAgenda} bloqueios={[]} aoAplicarBloqueio={indisponivel} aoRemoverBloqueio={indisponivel} aoSalvarFuncionario={salvarEquipe} aoExcluirFuncionario={excluirFuncionario} integrado />}
      </>}
    </main>
    {paginaAtual !== 'admin' && <Footer />}
  </div>;
}
