# Changelog

Todas as mudanças relevantes do Herdrfy são registradas neste arquivo. O
projeto segue versionamento semântico.

## [Unreleased]

## [0.8.4] - 2027-01-01

<!-- resumo -->
- Colaboração simplificada por issue no Herdrfy, com texto pronto para o seu agente de IA abrir erros, ideias ou melhorias.
<!-- /resumo -->

### Alterado

- Adicionada a seção `## Colabore` no `README.md`, o guia para abrir issues com agente no `CONTRIBUTING.md` e os modelos de issue `erro.yml`, `ideia.yml` e `melhoria.yml`, removendo pedidos de pull request.

## [0.8.3](https://github.com/promovaweb/herdrfy/compare/v0.8.2...v0.8.3) (2026-12-31)

- O README ganha a seção "Apoio", com as empresas que apoiam a Promovaweb:
  StayCloud e Orkesio.

## [0.8.2](https://github.com/promovaweb/herdrfy/compare/v0.8.1...v0.8.2) (2026-12-29)

A skill não mudou. Quem já instalou a 0.8.1 não precisa fazer nada.

### Documentação

- README refeito com foco no uso: o que é, instalação, três primeiros passos e
  o que pedir ao agente numa conversa, com exemplos.
- Os códigos de saída dos scripts passam para o guia, em Configuração.

## [0.8.1](https://github.com/promovaweb/herdrfy/compare/v0.8.0...v0.8.1) (2026-12-29)

Quem já instalou a 0.8.0 só precisa reinstalar a skill. O bloco de instruções e
os templates não mudaram.

### Documentação

- Muse Code 1.5.5 conferido com uma tarefa real no Desktop: ele executa o
  comando pedido e o localizador o reconhece com as permissões liberadas.
- Como abrir o Muse num projeto com servidores MCP demais, no Linux, com um
  `.mcp.json` vazio só para aquela sessão.

## [0.8.0](https://github.com/promovaweb/herdrfy/compare/v0.7.1...v0.8.0) (2026-12-29)

Esta versão acrescenta o Muse Code (`muse --yolo`), atualiza
os comandos canônicos do Antigravity CLI e do OpenCode para rodar sem servidor
compartilhado, corrige a conferência de permissões do OpenCode no
localizador, passa a perguntar se a pessoa quer agentes em paralelo ou um por vez e
atualiza as referências para o herdr-core 0.1.23. Quem já instalou precisa:

1. Reinstalar a skill:
   `npx skills add promovaweb/herdrfy --skill herdrfy -g -a claude-code -a codex -a antigravity-cli -a opencode -y`
   (o `npx skills` 1.13.1 não tem identificador para o Muse; a pasta
   `~/.agents/skills/herdrfy` já aparece em `muse skills list`).
2. Rodar `node ~/.agents/skills/herdrfy/scripts/instructions.mjs` em cada
   projeto com o bloco e `node ~/.agents/skills/herdrfy/scripts/instructions.mjs --global`
   para atualizar os arquivos globais.
3. Copiar de novo os templates `agy-yolo.md` e `opencode-yolo.md` e o novo
   `muse-yolo.md` para o herdr-core (no Desktop):
   `cp ~/.agents/skills/herdrfy/assets/templates/{agy-yolo,opencode-yolo,muse-yolo}.md ~/.config/herdr-core/templates/`.

### Novidades

- Muse Code entre os agentes da skill (`muse --yolo`, tarefa inicial como
  último argumento no Desktop e `herdr agent start --kind muse -- --yolo` no
  TUI), com o template `assets/templates/muse-yolo.md`. Na versão 1.5.5 foram
  conferidos a abertura no Desktop, o estado no Herdr e a leitura das skills.
  Uma tarefa completa no Muse ainda não foi testada.
- `where.mjs` reconhece o Muse Code em `KNOWN_AGENTS` (`--yolo`) e pelo
  processo real `muse-bin-<versão>` (tanto no nome do processo quanto em
  `argv[0]`).
- `doctor.mjs` confere o binário `muse`, o template `muse-yolo` e a skill em
  `~/.agents/skills/herdrfy`, sem cobrar integração TUI (que não existe para
  o Muse).
