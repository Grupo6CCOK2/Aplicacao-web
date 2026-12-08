import AppointmentStatusActions from './AppointmentStatusActions';
import { useState } from "react";
import "./DashboardLayout.css";
import { dataLocal, filtrarAgenda, formatarData, horarioFinal } from "../utils/agenda";
import { deslocarMes, formatarHoras, formatarTaxa, mesValido, nomeDoMes, resumoMensal } from '../utils/dashboard';
import DailyAgenda from "./DailyAgenda";
import ServiceManager from "./ServiceManager";
import FinancialDashboard from "./FinancialDashboard";
import AgendaBlockManager from "./AgendaBlockManager";
import NewEmployeeForm from "./NewEmployeeForm";
import RemoveEmployeeDialog from "./RemoveEmployeeDialog";

export default function AdminDashboard({
  usuarioLogado,
  clientesApi = null,
  aoDesativarCliente,
  nomeAdministrador,
  administradorId,
  somenteConsulta = false,
  integrado = false,
  aoSalvarFuncionario,
  aoExcluirFuncionario,
  servicos,
  aoSalvarServicos,
  funcionarios,
  setFuncionarios,
  agendamentos,
  setAgendamentos,
  bloqueios = [],
  aoAplicarBloqueio,
  aoRemoverBloqueio,
}) {
  const [abaAtiva, setAbaAtiva] = useState("visao-geral");
  const [modoAgendaPessoal, setModoAgendaPessoal] = useState('dia');
  const [mesSelecionado, setMesSelecionado] = useState(() => dataLocal().slice(0, 7));
  const profissionalAdministrador = funcionarios.find(item => item.usuarioId === administradorId);
  const agendaPessoal = integrado
    ? agendamentos.filter(item => profissionalAdministrador && item.profissionalId === profissionalAdministrador.id)
    : agendamentos;
  const [modoFinanceiro, setModoFinanceiro] = useState(false);
  const [clienteFinanceiro, setClienteFinanceiro] = useState(null);
  const abrirFinanceiro = (nome = null) => {
    setClienteFinanceiro(nome);
    setAbaAtiva("visao-geral");
    setModoFinanceiro(true);
    setCadastrandoFuncionario(false);
  };
  const [cadastrandoFuncionario, setCadastrandoFuncionario] = useState(false);
  const [funcionarioEditando, setFuncionarioEditando] = useState(null);
  const [funcionarioRemovendo, setFuncionarioRemovendo] = useState(null);
  const [avisoFuncionario, setAvisoFuncionario] = useState("");

  const resumo = resumoMensal(agendamentos, funcionarios, mesSelecionado);
  const periodo = nomeDoMes(mesSelecionado);
  const [filtroProfissional, setFiltroProfissional] = useState("");

  const [filtrosAplicados, setFiltrosAplicados] = useState({
    busca: "",
  });
  // Lista de Funcionários

  // Lista de Agendamentos


  const agendaFiltrada = filtrarAgenda(
    resumo.agendamentos,
    "",
    filtrosAplicados.busca,
  );
  const [selecao, setSelecao] = useState(null);
  const agendamentoSelecionado = agendamentos.find((item) => item.id === selecao) || null;
  const setAgendamentoSelecionado = (item) => setSelecao(item?.id ?? null);
  const [motivoCancelamento, setMotivoCancelamento] = useState("");
  const trocarMes = mes => {
    if (!mesValido(mes)) return;
    setMesSelecionado(mes);
    setSelecao(null);
    setMotivoCancelamento('');
  };
  const seletorMes = <div className="admin-month-controls">
    <button type="button" aria-label="Mês anterior" disabled={mesSelecionado === '1900-01'} onClick={() => trocarMes(deslocarMes(mesSelecionado, -1))}>←</button>
    <label>Mês e ano<input type="month" min="1900-01" max="9999-12" value={mesSelecionado} onChange={e => trocarMes(e.target.value)} /></label>
    <button type="button" aria-label="Próximo mês" disabled={mesSelecionado === '9999-12'} onClick={() => trocarMes(deslocarMes(mesSelecionado, 1))}>→</button>
    <button type="button" onClick={() => trocarMes(dataLocal().slice(0, 7))}>Mês atual</button>
  </div>;

  // Lista de Clientes
  const [buscaCliente, setBuscaCliente] = useState("");
  const [filtroStatusCliente, setFiltroStatusCliente] = useState("Todos");
  const [clientes, setClientes] = useState(clientesApi || [
    {
      id: 1,
      nome: "Marina Costa",
      telefone: "(11) 98765-4321",
      email: "marina@email.com",
      atendimentos: 12,
      status: "Ativo",
    },
    {
      id: 2,
      nome: "Camila Alves",
      telefone: "(11) 98765-4321",
      email: "camila@email.com",
      atendimentos: 8,
      status: "Ativo",
    },
    {
      id: 3,
      nome: "Ana Lima",
      telefone: "(11) 98765-4321",
      email: "ana@email.com",
      atendimentos: 15,
      status: "Ativo",
    },
    {
      id: 4,
      nome: "Julia Rocha",
      telefone: "(11) 98765-4321",
      email: "julia@email.com",
      atendimentos: 5,
      status: "Ativo",
    },
    {
      id: 5,
      nome: "Carlos Pereira",
      telefone: "(11) 98765-0011",
      email: "carlos@email.com",
      atendimentos: 3,
      status: "Inativo",
    },
  ]);

  const maiorQuantidade = Math.max(1, ...resumo.porMes.map(item => item.quantidade));

  // Funções auxiliares
  const handleCancelarHorario = async () => {
    if (
      agendamentoSelecionado &&
      ["Concluído", "Cancelado"].includes(agendamentoSelecionado.status)
    )
      return;
    if (!agendamentoSelecionado || !motivoCancelamento.trim()) {
      alert("Informe o motivo do cancelamento.");
      return;
    }
    const atualizados = agendamentos.map((ag) =>
      ag.id === agendamentoSelecionado.id
        ? {
            ...ag,
            status: "Cancelado",
            motivoCancelamento: motivoCancelamento.trim(),
          }
        : ag,
    );
    const resultado = await setAgendamentos(atualizados);
    if (resultado?.ok === false) return;
    setAgendamentoSelecionado({
      ...agendamentoSelecionado,
      status: "Cancelado",
      motivoCancelamento: motivoCancelamento.trim(),
    });
    setMotivoCancelamento("");
  };

  const alternarStatusCliente = async (id) => {
    if (integrado) { const cliente = clientes.find(item => item.id === id); if (cliente.status !== 'Ativo') { alert('A reativação ainda depende de suporte no back-end.'); return; } await aoDesativarCliente(id); return; }
    setClientes(
      clientes.map((c) =>
        c.id === id
          ? { ...c, status: c.status === "Ativo" ? "Inativo" : "Ativo" }
          : c,
      ),
    );
  };

  const getBadgeStyle = (status) => {
    if (status === "Confirmado") return styles.badgeBlue;
    if (status === "Em atendimento") return styles.badgeOrange;
    if (status === "Concluído") return styles.badgeGreen;
    if (status === "Cancelado") return styles.badgeRed;
    return styles.badgeYellow;
  };

  const clientesFiltrados = clientes.filter((c) => {
    const matchBusca =
      c.nome.toLowerCase().includes(buscaCliente.toLowerCase()) ||
      c.telefone.includes(buscaCliente);
    const matchStatus =
      filtroStatusCliente === "Todos" || c.status === filtroStatusCliente;
    return matchBusca && matchStatus;
  });

  return (
    <div
      className={`dashboard-layout admin-dashboard ${modoFinanceiro && abaAtiva === "visao-geral" ? "admin-financial-layout" : ""}`}
      style={styles.dashboardLayout}
    >
      {/* SIDEBAR ESQUERDA */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarSection}>
          <span style={styles.sidebarCategory}>ADMINISTRAÇÃO</span>

          <button
            onClick={() => {
              setAbaAtiva("visao-geral");
              setModoFinanceiro(false);
              setCadastrandoFuncionario(false);
            }}
            style={
              abaAtiva === "visao-geral" && !modoFinanceiro
                ? styles.sidebarItemActive
                : styles.sidebarItem
            }
          >
            Visão geral
          </button>

          <button aria-current={abaAtiva === 'minha-agenda' ? 'page' : undefined} onClick={() => { setAbaAtiva('minha-agenda'); setModoFinanceiro(false); }} style={abaAtiva === 'minha-agenda' ? styles.sidebarItemActive : styles.sidebarItem}>Minha agenda</button>

          <button
            onClick={() => {
              setAbaAtiva("agendamentos");
              setCadastrandoFuncionario(false);
            }}
            style={
              abaAtiva === "agendamentos"
                ? styles.sidebarItemActive
                : styles.sidebarItem
            }
          >
            Agenda do salão
          </button>

          <button
            onClick={() => {
              setAbaAtiva("clientes");
              setCadastrandoFuncionario(false);
            }}
            style={
              abaAtiva === "clientes"
                ? styles.sidebarItemActive
                : styles.sidebarItem
            }
          >
            Clientes
          </button>

          <button
            onClick={() => {
              setAbaAtiva("funcionarios");
              setCadastrandoFuncionario(false);
            }}
            style={
              abaAtiva === "funcionarios"
                ? styles.sidebarItemActive
                : styles.sidebarItem
            }
          >
            Funcionários
          </button>

          {[
            ['servicos', 'Serviços'],
            ['bloqueios', 'Bloqueios do salão'],
          ].map(([aba, titulo]) => <button key={aba} onClick={() => { setAbaAtiva(aba); setModoFinanceiro(false); }} style={abaAtiva === aba ? styles.sidebarItemActive : styles.sidebarItem}>{titulo}</button>)}
          <button
            onClick={() => abrirFinanceiro()}
            style={
              abaAtiva === "visao-geral" && modoFinanceiro
                ? styles.sidebarItemActive
                : styles.sidebarItem
            }
          >
            Painel financeiro
          </button>
        </div>

        <div style={styles.sidebarFooter}>
          <span style={styles.footerText}>FRED. • Gestão do salão</span>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <div
        className="dashboard-content"
        style={
          modoFinanceiro && abaAtiva === "visao-geral"
            ? { ...styles.mainContent, minWidth: 0 }
            : styles.mainContent
        }
      >
        {integrado && <p className="agenda-notice">Agendamentos e gráficos mensais usam dados do servidor. A ocupação é uma estimativa de capacidade; o financeiro é demonstrativo.</p>}
        {abaAtiva === "visao-geral" && modoFinanceiro && (
          <FinancialDashboard
            key={clienteFinanceiro || "geral"}
            usuarioLogado={usuarioLogado}
            clienteInicial={clienteFinanceiro}
            aoVoltarClientes={() => {
              setAbaAtiva("clientes");
              setClienteFinanceiro(null);
              setModoFinanceiro(false);
            }}
          />
        )}
        {/* ================= 1. VISÃO GERAL & PAINEL FINANCEIRO ================= */}
        {abaAtiva === "visao-geral" && !modoFinanceiro && (
          <div>
            {/* Cabeçalho */}
            <div style={styles.topHeaderRow}>
              <div>
                <h1 style={styles.pageTitle}>Visão geral do mês</h1>
                <p style={styles.pageSubtitle}>
                  Resultados e agendamentos de {periodo}.
                </p>
              </div>

              <div style={styles.headerRightActions}>
                <button
                  onClick={() => abrirFinanceiro()}
                  className="btn-burgundy"
                >
                  Ver Painel Financeiro →
                </button>
              </div>
            </div>

            {seletorMes}

            {/* Barra de Filtros */}
            <div style={styles.filterCard}>
              <input
                type="text"
                aria-label="Buscar profissional ou cliente na lista do mês"
                value={filtroProfissional}
                onChange={(e) => setFiltroProfissional(e.target.value)}
                style={{ ...styles.filterInput, flex: 1 }}
                placeholder="Buscar na lista do mês por profissional ou cliente..."
              />
              <button
                onClick={() => {
                  setFiltrosAplicados({
                    busca: filtroProfissional,
                  });
                  const resultados = filtrarAgenda(
                    resumo.agendamentos,
                    "",
                    filtroProfissional,
                  );
                  setAgendamentoSelecionado(resultados[0] || null);
                  setMotivoCancelamento("");
                }}
                style={styles.btnDark}
              >
                Buscar na lista
              </button>
              <button
                onClick={() => {
                  setFiltrosAplicados({ busca: "" });
                  setAgendamentoSelecionado(null);
                  setMotivoCancelamento("");
                  setFiltroProfissional("");
                }}
                style={styles.btnText}
              >
                Limpar
              </button>
            </div>

            {/* 4 Cards de Métricas (KPIs) */}
            <div className="dashboard-kpis" style={styles.kpiGrid}>
              <div style={styles.kpiCard}>
                <span style={styles.kpiLabel}>Agendamentos</span>
                <strong style={styles.kpiValue}>{resumo.total}</strong>
                <span style={styles.kpiSub}>em {periodo}</span>
              </div>
              <div style={styles.kpiCard}>
                <span style={styles.kpiLabel}>Concluídos</span>
                <strong style={styles.kpiValue}>
                  {resumo.concluidos}
                </strong>
                <span style={styles.kpiSub}>em {periodo}</span>
              </div>
              <div style={styles.kpiCard}>
                <span style={styles.kpiLabel}>Cancelados</span>
                <strong style={styles.kpiValue}>
                  {resumo.cancelados}
                </strong>
                <span style={styles.kpiSub}>em {periodo}</span>
              </div>
              <div style={styles.kpiCard}>
                <span style={styles.kpiLabel}>Taxa de ocupação</span>
                <strong style={styles.kpiValue}>{formatarTaxa(resumo.ocupacao)}</strong>
                <span style={styles.kpiSub}>{formatarHoras(resumo.minutosOcupados)}h reservadas de {formatarHoras(resumo.capacidadeMinutos)}h disponíveis</span>
              </div>
            </div>
            <p className="admin-capacity-note">Ocupação estimada do mês inteiro: horas reservadas (incluindo concluídos), sem cancelamentos, divididas pela capacidade dos profissionais ativos ou com atendimentos no mês. Terça a sábado, 9h às 20h, com intervalo das 12h às 13h. As durações usam os vínculos atuais dos serviços.</p>

            {/* Gráficos Centrais (Barras + Ocupação por Profissional) */}
            <div className="dashboard-charts" style={styles.chartsGrid}>
              <div style={styles.panelCard}>
                <h3 style={styles.panelTitle}>
                  Agendamentos por mês — {mesSelecionado.slice(0, 4)}
                </h3>
                <p style={styles.kpiSub}>Quantidades reais do ano selecionado, incluindo cancelados. Clique em um mês para consultar.</p>
                <div className="admin-month-chart" role="group" aria-label={`Agendamentos por mês em ${mesSelecionado.slice(0, 4)}`}>
                  {resumo.porMes.map((item) => (
                    <button type="button" className="admin-month-bar" key={item.periodo} aria-pressed={item.periodo === mesSelecionado} aria-label={`${nomeDoMes(item.periodo)}: ${item.quantidade} agendamentos`} onClick={() => trocarMes(item.periodo)}>
                      <strong>{item.quantidade}</strong>
                      <span className="admin-month-bar-track" aria-hidden="true"><span style={{ height: `${item.quantidade / maiorQuantidade * 100}%` }} /></span>
                      <span>{item.mes}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={styles.panelCard}>
                <h3 style={styles.panelTitle}>Ocupação por profissional</h3>
                <p style={styles.kpiSub}>Horas reservadas sobre a capacidade estimada de {periodo}.</p>
                <div style={styles.occupationList}>
                  {resumo.porProfissional.map((f) => (
                    <div key={f.id} style={styles.occupationItem}>
                      <div style={styles.occupationHeader}>
                        <strong style={styles.occName}>{f.nome}</strong>
                        <span style={styles.occPercent}>{formatarTaxa(f.ocupacao)}</span>
                      </div>
                      <div style={styles.progressTrack}>
                        <div
                          style={{
                            ...styles.progressFill,
                            width: `${f.ocupacao}%`,
                          }}
                        />
                      </div>
                      <p style={styles.kpiSub}>{f.agendamentos} agendamentos · {formatarHoras(f.minutosOcupados)}h de {formatarHoras(f.capacidadeMinutos)}h</p>
                    </div>
                  ))}
                  {!resumo.porProfissional.length && <p style={styles.kpiSub}>Nenhum profissional para calcular a capacidade neste mês.</p>}
                </div>
              </div>
            </div>

            {/* Agendamentos do Dia + Cancelamento */}
            <div className="dashboard-details" style={styles.bottomGrid}>
              <div style={styles.panelCard}>
                <div style={styles.panelHeaderRow}>
                  <h3 style={styles.panelTitle}>Agendamentos de {periodo}</h3>
                  <button
                    onClick={() => setAbaAtiva("agendamentos")}
                    style={styles.linkAction}
                  >
                    Ver agenda do salão
                  </button>
                </div>

                <div className="dashboard-table-scroll">
                  <table style={styles.table}>
                    <thead>
                      <tr style={styles.tableHeaderRow}>
                        <th style={styles.th}>DATA</th>
                        <th style={styles.th}>HORA</th>
                        <th style={styles.th}>CLIENTE</th>
                        <th style={styles.th}>PROFISSIONAL</th>
                        <th style={styles.th}>SERVIÇO</th>
                        <th style={styles.th}>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!agendaFiltrada.length && (
                        <tr>
                          <td colSpan="6" style={styles.td}>
                            Nenhum agendamento encontrado neste mês para a busca informada.
                          </td>
                        </tr>
                      )}
                      {agendaFiltrada.map((ag) => (
                        <tr
                          key={ag.id}
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setAgendamentoSelecionado(ag);
                              setMotivoCancelamento("");
                            }
                          }}
                          onClick={() => {
                            setAgendamentoSelecionado(ag);
                            setMotivoCancelamento("");
                          }}
                          style={{
                            ...styles.tr,
                            backgroundColor:
                              agendamentoSelecionado?.id === ag.id
                                ? "var(--bg-cream-strong)"
                                : "#ffffff",
                          }}
                        >
                          <td style={styles.td}>{formatarData(ag.data)}</td>
                          <td style={styles.tdBold}>{ag.hora || ag.horario} às {horarioFinal(ag.hora || ag.horario, ag.duracao)}</td>
                          <td style={styles.tdBold}>{ag.pessoaAtendida || ag.cliente}</td>
                          <td style={styles.td}>{ag.profissional}</td>
                          <td style={styles.td}>{ag.servico}</td>
                          <td style={styles.td}>
                            <span style={getBadgeStyle(ag.status)}>
                              {ag.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Card Lateral Cancelar Horário */}
              <div style={styles.panelCard}>
                <h3 style={styles.panelTitle}>Detalhes do atendimento</h3>
                {agendamentoSelecionado ? (
                  <div>
                    <p style={styles.cancelMeta}>
                      <strong>{agendamentoSelecionado.pessoaAtendida || agendamentoSelecionado.cliente}</strong> •{" "}
                        {formatarData(agendamentoSelecionado.data)} •{" "}
                        {agendamentoSelecionado.hora || agendamentoSelecionado.horario}
                    </p>
                    <AppointmentStatusActions key={agendamentoSelecionado.id} agendamento={agendamentoSelecionado} aoAtualizar={setAgendamentos} />
                    <label style={styles.label}>Motivo do cancelamento *</label>
                    <textarea
                      rows="3"
                      placeholder="Informe o motivo"
                      value={motivoCancelamento}
                      onChange={(e) => setMotivoCancelamento(e.target.value)}
                      style={styles.textarea}
                    />
                    <span style={styles.hintText}>
                      {integrado ? 'O cancelamento é salvo no servidor. Não há envio automático de mensagens.' : 'Cancelamento demonstrativo, sem envio de mensagens.'}
                    </span>
                    <button
                      onClick={handleCancelarHorario}
                      disabled={["Concluído", "Cancelado"].includes(
                        agendamentoSelecionado.status,
                      )}
                      style={{
                        ...styles.btnDark,
                        width: "100%",
                        marginTop: "12px",
                      }}
                    >
                      Confirmar cancelamento
                    </button>
                  </div>
                ) : (
                  <p style={styles.pageSubtitle}>
                    Selecione um horário na tabela.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {abaAtiva === 'minha-agenda' && <>
          <div className="admin-agenda-modes" role="group" aria-label="Visualização da minha agenda">
            <button type="button" aria-pressed={modoAgendaPessoal === 'dia'} onClick={() => setModoAgendaPessoal('dia')}>Dia</button>
            <button type="button" aria-pressed={modoAgendaPessoal === 'geral'} onClick={() => setModoAgendaPessoal('geral')}>Todas as datas</button>
          </div>
          {integrado && !profissionalAdministrador && <p className="agenda-notice" role="status">Você ainda não está cadastrado como profissional para receber agendamentos.</p>}
          <DailyAgenda key={modoAgendaPessoal} geral={modoAgendaPessoal === 'geral'} titulo="Minha agenda" profissional={profissionalAdministrador?.nome || nomeAdministrador || 'Fred Santos'} agendamentos={agendaPessoal} setAgendamentos={setAgendamentos} />
        </>}
        {abaAtiva === 'servicos' && <ServiceManager integrado={integrado} servicos={servicos} aoSalvar={aoSalvarServicos} funcionarios={funcionarios} />}
        {abaAtiva === 'bloqueios' && <div><h1 style={styles.pageTitle}>Bloqueios do salão</h1><p style={styles.pageSubtitle}>Feche um dia inteiro ou uma faixa de horários para todos os profissionais.</p><AgendaBlockManager agenda={agendamentos} bloqueios={bloqueios} aoAplicar={aoAplicarBloqueio} aoRemover={aoRemoverBloqueio} /></div>}
        {/* ================= 2. ABA AGENDAMENTOS ================= */}
        {abaAtiva === "agendamentos" && (
          <div>
            <div style={styles.topHeaderRow}>
              <div>
                <h1 style={styles.pageTitle}>Agenda do salão</h1>
                <p style={styles.pageSubtitle}>
                  Todos os profissionais · {periodo}.
                </p>
              </div>
            </div>

            {seletorMes}

            <div
              className="dashboard-details"
              style={{ ...styles.bottomGrid, marginTop: "24px" }}
            >
              <div style={styles.panelCard}>
                <div className="dashboard-table-scroll">
                  <table style={styles.table}>
                    <thead>
                      <tr style={styles.tableHeaderRow}>
                        <th style={styles.th}>DATA</th>
                        <th style={styles.th}>HORÁRIO</th>
                        <th style={styles.th}>CLIENTE</th>
                        <th style={styles.th}>PROFISSIONAL</th>
                        <th style={styles.th}>SERVIÇO</th>
                        <th style={styles.th}>VALOR</th>
                        <th style={styles.th}>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!resumo.agendamentos.length && <tr><td colSpan="7" style={styles.td}>Nenhum agendamento neste mês.</td></tr>}
                      {resumo.agendamentos.map((ag) => (
                        <tr
                          key={ag.id}
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setAgendamentoSelecionado(ag);
                              setMotivoCancelamento("");
                            }
                          }}
                          onClick={() => {
                            setAgendamentoSelecionado(ag);
                            setMotivoCancelamento("");
                          }}
                          style={{
                            ...styles.tr,
                            backgroundColor:
                              agendamentoSelecionado?.id === ag.id
                                ? "var(--bg-cream-strong)"
                                : "#ffffff",
                          }}
                        >
                          <td style={styles.td}>{ag.data}</td>
                          <td style={styles.tdBold}>{ag.hora || ag.horario} às {horarioFinal(ag.hora || ag.horario, ag.duracao)}</td>
                          <td style={styles.tdBold}>{ag.pessoaAtendida || ag.cliente}</td>
                          <td style={styles.td}>{ag.profissional}</td>
                          <td style={styles.td}>{ag.servico}</td>
                          <td style={styles.td}>{ag.valor}</td>
                          <td style={styles.td}>
                            <span style={getBadgeStyle(ag.status)}>
                              {ag.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div style={styles.panelCard}>
                <h3 style={styles.panelTitle}>Detalhes do atendimento</h3>
                {agendamentoSelecionado ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <span style={styles.kpiLabel}>CLIENTE</span>
                      <strong>{agendamentoSelecionado.pessoaAtendida || agendamentoSelecionado.cliente}</strong>
                      <p style={styles.pageSubtitle}>
                        {agendamentoSelecionado.telefone}
                      </p>
                    </div>
                    <div>
                      <span style={styles.kpiLabel}>PROFISSIONAL</span>
                      <strong>{agendamentoSelecionado.profissional}</strong>
                    </div>
                    <div>
                      <span style={styles.kpiLabel}>SERVIÇO & VALOR</span>
                      <strong>
                        {agendamentoSelecionado.servico} (
                        {agendamentoSelecionado.valor})
                      </strong>
                    </div>
                    <div
                      style={{
                        borderTop: "1px solid var(--border-warm)",
                        paddingTop: "12px",
                      }}
                    >
                      <AppointmentStatusActions key={agendamentoSelecionado.id} agendamento={agendamentoSelecionado} aoAtualizar={setAgendamentos} />
                      <label style={styles.label}>
                        Cancelar agendamento (Motivo *)
                      </label>
                      <input
                        type="text"
                        placeholder="Informe o motivo"
                        value={motivoCancelamento}
                        onChange={(e) => setMotivoCancelamento(e.target.value)}
                        style={{
                          ...styles.filterInput,
                          width: "100%",
                          marginBottom: "10px",
                        }}
                      />
                      <button
                        onClick={handleCancelarHorario}
                        disabled={["Concluído", "Cancelado"].includes(
                          agendamentoSelecionado.status,
                        )}
                        style={{ ...styles.btnDark, width: "100%" }}
                      >
                        Cancelar com motivo
                      </button>
                    </div>
                  </div>
                ) : <p style={styles.pageSubtitle}>Selecione um agendamento na lista para ver os detalhes.</p>}
              </div>
            </div>
          </div>
        )}

        {/* ================= 3. ABA CLIENTES ================= */}
        {abaAtiva === "clientes" && (
          <div>
            <div style={styles.topHeaderRow}>
              <div>
                <h1 style={styles.pageTitle}>Clientes</h1>
                <p style={styles.pageSubtitle}>
                  Encontre e acompanhe seus clientes.
                </p>
              </div>
            </div>

            <div style={styles.filterCard}>
              <input
                type="text"
                placeholder="Buscar por nome ou telefone"
                value={buscaCliente}
                onChange={(e) => setBuscaCliente(e.target.value)}
                style={{ ...styles.filterInput, flex: 1 }}
              />
              <select
                value={filtroStatusCliente}
                onChange={(e) => setFiltroStatusCliente(e.target.value)}
                style={styles.filterInput}
              >
                <option value="Todos">Todos os estados</option>
                <option value="Ativo">Ativo</option>
                <option value="Inativo">Inativo</option>
              </select>
            </div>

            <div style={styles.panelCard}>
              <div
                style={{
                  marginBottom: "14px",
                  fontSize: "0.86rem",
                  fontWeight: 700,
                }}
              >
                {clientesFiltrados.length} clientes encontrados
              </div>

              <div className="dashboard-table-scroll">
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeaderRow}>
                      <th style={styles.th}>CLIENTE</th>
                      <th style={styles.th}>TELEFONE</th>
                      <th style={styles.th}>E-MAIL</th>
                      <th style={styles.th}>ATEND.</th>
                      <th style={styles.th}>STATUS</th>
                      <th style={styles.th}>AÇÕES</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientesFiltrados.map((c) => (
                      <tr
                        key={c.id}
                        className="admin-client-row"
                        onClick={() => abrirFinanceiro(c.nome)}
                        style={styles.tr}
                      >
                        <td style={styles.tdBold}>
                          <button
                            type="button"
                            className="admin-client-open"
                            aria-label={`Ver financeiro de ${c.nome}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              abrirFinanceiro(c.nome);
                            }}
                          >
                            {c.nome}
                            <span>Ver financeiro →</span>
                          </button>
                        </td>
                        <td style={styles.td}>{c.telefone}</td>
                        <td style={styles.td}>{c.email}</td>
                        <td style={styles.td}>{c.atendimentos}</td>
                        <td style={styles.td}>
                          <span
                            style={
                              c.status === "Ativo"
                                ? styles.badgeGreen
                                : styles.badgeRed
                            }
                          >
                            {c.status}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              alternarStatusCliente(c.id);
                            }}
                            style={styles.linkAction}
                          >
                            {c.status === "Ativo" ? "Inativar" : "Reativar"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= 4. ABA FUNCIONÁRIOS (LISTA + CADASTRO) ================= */}
        {abaAtiva === "funcionarios" && !cadastrandoFuncionario && (
          <div>
            <div style={styles.topHeaderRow}>
              <div>
                <h1 style={styles.pageTitle}>Funcionários</h1>
                <p style={styles.pageSubtitle}>
                  Gerencie a equipe, especialidades e acessos do salão.
                </p>
              </div>

              <button
                onClick={() => {
                  setFuncionarioEditando(null);
                  setAvisoFuncionario("");
                  setCadastrandoFuncionario(true);
                }}
                className="btn-burgundy"
              >
                + Novo funcionário
              </button>
            </div>

            {avisoFuncionario && (
              <p className="employee-admin-notice" role="status">
                {avisoFuncionario}
              </p>
            )}
            <div style={{ ...styles.panelCard, marginTop: "24px" }}>
              <div className="dashboard-table-scroll">
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeaderRow}>
                      <th style={styles.th}>PROFISSIONAL</th>
                      <th style={styles.th}>E-MAIL</th>
                      <th style={styles.th}>TELEFONE</th>
                      <th style={styles.th}>ESPECIALIDADES</th>
                      <th style={styles.th}>STATUS</th>
                      <th style={styles.th}>AÇÕES</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!funcionarios.length && (
                      <tr>
                        <td colSpan="6" style={styles.td}>
                          Nenhum funcionário cadastrado.
                        </td>
                      </tr>
                    )}
                    {funcionarios.map((f) => (
                      <tr key={f.id} style={styles.tr}>
                        <td style={styles.td}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "12px",
                            }}
                          >
                            <img
                              src={f.avatar}
                              alt={f.nome}
                              style={styles.avatarSmall}
                            />
                            <div>
                              <strong style={{ display: "block" }}>
                                {f.nome}
                              </strong>
                              <span
                                style={{
                                  fontSize: "0.78rem",
                                  color: "var(--text-muted)",
                                }}
                              >
                                {f.cargo}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td style={styles.td}>{f.email}</td>
                        <td style={styles.td}>{f.telefone}</td>
                        <td style={styles.td}>
                          <div
                            style={{
                              display: "flex",
                              gap: "6px",
                              flexWrap: "wrap",
                            }}
                          >
                            {f.especialidades.map((esp, idx) => (
                              <span key={idx} style={styles.espTag}>
                                {esp}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td style={styles.td}>
                          <span style={styles.badgeGreen}>{f.status}</span>
                        </td>
                        <td style={styles.td}>
                          {integrado && f.usuarioId === administradorId ? <span>Conta administrativa</span> : <div className="employee-row-actions">
                            <button
                              type="button"
                              disabled={somenteConsulta}
                              onClick={() => {
                                setFuncionarioEditando(f);
                                setCadastrandoFuncionario(true);
                                setAvisoFuncionario("");
                              }}
                            >
                              Editar / senha
                            </button>
                            <button
                              type="button"
                              disabled={somenteConsulta}
                              onClick={() => setFuncionarioRemovendo(f)}
                            >
                              Remover
                            </button>
                          </div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {abaAtiva === "funcionarios" && cadastrandoFuncionario && (
          <NewEmployeeForm
            key={funcionarioEditando?.id || "novo"}
            funcionarioInicial={funcionarioEditando}
            funcionarios={funcionarios}
            servicos={servicos}
            integrado={integrado}
            aoCancelar={() => setCadastrandoFuncionario(false)}
            aoCadastrar={async (funcionario) => {
              if (integrado) { const resultado = await aoSalvarFuncionario(funcionario); if (!resultado.ok) return resultado; setFuncionarioEditando(null); setCadastrandoFuncionario(false); setAvisoFuncionario('Funcionário salvo no servidor.'); return { ok: true }; }
              setFuncionarios((atuais) =>
                funcionarioEditando
                  ? atuais.map((item) =>
                      item.id === funcionario.id ? funcionario : item,
                    )
                  : [...atuais, funcionario],
              );
              setAvisoFuncionario(
                funcionarioEditando
                  ? funcionario.redefinicaoSenhaEm !==
                    funcionarioEditando.redefinicaoSenhaEm
                    ? "Dados atualizados. A redefinição de senha foi simulada; ainda não existe autenticação real."
                    : "Dados do funcionário atualizados nesta sessão."
                  : "Funcionário adicionado nesta sessão.",
              );
              setFuncionarioEditando(null);
              setCadastrandoFuncionario(false);
            }}
          />
        )}

        {funcionarioRemovendo && (
          <RemoveEmployeeDialog
            funcionario={funcionarioRemovendo}
            integrado={integrado}
            aoCancelar={() => setFuncionarioRemovendo(null)}
            aoConfirmar={async () => {
              if (integrado) { const resultado = await aoExcluirFuncionario(funcionarioRemovendo.id); if (resultado.ok) setFuncionarioRemovendo(null); return resultado; }
              setFuncionarios((atuais) =>
                atuais.filter((item) => item.id !== funcionarioRemovendo.id),
              );
              setAvisoFuncionario(
                "Funcionário removido da equipe nesta sessão.",
              );
              setFuncionarioRemovendo(null);
            }}
          />
        )}
      </div>
    </div>
  );
}

const styles = {
  dashboardLayout: {
    display: "grid",
    gridTemplateColumns: "240px minmax(0, 1fr)",
    minHeight: "calc(100vh - 80px)",
    backgroundColor: "var(--bg-page)",
  },
  sidebar: {
    backgroundColor: "var(--espresso)",
    color: "#ffffff",
    padding: "24px 16px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    borderRight: "1px solid var(--border-warm)",
  },
  sidebarSection: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  sidebarCategory: {
    fontSize: "0.7rem",
    fontWeight: 700,
    letterSpacing: "0.12em",
    color: "#b7d4f5",
    marginBottom: "12px",
    paddingLeft: "12px",
  },
  sidebarItem: {
    background: "none",
    border: "none",
    color: "#f2f3f5",
    textAlign: "left",
    padding: "12px 14px",
    borderRadius: "8px",
    fontSize: "0.92rem",
    fontWeight: 500,
    cursor: "pointer",
  },
  sidebarItemActive: {
    backgroundColor: "var(--bg-cream)",
    color: "var(--espresso)",
    border: "none",
    textAlign: "left",
    padding: "12px 14px",
    borderRadius: "8px",
    fontSize: "0.92rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  sidebarFooter: {
    fontSize: "0.75rem",
    color: "#a9b1bb",
    paddingLeft: "12px",
  },
  mainContent: {
    padding: "32px 40px",
    overflowY: "auto",
  },
  topHeaderRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "16px",
  },
  headerRightActions: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "16px",
  },
  dateStamp: {
    fontSize: "0.82rem",
    color: "var(--text-muted)",
  },
  pageTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "2rem",
    color: "var(--espresso)",
  },
  pageSubtitle: {
    fontSize: "0.9rem",
    color: "var(--text-muted)",
    marginTop: "2px",
  },
  filterCard: {
    backgroundColor: "#ffffff",
    border: "1px solid var(--border-warm)",
    borderRadius: "12px",
    padding: "14px 18px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginTop: "20px",
    marginBottom: "22px",
    flexWrap: "wrap",
  },
  filterInput: {
    padding: "10px 14px",
    borderRadius: "8px",
    border: "1px solid var(--border-warm)",
    fontSize: "0.88rem",
    color: "var(--espresso)",
    outline: "none",
  },
  btnDark: {
    backgroundColor: "var(--espresso)",
    color: "#ffffff",
    border: "none",
    padding: "11px 22px",
    borderRadius: "8px",
    fontSize: "0.86rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  btnText: {
    background: "none",
    border: "none",
    color: "var(--espresso)",
    fontSize: "0.86rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "18px",
    marginBottom: "22px",
  },
  kpiCard: {
    backgroundColor: "#ffffff",
    border: "1px solid var(--border-warm)",
    borderRadius: "14px",
    padding: "20px 22px",
    display: "flex",
    flexDirection: "column",
  },
  kpiLabel: {
    display: "block",
    fontSize: "0.82rem",
    fontWeight: 700,
    color: "var(--espresso)",
    marginBottom: "8px",
  },
  kpiValue: {
    fontSize: "1.9rem",
    fontWeight: 700,
    color: "var(--espresso)",
    lineHeight: 1.1,
    marginBottom: "6px",
  },
  kpiSub: {
    fontSize: "0.78rem",
    color: "var(--text-muted)",
  },
  chartsGrid: {
    display: "grid",
    gridTemplateColumns: "1.55fr 1fr",
    gap: "20px",
    marginBottom: "22px",
  },
  panelCard: {
    backgroundColor: "#ffffff",
    border: "1px solid var(--border-warm)",
    borderRadius: "14px",
    padding: "22px",
  },
  panelHeaderRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "14px",
  },
  panelTitle: {
    fontSize: "0.96rem",
    fontWeight: 700,
    color: "var(--espresso)",
    marginBottom: "16px",
  },
  barChartContainer: {
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: "180px",
    paddingTop: "16px",
    gap: "8px",
  },
  barColumn: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "8px",
  },
  barFill: {
    width: "100%",
    maxWidth: "34px",
    backgroundColor: "#2463a6",
    borderRadius: "4px 4px 0 0",
    transition: "height 0.3s ease",
  },
  barLabel: {
    fontSize: "0.72rem",
    color: "var(--text-muted)",
  },
  occupationList: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  occupationItem: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  occupationHeader: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "0.84rem",
  },
  occName: {
    color: "var(--espresso)",
  },
  occPercent: {
    color: "var(--text-muted)",
    fontWeight: 600,
  },
  progressTrack: {
    width: "100%",
    height: "7px",
    backgroundColor: "var(--bg-cream)",
    borderRadius: "999px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#2463a6",
    borderRadius: "999px",
  },
  bottomGrid: {
    display: "grid",
    gridTemplateColumns: "1.8fr 0.9fr",
    gap: "20px",
    alignItems: "start",
  },
  linkAction: {
    background: "none",
    border: "none",
    color: "var(--burgundy)",
    fontSize: "0.82rem",
    fontWeight: 700,
    cursor: "pointer",
    textDecoration: "underline",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
  },
  tableHeaderRow: {
    backgroundColor: "var(--bg-cream)",
    borderBottom: "1px solid var(--border-warm)",
  },
  th: {
    padding: "12px 14px",
    fontSize: "0.72rem",
    fontWeight: 700,
    color: "var(--text-muted)",
  },
  tr: {
    borderBottom: "1px solid var(--border-warm)",
    cursor: "pointer",
  },
  td: {
    padding: "13px 14px",
    fontSize: "0.86rem",
    color: "var(--espresso)",
  },
  tdBold: {
    padding: "13px 14px",
    fontSize: "0.86rem",
    fontWeight: 700,
    color: "var(--espresso)",
  },
  badgeBlue: {
    backgroundColor: "#e1effe",
    color: "#1e429f",
    padding: "4px 10px",
    borderRadius: "6px",
    fontSize: "0.76rem",
    fontWeight: 600,
  },
  badgeOrange: {
    backgroundColor: "#fef3dc",
    color: "#8a580b",
    padding: "4px 10px",
    borderRadius: "6px",
    fontSize: "0.76rem",
    fontWeight: 600,
  },
  badgeGreen: {
    backgroundColor: "#e1f0e5",
    color: "#2e6b3e",
    padding: "4px 10px",
    borderRadius: "6px",
    fontSize: "0.76rem",
    fontWeight: 600,
  },
  badgeYellow: {
    backgroundColor: "#fef9c3",
    color: "#854d0e",
    padding: "4px 10px",
    borderRadius: "6px",
    fontSize: "0.76rem",
    fontWeight: 600,
  },
  badgeRed: {
    backgroundColor: "#fee2e2",
    color: "#991b1b",
    padding: "4px 10px",
    borderRadius: "6px",
    fontSize: "0.76rem",
    fontWeight: 600,
  },
  cancelMeta: {
    fontSize: "0.86rem",
    color: "var(--text-muted)",
    marginBottom: "12px",
  },
  label: {
    display: "block",
    fontSize: "0.8rem",
    fontWeight: 600,
    color: "var(--espresso)",
    marginBottom: "6px",
  },
  textarea: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid var(--border-warm)",
    fontFamily: "inherit",
    fontSize: "0.86rem",
    marginBottom: "8px",
    resize: "vertical",
  },
  hintText: {
    display: "block",
    fontSize: "0.76rem",
    color: "var(--text-muted)",
  },
  avatarSmall: {
    width: "36px",
    height: "36px",
    borderRadius: "50%",
    objectFit: "cover",
  },
  espTag: {
    backgroundColor: "var(--bg-cream)",
    border: "1px solid var(--border-warm)",
    padding: "3px 8px",
    borderRadius: "6px",
    fontSize: "0.74rem",
    fontWeight: 600,
  },
};
