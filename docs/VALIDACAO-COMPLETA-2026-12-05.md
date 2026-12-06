# Validação completa — 05/12/2026

## Resultado

O sistema **não passou na validação completa**. Os fluxos principais funcionam, mas há falhas confirmadas de autorização, concorrência, sessão, agenda e interface.

- **34 testes automáticos do front:** passaram; lint e build de produção também.
- **100 testes Java:** passaram, executados novamente nesta rodada. Os fontes originais foram comparados com a cópia compilada antes da execução.
- **91 checagens de integração com Java/MySQL reais:** 62 passaram e 29 falharam. São checagens de comportamento, não 29 defeitos distintos: várias apontam para uma mesma causa.
- **Navegador:** percorridas as páginas públicas e todas as abas de cliente, funcionário e administrador. Conferidos perfil, dependente, reserva longa, confirmação, cancelamento, histórico, serviços, destaques e financeiro/CSV.

Nenhum código de produção do front ou do Java foi alterado nesta auditoria. Este documento registra os problemas para correção posterior.

## Ambiente e preservação dos dados

O site principal continuou nas portas 5173/8080. As operações de escrita desta rodada foram realizadas em **HexaDevsValidacao20261205**, uma cópia isolada da base, com a mesma aplicação Java na porta 8081 e o mesmo React na 5174. Não foram desativadas contas nem canceladas reservas do banco principal.

A conferência antes/depois do principal encontrou 9 usuários, 8 reservas e 28 vínculos. A cópia recebeu contas e reservas fictícias, incluindo entradas inválidas aceitas indevidamente pelo Java. Esses registros não foram promovidos ao principal.

Arquivos locais de evidência ficam em `C:\Users\smg\Documents\Codex\2026-11-14\ago\work\mysql-local\validacao-20261205`: `resultados-api.json`, os roteiros de requisições e o backup anterior à cópia. O backup contém dados de contas; não deve ser publicado. Os servidores temporários de validação são encerrados ao final da auditoria.

## O que passou

| Área | Resultado observado |
| --- | --- |
| Infraestrutura | Site e API responderam; banco acessível; build e lint passaram. |
| Login | Cliente, funcionário e Fred autenticaram; senha incorreta e token inválido foram recusados. |
| Sessão básica | Cookie HttpOnly/SameSite Strict; logout invalidou o cookie; inativar conta/funcionário impediu novo login e a desativação do cliente invalidou a sessão anterior. |
| Cadastro | Cadastro público definiu cliente mesmo recebendo tipo 2; e-mail duplicado, senha apenas numérica, nome vazio e nascimento futuro foram recusados. As validações restantes estão nas falhas abaixo. |
| Dados de acesso | Os DTOs de resposta consultados não expõem senha/hash. No banco principal, a consulta de senhas sem o prefixo BCrypt retornou zero. Isso não impede o acesso indevido aos demais dados pessoais descrito abaixo. |
| Cliente | Perfil salvou telefone; perfil e dependentes permaneceram após recarga; “Meus agendamentos” e histórico foram separados. |
| Dependentes | Cadastro/listagem funcionaram; nascimento obrigatório e não futuro; vínculo ao titular autenticado; reserva manteve titular e pessoa atendida; dependente de outro titular foi recusado na reserva. |
| Agendamento | Criação Pendente, confirmação PATCH, sobreposição sequencial, horário imediatamente após término e profissionais diferentes no mesmo horário funcionaram. |
| Serviço longo | Reserva de 3 horas funcionou e impediu sobreposição sequencial; no React a grade respeitou almoço, duração e fim do expediente. |
| Cancelamento visual | Revisão, opção refazer, confirmação de sucesso, dupla confirmação compacta e passagem ao histórico funcionaram. |
| Fidelidade | Testes de dez cortes concluídos, exclusão de cancelamentos/reservas e conclusões futuras passaram. Não foi simulado um resgate físico do brinde. |
| Funcionários | Cadastro, atualização de dados/senha e desativação funcionaram pela API. Agenda diária, clientes e perfil abriram no React. Há defeitos na edição e especialidades abaixo. |
| Serviços | Cadastro apenas no catálogo, preço positivo, duplicidade, vínculos TIME, edição por chave composta e limite sequencial de três destaques funcionaram. |
| Destaques | Na administração, os três vieram primeiro. Cor superior/lateral conferida no DOM: ambas vinho. Janela de substituição abriu no celular; a troca real e o descarte também foram verificados na rodada anterior. O limite concorrente falhou nesta rodada. |
| Financeiro | Abas, visão por cliente e exportação CSV abriram; CSV foi gerado com cabeçalho e linhas coerentes com a demonstração. **Os valores não vêm das reservas reais.** |
| Navegação e telas | Navegação móvel abriu/fechou, Sobre recebeu aria-current correto. Não houve rolagem horizontal nas telas inspecionadas em desktop e em 390 px. Conferidos catálogo/admin, janela de destaque e financeiro em celular. |