- A skill pergunta uma vez, antes de abrir o primeiro agente, se a pessoa quer
  agentes em paralelo ou um por vez, e grava a resposta na nova preferência
  `agents` (`"parallel"` ou `"sequential"`) de `~/.config/herdrfy/config.json`.
  Não pergunta quando o projeto ou o pedido já disser. `where.mjs` devolve
  `preference.agents`, `null` enquanto não houver escolha, e mostra a linha
  `Agents:`. Valor inválido gera aviso sem perder um `open` válido. No bloco de instruções e na `SKILL.md`,
  com `sequential` ou regra do projeto pedindo um agente por vez, o agente
  seguinte só abre depois de o resultado anterior ser lido e aceito.
- Toda pergunta, confirmação ou pedido à pessoa sai pela ferramenta de
  perguntas do programa em uso, como a `AskUserQuestion` do Claude Code. A
  regra está na `SKILL.md` e no bloco de instruções.

### Alterações

- Comandos canônicos atualizados: OpenCode passa a `opencode --standalone --auto`
  (tarefa com `--prompt`) e Antigravity CLI passa a
  `agy --dangerously-skip-permissions --no-server` (tarefa com `-i`).
- `where.mjs` deixa de acusar falta de permissão no OpenCode aberto com
  `--auto`: quando o processo mais próximo não traz a flag, confere o processo
  cliente logo acima. Flag de outro agente ou de outra sessão não conta. Para o serviço compartilhado
  (`opencode serve --service`), devolve `permissions: null`.
- Documentação e linha `Fix:` do `where.mjs` atualizadas para o herdr-core
  0.1.23, em que um core parado sempre inicia com o ambiente de login e a
  herança de `HERDR_ENV` passa a ser caso de core anterior à 0.1.23 ou ainda
  não reiniciado desde a atualização.

### Documentação

- `SKILL.md`, referências (`agentes.md`, `configuracao.md`, `desktop.md`,
  `herdr-core.md`, `instrucoes.md`, `orquestracao.md`, `superficies.md`,
  `tui.md`), `assets/instrucoes-bloco.md`, `README.md`, guia em `docs/user/`,
  `CONTRIBUTING.md`, `AGENTS.md` e `CLAUDE.md` atualizados com Muse Code,
  novos comandos canônicos, notas do Codex 0.180.0, herdr-core 0.1.23 e
  preferência `agents`.

### Build

- `scripts/validate.mjs` passa a conferir `muse --yolo`,
  `agy --dangerously-skip-permissions --no-server` e
  `opencode --standalone --auto` nas referências, no bloco e nos templates.
- Testes novos em `tests/scripts.test.mjs` cobrindo Muse (`muse-bin-...`),
  OpenCode standalone e em serviço, não empréstimo de flag entre agentes
  diferentes, preferência `agents` (válida, ausente e inválida) e `doctor.mjs`
  com Muse.

## [0.7.1](https://github.com/promovaweb/herdrfy/compare/v0.7.0...v0.7.1) (2026-12-05)

### Build

- Liga a skill em `.agents/skills/herdrfy` e `.claude/skills/herdrfy` por link relativo para quem trabalha no repositório.

### Correções

- O teste do `doctor` para o `agy` roda fora do repositório, porque o link `.agents/skills/herdrfy` contaria como skill instalada.

### Documentação

- A referência `instrucoes.md` e o guia de configuração descrevem as pastas que Claude Code, Codex, Antigravity e OpenCode leem no projeto (regras, skills, MCP e hooks) e como preparar um repositório para os três.

## [0.7.0](https://github.com/promovaweb/herdrfy/compare/v0.6.0...v0.7.0) (2026-12-05)

Esta versão passa a tratar o Antigravity CLI (`agy`) como agente de primeira
classe, no mesmo nível de Claude Code e Codex, e muda o texto do bloco de
instruções. Quem já instalou precisa:

1. Reinstalar a skill incluindo `-a antigravity-cli`:
   `npx skills add promovaweb/herdrfy --skill herdrfy -g -a claude-code -a codex -a antigravity-cli -a opencode -y`.
