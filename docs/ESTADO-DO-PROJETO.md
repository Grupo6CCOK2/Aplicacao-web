# Estado do projeto — 05/12/2026

A integração está usando o Java atualizado e o banco local migrado a partir do modelo `DER_v3_versao2.mwb`. Nesta etapa houve alterações autorizadas no Java original, detalhadas em [ATUALIZACAO-2026-12-05.md](ATUALIZACAO-2026-12-05.md).

## Entregue nesta revisão

- Cadastro e consulta reais de dependentes, com nascimento obrigatório nos novos cadastros.
- Escolha do titular ou dependente no agendamento, com identificação nas confirmações e agendas.
- Descrição e destaque persistidos por serviço; até três destaques compartilhados com a home pública.
- Serviço pode existir somente no catálogo. Para agendar, é necessário profissional e duração definidos.
- Front adaptado à duração TIME, aos vínculos com identificador composto e ao PATCH de status do Java atualizado.
- Reserva criada como Pendente e confirmada explicitamente pela API; falha parcial é informada.
- Administração permanece na aba de serviços após salvar.

As funções anteriores de login, cadastro, perfil, catálogo de 12 serviços, gestão de funcionários, histórico separado e dupla confirmação de cancelamento foram mantidas. O motivo continua obrigatório no front nas duas horas finais, mas ainda não é salvo pelo back-end.

## Pendências confirmadas

Bloqueios e motivos de cancelamento já têm tabelas no modelo novo; faltam operações correspondentes no Java. Dependentes ainda não têm edição/remoção. Fotos e parte da apresentação permanecem no navegador. O financeiro é demonstrativo. A visão geral agora filtra mês/ano e utiliza os agendamentos do servidor para os indicadores e gráficos mensais. A ocupação é estimada pelo expediente padrão e pelas durações atuais. A agenda pessoal do Fred reúne os modos Dia e Todas as datas em uma única aba. Faltam autorização completa por papel/proprietário, algumas validações no servidor e proteção de concorrência das regras de agenda/destaques.

Os 12 serviços da tabela foram vinculados a Carlos e Juliana com durações estimadas pesquisadas, de 15 minutos a 3 horas. As 24 combinações apresentaram horários livres no teste integrado. São valores iniciais ajustáveis à rotina real do salão.

## Validação

34 testes do front, lint e build; 100 testes Java sem falhas. Fluxos reais de dependente, reserva, cancelamento e destaques foram conferidos no navegador e no MySQL. A base anterior recebeu backup antes da migração. O registro fictício de agendamento desta rodada foi cancelado e permaneceu no histórico.

Consulte [INTEGRACAO.md](INTEGRACAO.md) para contratos e limites. [TESTE-REAL.md](TESTE-REAL.md) documenta a rodada anterior de 02/12 e deve ser lido como registro histórico, não como descrição da versão atual.

## Revisão dos serviços

Os destaques têm borda diferenciada e selo na administração e no catálogo. Ao selecionar um novo destaque com três vagas ocupadas, uma janela lista os atuais para escolher a substituição. A escolha só é gravada ao salvar e pode ser descartada. A vaga anterior é liberada antes de gravar o substituto na API. Esse fluxo foi validado no navegador contra o servidor e os destaques anteriores restaurados ao terminar o teste.

Corrigidos o bloqueio indevido do botão Agendar para visitantes do catálogo público, a aceitação de preço zero no formulário e a duração exibida ao trocar de profissional na edição. Nenhum código Java foi alterado nesta revisão. O catálogo público oferece acesso ao login; disponibilidade e vínculos são consultados após autenticação.

A borda dos destaques usa somente vinho, sem faixa azul. Os destaques aparecem primeiro no catálogo público e na administração, mantendo a ordem relativa dentro de cada grupo e dos filtros por categoria.

## Auditoria completa posterior

A rodada completa encontrou falhas que os testes unitários não cobriam: 91 checagens de integração, 62 aprovadas e 29 reprovadas, além de problemas visuais/de integração. Veja [VALIDACAO-COMPLETA-2026-12-05.md](VALIDACAO-COMPLETA-2026-12-05.md) para evidências, prioridades e a separação entre front, Java e banco. O sistema não pode ser considerado totalmente validado ou sem erros. Nenhum código de produção foi alterado nessa auditoria.

## Confirmar e concluir atendimentos — 06/12/2026

Implementadas ações nos detalhes da agenda diária do funcionário/Fred e nas listas administrativas (visão geral e Agendamentos): Pendente → Confirmar agendamento; Confirmado → Concluir atendimento. As duas ações pedem confirmação em janela e são gravadas pelo PATCH existente.

A conclusão só fica disponível após o término previsto, inclusive no dia seguinte. Cancelados e concluídos não podem ser alterados novamente por essas ações. Cliques repetidos ficam bloqueados durante o envio; erros do servidor são exibidos.

Validação: 36 testes do front, lint e build passaram. Na base isolada, Fred confirmou uma reserva pendente, Carlos concluiu o atendimento do dia anterior e a conta do cliente mostrou 10/10 e “Seu brinde está liberado!”. Conclusão futura permaneceu desabilitada e Voltar não alterou o status. Nenhum código Java nem agendamento do banco principal foi alterado. As limitações de autorização e regras do PATCH no Java continuam registradas na auditoria.