## Falhas confirmadas no Java

### 1. Permissões por papel e proprietário — prioridade alta

Com cookie de cliente comum, a API retornou HTTP 200 ao listar todas as contas, consultar outra conta, listar dependentes alheios e obter reservas de terceiros. Também aceitou criar serviço administrativo (201), reservar em nome de outra conta (201) e cancelar reserva de outra pessoa (200).

A tela do cliente filtra as reservas por ID, mas os dados de terceiros já chegam ao navegador. **A tela não substitui autorização no Java.** Corrigir acesso por papel, identificação do titular pelo usuário autenticado e filtro por proprietário nas consultas e alterações.

Referências: [SecurityConfiguracao.java](D:/Importante/Programação/Java/src/main/java/com/school/sptech/HaxaBack/config/SecurityConfiguracao.java:77), [AgendamentoService.java](D:/Importante/Programação/Java/src/main/java/com/school/sptech/HaxaBack/service/AgendamentoService.java:64) e [DependenteController.java](D:/Importante/Programação/Java/src/main/java/com/school/sptech/HaxaBack/controller/DependenteController.java:33).

### 2. Reservas e destaques duplicam sob concorrência — prioridade alta

Duas requisições simultâneas para o mesmo profissional/data/horário retornaram **201 e 201**. Dois serviços concorrentes disputando uma única vaga de destaque também retornaram **201 e 201**, chegando a quatro destaques.

Há verificação antes da gravação, mas ela não serializa as duas operações. Corrigir com transação e bloqueio apropriado. Um índice único apenas no início do agendamento não resolve sobreposições com horários iniciais diferentes.

Referências: [AgendamentoService.java](D:/Importante/Programação/Java/src/main/java/com/school/sptech/HaxaBack/service/AgendamentoService.java:209) e [ServicoService.java](D:/Importante/Programação/Java/src/main/java/com/school/sptech/HaxaBack/service/ServicoService.java:58).

### 3. Histórico depende do vínculo atual de duração — prioridade alta

A API aceitou remover uma especialidade que tinha reserva futura (204). Ao tentar criar outra reserva do mesmo profissional no mesmo dia, retornou **500**, pois procurou a duração antiga no vínculo removido. Também aceitou configurar duração zero (201).

Preservar a duração contratada na reserva/item e validar duração positiva. Até existir esse registro histórico, impedir a remoção que deixa reservas sem duração. O preço unitário já é copiado para ItemServico na criação; o problema confirmado aqui é a duração.

Referências: [AgendamentoService.java](D:/Importante/Programação/Java/src/main/java/com/school/sptech/HaxaBack/service/AgendamentoService.java:275), [ServicoFuncService.java](D:/Importante/Programação/Java/src/main/java/com/school/sptech/HaxaBack/service/ServicoFuncService.java:82).

### 4. Trocar e-mail quebra a sessão; trocar senha não a revoga — prioridade alta

A alteração do e-mail retornou 200, mas a consulta seguinte com o cookie anterior retornou **500**. O token mantém o e-mail antigo, usado para localizar a conta. Entrar novamente com o novo e-mail funcionou.

Após o administrador trocar a senha de um funcionário fictício, a senha anterior foi recusada em novo login, mas o cookie já emitido continuou aceito (200). Se a troca pretende recuperar acesso perdido, essa sessão anterior precisa ser invalidada. Tratar também token cujo usuário não é mais encontrado como acesso negado, sem erro 500.