2. Rodar `node ~/.agents/skills/herdrfy/scripts/instructions.mjs` em cada
   projeto com o bloco e `node ~/.agents/skills/herdrfy/scripts/instructions.mjs --global`
   para atualizar os arquivos globais (incluindo `~/.gemini/GEMINI.md`).
3. Copiar o template novo para o herdr-core (no Desktop):
   `cp ~/.agents/skills/herdrfy/assets/templates/agy-yolo.md ~/.config/herdr-core/templates/`.

### Novidades

- Suporte de primeira classe ao Antigravity CLI (`agy --dangerously-skip-permissions`,
  primeira tarefa interativa com `-i` no Desktop e `herdr agent start --kind agy`
  no TUI).
- Template `assets/templates/agy-yolo.md` com o comando completo do `agy`.
- `where.mjs` detecta o processo `agy` com a flag `--dangerously-skip-permissions`,
  mapeia o programa `antigravity` informado pelo Herdr para `agy` e reconhece
  `ANTIGRAVITY_AGENT` no ambiente.
- `doctor.mjs` confere o binário `agy`, a integração TUI `antigravity-cli`, o
  template `agy-yolo`, a skill `herdrfy` instalada para o `agy`
  (`~/.gemini/config/skills`, `~/.gemini/config/skills.json` ou `.agents/skills`)
  e o bloco do Herdrfy em `~/.gemini/GEMINI.md`, com o comando para cada pendência.
- `instructions.mjs --global` grava também em `~/.gemini/GEMINI.md` quando a
  pasta `~/.gemini` existe.

### Documentação

- `SKILL.md`, referências (`agentes.md`, `configuracao.md`, `desktop.md`,
  `tui.md`, `orquestracao.md`, `instrucoes.md`, `superficies.md`),
  `assets/instrucoes-bloco.md`, `README.md`, guia em `docs/user/`,
  `CONTRIBUTING.md`, `AGENTS.md` e `CLAUDE.md` atualizados com o `agy`, o
  alvo `-a antigravity-cli` no `npx skills` e a integração `antigravity-cli`
  no TUI.

### Build

- `scripts/validate.mjs` passa a conferir o comando completo do `agy` nos
  mesmos arquivos que os outros agentes e valida que nenhum arquivo de
  instrução (`SKILL.md`, `AGENTS.md`, `CLAUDE.md`, referências e bloco)
  ultrapassa 24.000 bytes.
- Testes novos em `tests/scripts.test.mjs` cobrindo detecção do `agy` no
  `where.mjs`, checagens do `agy` no `doctor.mjs`, gravação em
  `~/.gemini/GEMINI.md` com `HOME` temporário e o limite de 24.000 bytes.

## [0.6.0](https://github.com/promovaweb/herdrfy/releases/tag/v0.6.0) (2026-11-29)

- Acrescenta `--tree` ao localizador nas duas superfícies. No Desktop,
  relaciona endereços e IDs dos painéis pela janela ou pelo layout salvo no
  core. O inventário informa a fonte e os terminais sem posição identificada.
- Detecta o daemon compartilhado do Codex no Linux. O inventário continua
  acessível quando a origem é desconhecida. Use `--no-daemon` nos novos
  lançamentos pelo Desktop e pelo TUI.
- Depois de atualizar a skill, rode `instructions.mjs` nos projetos que
  usam o bloco e acrescente `--global` para atualizar as instruções globais.

Validação da versão: `npm run validate`, com 36 testes. A consulta real ao
herdr-core 0.1.22 distinguiu dois terminais com o rótulo `hub / 1` em
espaços diferentes.

## [0.5.2] - 2026-11-22

- Atualiza a identidade visual do projeto e sua apresentação no README.

## [0.5.1] - 2026-11-22

- Documenta a atualização das tarefas do ClickUp para pronto após o commit e publicado após o push.

## [0.5.0](https://github.com/promovaweb/herdrfy/compare/v0.4.0...v0.5.0) (2026-11-16)

Esta versão muda o texto do bloco de instruções. Depois de atualizar a skill,
rode `node ~/.agents/skills/herdrfy/scripts/instructions.mjs` em cada projeto
com o bloco (e com `--global`, se gravou os arquivos globais).

### Novidades

