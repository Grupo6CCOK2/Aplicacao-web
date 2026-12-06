# Entendendo o React neste projeto

## Componentes: as peças da tela

Um componente é uma função que descreve uma parte da interface. O arquivo `.jsx` permite escrever a estrutura visual junto com JavaScript.

O ponto de entrada é `src/main.jsx`: ele coloca o componente `App` dentro da página HTML. O `App` monta a navegação e escolhe qual tela mostrar.

| Local | Responsabilidade |
| --- | --- |
| `src/App.jsx` | Navegação e dados compartilhados entre telas |
| `src/components/` | Telas, formulários, menus e cartões |
| `src/data/` | Dados demonstrativos e informações do salão |
| `src/utils/` | Funções de validação e regras de negócio no front-end |
| `src/hooks/useAgora.js` | Atualização do relógio usado nas regras de horário |
| `src/index.css` | Estilos gerais e cores do site |

## Estado: os dados que fazem a tela mudar

`useState` guarda um valor enquanto o componente está montado. A função de atualização muda esse valor e faz o React atualizar a interface.

Exemplo do projeto:

```jsx
const [servicos, setServicos] = useState(servicosIniciais);
```

`servicos` contém o catálogo atual. `setServicos` atualiza esse catálogo. A home anônima começa com exemplos; depois do login, os dados são substituídos pelos registros da API.

O catálogo carregado da API fica no `App`, porque várias telas precisam dele. Já o texto que está sendo digitado no formulário de serviço fica no próprio formulário.

## Props: passando dados e ações

Props são os valores que um componente recebe de outro. O `App` passa o mesmo catálogo para `HomeSections`, `ServicesPage`, `BookingPage` e `AdminDashboard`.

O cadastro de um serviço segue este caminho:

1. O usuário preenche `ServiceManager`.
2. O formulário valida os dados com `src/utils/servicos.js`.
3. A ação recebida por props chama `salvarServicos` no `App`.
4. O `App` chama os endpoints de serviços/vínculos, salva os campos visuais sem suporte na API no navegador e recarrega os dados do servidor.
5. As telas que recebem esse catálogo passam a mostrar os novos dados.

Não é necessário editar a home manualmente depois de cadastrar um serviço destacado.

## Agendamento compartilhado

`BookingPage` permite escolher serviço, profissional, data e horário. `src/utils/profissionais.js` encontra funcionários ativos que atendem o serviço, considerando o responsável cadastrado e as especialidades. Ao trocar de profissional, a seleção anterior de data e horário é limpa. `src/utils/agenda.js` verifica duração, expediente, antecedência, almoço, bloqueios e conflitos do profissional escolhido. A lista de horários mostra apenas opções disponíveis.

Depois da revisão e confirmação, a reserva entra no estado de agendamentos do `App`. A área do cliente, a administração e a agenda do profissional consultam esse estado compartilhado. `DailyAgenda` é usado tanto na área do funcionário quanto na agenda pessoal do Fred.

O horário é validado novamente ao confirmar. O cancelamento também é revalidado no momento da confirmação, pois o relógio pode atravessar o limite de duas horas com a janela aberta.

## Navegação atual

A navegação usa o estado `paginaAtual` do `App`, sem biblioteca de rotas. Áreas internas exigem sessão validada pela API. O tipo de usuário direciona a área exibida; a autorização também precisa ser garantida pelo servidor.

## Comunicação com o Java

A pasta `src/api` contém o cliente HTTP e os adaptadores entre os DTOs Java e os dados usados pelas telas. As operações são assíncronas: a interface aguarda a resposta antes de mostrar sucesso. O Vite encaminha `/api` para o servidor Java local.

O login usa o cookie HttpOnly do servidor. Dados do usuário são carregados antes da entrada nas áreas internas. As funções de cadastro e reserva enviam os campos exigidos pelos DTOs existentes, incluindo IDs reais de cliente, funcionário e serviços.

Consulte [INTEGRACAO.md](INTEGRACAO.md) para endpoints, limitações e alterações que ainda dependem de aviso prévio antes de mexer no Java. A API local não estava disponível para uma validação real ponta a ponta.