Referências: [ClienteService.java](D:/Importante/Programação/Java/src/main/java/com/school/sptech/HaxaBack/service/ClienteService.java:109), [FuncionarioService.java](D:/Importante/Programação/Java/src/main/java/com/school/sptech/HaxaBack/service/FuncionarioService.java:76) e AutenticacaoFilter.java.

### 5. Regras de horário ainda dependem do React

O Java aceitou reservas cruzando almoço, antes das 9h, terminando após 20h, em domingo e com apenas 30 minutos de antecedência. Também aceitou reserva com funcionário inativo. Todas retornaram 201.

O React bloqueia boa parte desses casos, mas chamadas diretas continuam gravando. Levar as regras de expediente, dias fechados, antecedência e funcionário ativo para o service.

### 6. Status/cancelamento não verificam todas as regras

Cliente conseguiu concluir atendimento futuro por PATCH (200). Cancelamento a menos de duas horas sem motivo foi aceito (200); cancelar atendimento de ontem também foi aceito (200). O motivo informado no React desapareceu após recarregar.

O PATCH para concluir um atendimento confirmado **no dia seguinte funcionou (200)**: o problema antigo de data passada não se reproduziu nessa rota. Porém falta controle de quem pode concluir e quando, além da persistência do cancelamento.

Referência: [AgendamentoService.java](D:/Importante/Programação/Java/src/main/java/com/school/sptech/HaxaBack/service/AgendamentoService.java:80).

### 7. Validações de cadastro incompletas

O Java aceitou nome numérico, nome com uma letra, telefone composto por 11 letras e e-mail sem ponto no domínio (201). O front é mais restritivo, mas não protege requisições diretas.

Aplicar as regras acordadas nos DTOs/validadores de cliente, funcionário e dependente. Os testes confirmaram os quatro exemplos no cadastro de cliente; os demais DTOs foram revisados no código, sem repetir cada combinação em cada entidade.

## Falhas no front e na integração

| Prioridade | Problema | Evidência / efeito |
| --- | --- | --- |
| Alta | Perfil do funcionário não salva com a foto padrão | Campo type=url contém `/avatar.svg`; navegador pediu “Insira um URL” e bloqueou o envio. Limpar a foto permitiu salvar. [EmployeeProfile.jsx](D:/Importante/Programação/HexaDevs/src/components/EmployeeProfile.jsx:102). |
| Alta | Não há ação visível para concluir atendimento | Agenda diária e detalhes administrativos oferecem cancelamento, mas não conclusão/confirmar pendente. O PATCH existe. Isso impede a rotina de conclusão e afeta fidelidade. Confirmado nas telas e no código. |
| Média | Especialidade nova pode ser ignorada silenciosamente | O formulário aceita incluir um nome fora do catálogo; salvarFuncionario só cria vínculo se encontrar o serviço. Teste integrado retornou sucesso com zero vínculos. [administracao.js](D:/Importante/Programação/HexaDevs/src/api/administracao.js:43). |
| Média | Cadastro de funcionário inventa 60 minutos para serviço sem duração | Teste integrado atribuiu serviço sem tempo e gravou `01:00:00`. Pedir duração ou impedir a associação até defini-la. Não confundir com as estimativas previamente autorizadas para os 12 serviços oficiais. |
| Média | Clientes administrativos ficam desatualizados após inativar | Revisão de código: lista interna é inicializada com useState(clientesApi), mas não acompanha novas props; inativação integrada não atualiza esse estado. Pode continuar mostrando Ativo até remontar/recarregar a tela. [AdminDashboard.jsx](D:/Importante/Programação/HexaDevs/src/components/AdminDashboard.jsx:72). |
| Média | Home mostra equipe demonstrativa sem login | A home anônima consulta os serviços reais, mas mantém funcionariosIniciais; nomes da equipe exibida diferem dos funcionários da API. |
| Baixa | Contador de “Meus agendamentos” inclui histórico | O agendamento usa meusAgendamentos.length, incluindo concluídos/cancelados; a página de abertos usa separação correta. [BookingPage.jsx](D:/Importante/Programação/HexaDevs/src/components/BookingPage.jsx:152). |
| Condicional | Funcionários com mesmo nome podem ter agendas confundidas | Revisão de código: agendaProfissional e seleção de profissional ainda usam nome em partes do fluxo. Com homônimos, devem usar os IDs já retornados pela API. Não havia homônimos ativos na base principal para reproduzir visualmente. |