- O localizador responde `advice`: onde abrir o próximo terminal quando a pessoa não disse. No TUI, divide o painel enquanto cada metade fica com 80 colunas ou mais (`right`) ou 20 linhas ou mais (`down`) e a aba tem menos de 4 painéis; abaixo disso, aba nova. No Desktop, painel enquanto a aba mostra menos de 3 terminais, aba nova a partir daí, e auxiliar quando o terminal não tem rótulos de aba. A saída em texto ganha a linha `Next:`. Conferido numa sessão real do TUI: o Herdr divide em metades exatas (120 colunas viram 60 e 60).
- Preferência da pessoa em `~/.config/herdrfy/config.json` (`{"open":"auto" | "pane" | "tab"}`, ou `HERDRFY_CONFIG`), devolvida em `preference` e aplicada no `advice`. Arquivo inválido vira `auto` com aviso.
- O localizador identifica o agente que o roda em `agent`: o agente conhecido mais próximo na árvore de processos (Claude Code, Codex, OpenCode, Gemini, Copilot, Kimi, Hermes, Goose, oh-my-pi, Cursor), inclusive os iniciados por Node ou Bun, depois o programa que o Herdr informa e, por fim, `CLAUDECODE=1`. `agent.permissions` diz se a linha de comando dele leva a flag que dispensa aprovações. A saída em texto ganha a linha `Agent:`.
- No TUI, a resposta traz `pane.size` (largura e altura do painel), `tab.panes` e `neighbors` (os outros painéis da aba, com agente e estado).
- Herdr ausente: `installed` diz quais binários estão no PATH. Sem nenhum, ou sem o comando da superfície detectada (`missing: "hc"` ou `missing: "herdr"`), a resposta traz `install` com os comandos oficiais para Linux, macOS ou Windows e o texto mostra `Not installed` e `Install (ask the person first):`. Antes, um terminal do core sem `hc` no PATH terminava com `Could not query Herdr` e código 1.
- `doctor.mjs`: a pendência de Herdr ausente mostra os instaladores do sistema da pessoa, com PowerShell no Windows e Homebrew no macOS.

### Documentação

- `SKILL.md`: a descrição cobre os pedidos que acionam a skill (citar Herdr, dividir a tela, chamar ou delegar a outro agente num ambiente com Herdr, comando demorado em terminal separado, instalar o Herdr). A regra 4 vira "a pessoa decide, depois o `advice`", o passo 1 trata o Herdr ausente e o passo 3 abre onde o `advice` aponta.
- Bloco de instruções: o item 3 vira "Onde abrir", com o `advice`, e o item 1 manda oferecer a instalação quando o localizador responder `Not installed`.
- `references/superficies.md`: campos comuns (`installed`, `install`, `agent`, `preference`, `advice`), a tabela do cálculo do `advice` e os campos novos do TUI.
- `references/configuracao.md`: instaladores do Windows e do Homebrew e a seção "Preferência de painel ou aba".
- `references/tui.md` e `references/desktop.md`: painel pela direção do `advice` e aba nova a pedido ou pelo `advice`.
- Guia e README: aba cheia, preferência fixa, Herdr não instalado e exemplos de saída com `Agent:` e `Next:`.

## [0.4.0](https://github.com/promovaweb/herdrfy/compare/v0.3.2...v0.4.0) (2026-11-16)

Revisão contra os changelogs do Herdr TUI 0.9.5, do herdr-core 0.1.21 e do
Herdr Desktop (herdr-app) 0.1.16. O bloco de instruções não mudou: basta
atualizar a skill.

### Novidades

- O localizador lê `TERM_PROGRAM` quando a árvore de processos não decide, como no macOS, que não tem `/proc`. `TERM_PROGRAM=herdr`, gravado pelo TUI 0.9.2 e mais novos em cada painel, dá TUI antes de `HC_TERMINAL_ID`; o herdr-core troca esse valor pela identidade dele nos seus terminais. Antes, um painel do TUI aberto dentro de um terminal do core era lido como Desktop nesse caso. Conferido numa sessão real do TUI com a tabela de processos desligada.
- `detection.termProgram` traz o valor de `TERM_PROGRAM` na resposta em JSON.
- Num terminal do core com variáveis herdadas do TUI, a saída em texto ganha uma linha `Fix:` que sugere `hc server restart --fresh` (herdr-core 0.1.20), rodado pela pessoa num terminal fora do Herdr. O core guarda o ambiente com que subiu desde a 0.1.19, e era essa a origem das variáveis herdadas.

### Documentação

- `SKILL.md`: a regra 1 cita `TERM_PROGRAM`, a regra 3 manda mostrar a linha `Fix:` à pessoa sem rodar o comando por ela, e a regra 12 pede `--focus false` em `herdr-app do tab.new` e `space.new`.
- `references/superficies.md`: nova ordem de detecção, a causa da herança e o `hc server restart --fresh`, `termProgram` nos exemplos e `identity` conferida no `hc` 0.1.21.
- `references/herdr-core.md`, conferido no `hc` 0.1.21: `hc attach --observe`, `hc wait` com `exit` quando um agente trava, o rascunho da pessoa que segura `hc send` e notas, máquinas em `needs_login` e `! stops at logout` (com o `loginctl enable-linger` que a pessoa roda), o ambiente preservado do core e o `hc update` que reinicia um core antigo.
- `references/configuracao.md`: chave `restore_screen` do herdr-core e reinstalação da integração do Codex depois do TUI 0.9.5, que deixou de gravar ganchos de turno.
- `references/desktop.md` e `references/agentes.md`: `--focus false` em aba e espaço novos (herdr-app 0.1.16) e o nome que a janela dá a uma aba sem nome.
- `references/tui.md`: `herdr machine status` e a recusa de comando longo em `pane run` e `agent start` no macOS.
- `references/agentes.md`: Goose, oh-my-pi e o agente do Cursor, reconhecidos pelo Desktop 0.1.16, com a orientação de ler o `--help` antes.
- Guia: `02-superficies.md` e `07-problemas-comuns.md` explicam a origem da herança e o `hc server restart --fresh`.

## [0.3.2](https://github.com/promovaweb/herdrfy/compare/v0.3.1...v0.3.2) (2026-11-13)

### Documentação

- O guia de `docs/user/` passou a ser publicado em <https://promovaweb.com/docs/herdrfy/>. O botão Documentação do README e a seção Documentação apontam para essa página; a página da skill na Central de Skills continua citada.
- `CONTRIBUTING.md`: a seção de documentação registra onde o guia é publicado.
- Copy do guia de `docs/user/` revisada sob o contrato editorial da Promovaweb.

## [0.3.1](https://github.com/promovaweb/herdrfy/compare/v0.3.0...v0.3.1) (2026-11-13)

### Documentação

- Nova identidade visual: ícone, logotipo e kit de marca em `brand/`. O símbolo mostra painéis em grade, quatro painéis do Herdr com o agente em foco destacado em magenta e o cursor de terminal ativo.
- `brand/` traz o logo em SVG e PNG para fundo claro e escuro, favicons de 16 a 512 px, paleta com petróleo e turquesa da Promovaweb e acento magenta próprio, tokens, `global.css`, tema Tailwind, fontes, relatório de contraste, manifesto com hashes e guia visual.
- `README.md`: o cabeçalho abre com o logo do Herdrfy, que troca de versão conforme o tema, e traz a linha "Um projeto da Promovaweb".
- `CONTRIBUTING.md`: a tabela de estrutura e a de documentação citam `brand/`.

## [0.3.0](https://github.com/promovaweb/herdrfy/compare/v0.2.2...v0.3.0) (2026-11-13)

### Licença

- A partir desta versão, o projeto é distribuído sob a GNU AGPL 3.0; versões anteriores continuam sob a licença com que foram publicadas.
- `LICENSE` traz o texto oficial e integral da GNU Affero General Public License 3.0, no lugar da MIT.
- `package.json` declara `AGPL-3.0-only` no campo `license`.
- `README.md`: a seção Licença aponta para a AGPL 3.0 e avisa que a licença não concede o uso do nome e do logo do Herdrfy nem da marca Promovaweb (AGPL 3.0, seção 7, item e).
- `CONTRIBUTING.md`: as contribuições entram sob a mesma licença do projeto.