Ao limpar a foto na cópia de teste, o console também registrou aviso de src vazio. A correção do campo deve tratar ausência de foto e usar o avatar padrão.

A edição de serviços/funcionários envolve várias requisições. Uma falha posterior pode deixar o primeiro cadastro gravado; não há transação única entre esses endpoints. Evitar mensagens que impliquem que toda a operação foi revertida e permitir retomar uma operação parcial.

## Banco de dados: o que falta e o que já existe

| Item | Situação / ação |
| --- | --- |
| Cancelamento | A tabela já existe. Falta o Java gravá-la e retorná-la. cancelado_em é DATE; se for necessário registrar a hora, usar DATETIME/TIMESTAMP. |
| Bloqueio_salao | Tabela e vínculo opcional em Agendamento existem. Faltam operações no Java e uso na disponibilidade. |
| Duração histórica | ItemServico tem preco_unitario, mas não duração. Incluir duração contratada ou término previsto e devolvê-lo na API. |
| Concorrência | Corrigir transação/bloqueio na aplicação; avaliar índices por profissional/data/status. Não basta validar antes de inserir. |
| Dependentes | Cadastro/listagem e nascimento existem; faltam edição/remoção na API, sem necessidade de inventar nova tabela para isso. |
| Sessão | jti existe e logout/desativação funcionaram. Falta aplicá-los corretamente na troca de senha/e-mail. |
| E-mail | Já há índice único no banco; não falta criar essa restrição. |
| Foto/cargo/apresentação | Fotos e categorias/cargo visual continuam locais. Mapear campos já previstos quando aplicável e planejar persistência de foto se essa função for necessária. |

## Funções ainda incompletas

- Bloquear dia/faixa: não há endpoints correspondentes; a interface informa a limitação. Regras utilitárias testadas não significam bloqueio persistido.
- Motivo/hora/autor do cancelamento: ainda não são gravados pelo Java.
- Financeiro, ocupação e gráficos: demonstrativos. Exportar CSV funciona para esses dados, sem representar fechamento real.
- Contato: botão de envio desabilitado; não envia mensagem.
- Recuperação automática de senha: não há fluxo de envio. A edição administrativa de senha funciona, com a falha de revogação já descrita.
- Reativação de cliente: botão informa dependência do back; a atualização atual de cliente não altera ativo.
- Dependentes: sem editar/remover na API atual.
- Foto do cliente indisponível; foto/cargo do funcionário e imagens/categorias de serviços ainda não são compartilhados pelo banco.
- Fred tem conta administrativa, mas não um registro próprio na lista de funcionários. Se ele também atende, precisa desse vínculo para aparecer como profissional agendável.

## Escopo e limites desta validação

Não é correto concluir “sistema sem erros” porque os testes unitários passaram: esta rodada expôs falhas justamente nos contratos, permissões, concorrência e formulários que eles não cobriam.

Foram testados navegador Chromium do ambiente e largura móvel de 390 px em telas selecionadas. Não foram testadas todas as combinações de aparelhos/navegadores, carga de produção, entrega de e-mail/mensagens ou funcionamento externo do Google Maps. Os links/iframe foram conferidos na interface, mas o carregamento completo do mapa externo não foi usado como prova de sucesso.

A exigência visual de motivo nas duas horas finais tem regressão automatizada específica de 13:46 para 15:45 do mesmo dia. Não se esperou o relógio real chegar à janela de duas horas para repetir o modal: o Java foi testado diretamente nessa janela e aceitou o cancelamento sem motivo. A expiração de uma hora do JWT não foi aguardada; logout, token inválido e conta desativada foram testados.

Prioridade sugerida de correção: permissões; concorrência; duração histórica/erro 500; sessão; salvar perfil do funcionário; confirmação/conclusão na interface; regras de agenda/cancelamento; demais cadastros e sincronização de tela.

## Atualização posterior — 06/12/2026

A falta das ações visuais de confirmar pendências e concluir atendimentos foi corrigida no front após esta auditoria. Ver ESTADO-DO-PROJETO.md. O Java permanece com as falhas de autorização/regras de status registradas aqui; a interface agora bloqueia conclusão futura e estados finais. O teste integrado confirmou o aviso de brinde ao concluir o décimo corte.