## [0.2.2](https://github.com/promovaweb/herdrfy/compare/v0.2.1...v0.2.2) (2026-11-13)

### Documentação

- `README.md` reorganizado para quem usa a skill: cabeçalho com o logo da Promovaweb, badges, banner do Discord e links para a documentação em <https://promovaweb.com/skills/herdrfy/>, para os planos e para o changelog. Ganha as seções Saída para scripts, Feito com (Herdr, herdr-core, Herdr Desktop, Node.js e Skills CLI, com os repositórios), Comunidade e suporte e Promovaweb.
- `CONTRIBUTING.md` concentra o que é de quem contribui: ambiente, organização do código, fluxo de trabalho, regras, validação, commits e releases. A estrutura de pastas e os comandos de desenvolvimento saem do README.
- `.markdownlint.json` libera os elementos HTML do cabeçalho desliga a regra do primeiro heading e aceita títulos repetidos em versões diferentes do changelog.

## [0.2.1](https://github.com/promovaweb/herdrfy/compare/v0.2.0...v0.2.1) (2026-11-13)

Esta versão muda o texto do bloco de instruções. Depois de atualizar a skill,
rode `node ~/.agents/skills/herdrfy/scripts/instructions.mjs` em cada projeto
com o bloco (e com `--global`, se gravou os arquivos globais), para receber o
aviso sobre terminal do herdr-core.

### Correções

- O localizador decide a superfície pela árvore de processos, do ancestral mais próximo para cima: processo `herdr-core` dá Desktop, processo `herdr` dá TUI. As variáveis de ambiente só decidem quando a árvore não tem nenhuma das duas. Um terminal do core que herdou `HERDR_ENV=1` e `HERDR_PANE_ID` de um TUI anterior deixava de ser lido como Desktop quando o ambiente vinha primeiro, e a aba pedida abria no TUI.
- A resposta do localizador traz `detection` com `process`, `env` e `inheritedEnv` nas duas superfícies e fora do Herdr. A saída em texto abre com uma linha `Warning:` quando as variáveis da outra superfície estão herdadas, dizendo qual comando chega onde.
- `inheritedEnv` inclui `HERDR_SOCKET_PATH` e `HC_TERMINAL_SOCKET`, as variáveis que levam os comandos `herdr` e `hc` aos seus servidores, e é medido contra a superfície da árvore de processos, não contra a pedida em `--surface`.
- `--surface` que contraria a árvore de processos mantém a superfície pedida, marca `mismatch: true` e avisa no texto que os comandos dessa superfície não chegam onde o agente roda.
- Na busca do TUI, quando a árvore de processos indica um terminal do core, o painel vindo de `HERDR_PANE_ID` não é aceito: a resposta é `found: false`, porque esse painel pertence a um TUI que não hospeda este processo.

- Conferido em sessão real do TUI aberta dentro de um terminal do core: o painel herdou `HC_TERMINAL_ID`, e o localizador respondeu TUI e achou o painel pelo processo. A 0.2.0 respondia Desktop nesse caso.

### Documentação

- `SKILL.md`, regras 1 a 4: o localizador decide pela árvore de processos, num terminal do core `herdr` não serve mesmo com `HERDR_ENV=1`, e a conferência de `detection` e `mismatch` vem antes de criar aba, painel ou espaço.
- `references/superficies.md`: ordem de detecção nova, o objeto `detection`, o campo `mismatch` e os exemplos de JSON com os campos novos.
- `assets/instrucoes-bloco.md`: o item da superfície avisa que, num terminal do herdr-core, `herdr` chega ao TUI e não à janela.
- Guia: `docs/user/02-superficies.md` explica por que a informação da pessoa importa quando as variáveis das duas superfícies convivem no mesmo terminal, e `docs/user/07-problemas-comuns.md` ganha a seção "Pedi uma aba no Desktop e ela abriu no TUI", com a causa e o que o agente faz agora.

### Build

- Testes do localizador com um `/proc` falso montado em pasta temporária: terminal do core com variáveis herdadas, painel do TUI com `HC_TERMINAL_ID` herdado, `--surface tui` dentro de um terminal do core e árvore sem `herdr` nem `herdr-core`. O localizador aceita `HERDRFY_PROC_ROOT` e `HERDRFY_PID` para isso, e os testes que dependem do ambiente usam uma tabela de processos vazia. A suíte passa de 18 para 22 testes.

## [0.2.0](https://github.com/promovaweb/herdrfy/compare/v0.1.3...v0.2.0) (2026-11-11)

Esta versão troca nomes de scripts, opções, chaves do JSON e marcadores.
Quem já instalou precisa, depois de atualizar a skill, rodar
`node ~/.agents/skills/herdrfy/scripts/instructions.mjs` em cada projeto com
o bloco de instruções (e com `--global`, se gravou os arquivos globais), para
o bloco apontar para o localizador novo.

### Funcionalidades

- Scripts em inglês, do nome do arquivo às mensagens: `onde.mjs` vira `where.mjs`, `diagnostico.mjs` vira `doctor.mjs` e `instrucoes.mjs` vira `instructions.mjs`. As opções passam a ser `--surface`, `--project`, `--file` e `--remove`, e as chaves do JSON seguem o mesmo idioma (`surface`, `found`, `terminal.space`, `terminal.tab`, `neighbors`, `pending`, `files`, `state`, `conflicts`). Skill, referências, guia e README continuam em português.
- Os marcadores do bloco de instruções passam a ser `<!-- herdrfy:start -->` e `<!-- herdrfy:end -->`. Um bloco gravado com `herdrfy:inicio` e `herdrfy:fim` é reconhecido, aparece como `outdated` no `--check` e é regravado com os marcadores novos, sem duplicar.
- O localizador informa `terminal.placement` no Desktop: `tab` (rótulos `herdr.space` e `herdr.tab` presentes), `unlabeled` (só o rótulo `where`) ou `none`. Informa também `terminal.identity`, copiado do `hc get`.
- Regra nova na skill para terminal sem aba: o que o agente abre fica como auxiliar sem rótulos, com aviso à pessoa, sem copiar rótulos de outro terminal nem montar IDs a partir do texto de `where`.
- Referência nova `references/herdr-core.md`, com os comandos do `hc`: terminais, lançamento, templates, esperas e seus retornos, mensagens entre agentes, comandos demorados, `exec` e `file`, outras máquinas, servidor e limpeza. `references/desktop.md` passa a tratar só da janela: rótulos, painéis, abas e espaços.
- Os três scripts aceitam `--help` e saem com código 2 para argumento desconhecido.

### Correções

- Um terminal com o rótulo `where` e sem `herdr.space` e `herdr.tab` deixava de ser descrito como "fora da janela". O caso apareceu num terminal com `identity: herdr-mobile`, mostrado como `herdrfy / main`.
- `--help` no localizador e no diagnóstico rodava a consulta normal; argumento desconhecido era ignorado nos dois.
- O bloco de instruções mandava perguntar a superfície sempre que a pessoa não a informasse, ao contrário da regra 1 da skill. O bloco agora manda rodar o localizador, que detecta a superfície, e perguntar só quando a detecção falha ou contraria o pedido.
- A procura de executáveis no `PATH` deixa de depender do comando `which`.

### Documentação

- A leitura dos sinais logo depois de lançar um agente fica num lugar só, a seção "Confirmar que a tarefa começou" de `references/orquestracao.md`, com o Herdr TUI no mesmo nível de detalhe do Desktop. `SKILL.md`, `agentes.md` e `herdr-core.md` apontam para ela.
- Guia: os comandos dos scripts trazem o caminho da instalação (`~/.agents/skills/herdrfy/scripts/`), há um capítulo novo de problemas comuns, e os capítulos de superfícies, localização e painéis tratam do terminal aberto fora da janela.
- O fluxo de publicação sai do guia de uso e vai para `CONTRIBUTING.md`, junto com a regra de idioma e a validação.
- README: aviso das permissões liberadas antes da instalação, comandos de atualização e remoção, instalação dos templates, exemplo da saída do localizador e do relato final, e selos de CI, versão e licença.

### Build

- `scripts/validar.mjs` vira `scripts/validate.mjs` e reprova Markdown que ainda cite um nome anterior à 0.2.0.
- Testes do localizador com `hc` e `herdr` falsos no `PATH`: terminal em aba, sem rótulos de aba, sem rótulos, fora de um terminal do core, painel do TUI e falha de leitura. A suíte passa de 9 para 18 testes.

## [0.1.3](https://github.com/promovaweb/herdrfy/compare/v0.1.2...v0.1.3) (2026-11-11)

### Correções

- A confirmação do início da tarefa deixa de falar em "tela vazia": um agente recém-aberto pode mostrar o campo de entrada vazio antes de a tarefa do comando aparecer. O reenvio agora exige duas esperas seguidas sem a tarefa na tela.
- O diálogo de confiança da pasta passa a ser descrito como possível, não certo: numa pasta já aceita, Claude Code e Codex sobem direto.

### Documentação

- Explica o campo `ended` do `hc wait`, a equivalência entre `~/.agents/skills/herdrfy` e os links nas pastas dos agentes, e a frase que dispensa o agente auxiliar de carregar skill em tarefa pequena.

## [0.1.2](https://github.com/promovaweb/herdrfy/compare/v0.1.1...v0.1.2) (2026-11-11)

### Documentação

- README, guia e referência de configuração passam a mostrar a instalação com os agentes escolhidos por `-a` (`-a claude-code -a codex -a opencode`) e avisam que `-y` sem `-a` instala a skill na pasta de todos os agentes que o instalador conhece.

## [0.1.1](https://github.com/promovaweb/herdrfy/compare/v0.1.0...v0.1.1) (2026-11-11)

### Correções

- `npm run validate` e `npm test` passam a apontar os arquivos de teste (`tests/*.test.mjs`). No Node.js 22, `node --test tests/` tratava a pasta como módulo e os workflows `CI` e `Release` falhavam. A 0.1.0 ficou sem GitHub Release por esse motivo; o conteúdo da skill é o mesmo.

## [0.1.0](https://github.com/promovaweb/herdrfy/releases/tag/v0.1.0) (2026-11-11)

### Funcionalidades

- Skill `herdrfy`, orquestradora do Herdr nas duas superfícies: Herdr TUI (`herdr`) e Herdr Desktop com herdr-core (`hc` e `herdr-app`). A pessoa informa a superfície e a skill conduz localização, abertura de painéis, lançamento de agentes, acompanhamento, coleta de resultados e limpeza.
- Regra de lugar: todo painel novo abre na aba de quem pediu. No Desktop, pelos rótulos `herdr.space` e `herdr.tab` do próprio terminal; no TUI, pela divisão do próprio painel. Aba, espaço e workspace novos só a pedido, com `herdr-app` ou, sem ele na máquina, por rótulos do `hc`.
- Agentes sempre com as permissões liberadas, pelo comando completo e sem alias: `claude --permission-mode=auto --dangerously-skip-permissions`, `codex --yolo --no-daemon` e `opencode --auto`, com a forma de passar a primeira tarefa em cada um e o tratamento do diálogo de confiança da pasta.
- Script `onde.mjs`: informa terminal, espaço, aba e vizinhos no Desktop, ou workspace, aba e painel no TUI, em texto ou JSON. Aceita `--superficie` e ignora variáveis `HERDR_*` herdadas em terminais do herdr-core.
- Script `diagnostico.mjs`: lista binários, servidores, integrações do TUI, skills, templates, agentes e arquivos de configuração, com as pendências e o comando de cada uma.
- Script `instrucoes.mjs`: grava, confere e remove o bloco de instruções do Herdrfy no `AGENTS.md` e no `CLAUDE.md` do projeto ou nos arquivos globais dos agentes, entre marcadores e sem tocar no resto do arquivo. Avisa quando o arquivo, fora do bloco, manda iniciar agentes por alias.
- Templates do herdr-core `claude-yolo`, `codex-yolo` e `opencode-yolo`, com o comando completo de cada agente.

### Documentação

- Sete referências da skill: superfícies, agentes, Desktop, TUI, orquestração, configuração e instruções.
- Guia de uso em `docs/user/`, com oito capítulos.

### Build

- `npm run validate` confere estrutura da skill, links, texto de instrução, comandos dos agentes e versão, e roda os testes dos scripts. Workflows `CI` e `Release` no GitHub Actions.
