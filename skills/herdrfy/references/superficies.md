# Superfícies e localização

O Herdr tem dois produtos com comandos diferentes. A skill trata cada um como
uma superfície.

| | Herdr TUI | Herdr Desktop |
| --- | --- | --- |
| O que é | multiplexador dentro de um terminal | aplicativo de janela |
| Quem mantém os terminais | servidor do `herdr` | herdr-core (`hc`) |
| Hierarquia | sessão, workspace, aba, painel | máquina, espaço, aba, painel, terminal |
| Endereços | `w1`, `w1:t1`, `w1:p1` | terminal `t7` ou `maquina/t7`; espaço `sp<32 hex>`; aba `tb<32 hex>` |
| Comando de controle | `herdr` | `hc` para terminais e agentes; `herdr-app` para a janela |
| Sinal no ambiente | `HERDR_ENV=1` e `TERM_PROGRAM=herdr` | `HC_TERMINAL_ID=<endereço>` |
| Estado do agente | detectado pela tela e pelas integrações | informado pelo próprio programa (OSC 7501) |
| Manual embutido | `herdr --skill` | `hc --skill` e `herdr-app --skill` |

O herdr-core também roda sem janela, num servidor, e atende outros clientes
além da janela do Desktop. Em todos esses casos a superfície continua sendo
"Desktop" para esta skill: os comandos são os do `hc`, descritos em
[herdr-core.md](herdr-core.md).

## Quem define a superfície

Rode o localizador sem opções: ele decide a superfície pela árvore de
processos e só depois pelas variáveis. A ordem de detecção é:

1. Árvore de processos, do processo atual para os ancestrais. O ancestral
   mais próximo decide: processo de nome `herdr-core` dá Desktop, processo
   de nome `herdr` dá TUI. O mais próximo vence para cobrir um TUI iniciado
   dentro de um terminal do core e o contrário.
2. Sem `herdr-core` nem `herdr` na árvore, ou sem `/proc` (macOS e Windows),
   decidem as variáveis, nesta ordem: `TERM_PROGRAM=herdr` dá TUI;
   `HC_TERMINAL_ID` presente dá Desktop e vence `HERDR_ENV=1`, que dá TUI.
   O Herdr TUI 0.9.2 e mais novos gravam `TERM_PROGRAM=herdr` em cada
   painel, e o herdr-core troca esse valor pela identidade dele nos seus
   terminais (`ghostty`, ou `herdr-mobile` num terminal aberto pelo
   celular). Por isso `TERM_PROGRAM` aponta o hospedeiro mais próximo mesmo
   quando as variáveis da outra superfície vieram junto.
3. Sem sinais do Herdr, a superfície fica vazia. No Linux, se a árvore
   identifica o daemon compartilhado do Codex, o localizador ignora os
   endereços herdados mesmo que apontem para um terminal vivo. Ele devolve
   `detection.sharedDaemon: true` e `found: false`. Consulte os destinos
   com `--surface desktop --tree` ou `--surface tui --tree`.

As variáveis de posição sozinhas enganam. A partir do herdr-core 0.1.23, um
core parado sempre inicia com o ambiente de login, e os terminais deixaram de
herdar o ambiente de quem iniciou o core. A herança de `HERDR_ENV=1`,
`HERDR_SOCKET_PATH`, `HERDR_WORKSPACE_ID`, `HERDR_TAB_ID` e `HERDR_PANE_ID`
no Desktop passou a ocorrer em core anterior à 0.1.23 ou ainda não reiniciado
desde a atualização, quando subiu de dentro de um painel do TUI. No sentido
contrário, um painel do TUI aberto dentro de um terminal do core herda
`HC_TERMINAL_ID`.

Para limpar a herança num core anterior à 0.1.23 ou iniciado antes da
atualização, a pessoa roda, num terminal fora do Herdr:

```bash
hc server restart --fresh
```

O core passa a usar o ambiente desse shell nos terminais novos, sem encerrar
os programas que rodam (exige herdr-core 0.1.20). Os terminais já abertos
mantêm o ambiente antigo. É uma reinicialização do core da pessoa: sugira e
deixe que ela rode, ou rode só com o pedido explícito dela.

A resposta traz o objeto `detection` nas duas superfícies e fora do Herdr:

```json
"detection": {
  "process": "desktop",
  "env": "desktop",
  "termProgram": "ghostty",
  "inheritedEnv": ["HERDR_ENV", "HERDR_PANE_ID"]
}
```

- `process` é a superfície que a árvore de processos deu, ou `null`.
- `env` é a superfície que as variáveis dariam sozinhas, ou `null`.
- `termProgram` repete `TERM_PROGRAM`, ou `null`: `herdr` num painel do
  TUI, a identidade do core num terminal do Desktop.
- `inheritedEnv` lista as variáveis da outra superfície presentes no
  ambiente, medidas contra a superfície da árvore de processos:
  `HERDR_ENV`, `HERDR_SOCKET_PATH`, `HERDR_PANE_ID`, `HERDR_WORKSPACE_ID`
  e `HERDR_TAB_ID` num terminal do core, `HC_TERMINAL_ID` e
  `HC_TERMINAL_SOCKET` num painel do TUI. `HERDR_SOCKET_PATH` é a que leva o comando `herdr` até o servidor
  do TUI. Lista vazia quando não há nenhuma. A saída em texto abre com uma linha
  `Warning:` nesse caso. Num terminal do core, uma linha `Fix:` sugere o
  `hc server restart --fresh` descrito acima.

Quando a pessoa informar ("estou no TUI", "estou no Desktop"), a palavra dela
vale mais que a detecção: passe com `--surface`. O script aceita os
sinônimos `core` e `hc` para `desktop`, e `herdr` para `tui`. Se a superfície
pedida contrariar `detection.process`, a resposta mantém a superfície pedida
e acrescenta `"mismatch": true`, e o texto abre com um `Warning:` dizendo que
os comandos dessa superfície não chegam onde o agente roda. Nesse caso,
confirme com a pessoa antes de criar aba, painel ou espaço.

Pergunte uma vez na sessão quando a resposta for `Outside Herdr` e o pedido
envolver o Herdr, ou quando a pessoa citar uma superfície diferente da
detectada. Depois da resposta, não pergunte de novo.

## Localizador

```bash
node <skill>/scripts/where.mjs                     # detecta a superfície
node <skill>/scripts/where.mjs --surface desktop   # ou tui, quando a pessoa informou
node <skill>/scripts/where.mjs --json              # para ler por script
node <skill>/scripts/where.mjs --help
```

Os scripts da skill escrevem a saída e as chaves do JSON em inglês. Códigos
de saída: `0` respondeu, `1` não conseguiu ler o Herdr, `2` argumento
inválido.

### Resposta no Desktop

```json
{
  "surface": "desktop",
  "found": true,
  "cli": "hc",
  "window": { "cli": "herdr-app", "available": false },
  "terminal": {
    "id": "t1s",
    "name": null,
    "where": "promovaweb / docs",
    "space": "sp8ecd504c8ef5fec59681282f5b26d8c8",
    "tab": "tb7ec6e34ffe93cd49a498cc401f4596ab",
    "placement": "tab",
    "identity": "ghostty",
    "cwd": "/home/ana/projeto",
    "program": "claude-code",
    "state": "live",
    "status": "working",
    "parent": null
  },
  "neighbors": [{ "id": "t16", "program": "codex", "status": "idle" }],
  "detection": { "process": "desktop", "env": "desktop", "termProgram": "ghostty", "inheritedEnv": [] }
}
```

- `terminal.id` é o seu endereço. Passe-o aos agentes que você abrir, para
  eles avisarem com `hc send`.
- `window.positions` reúne as ocorrências do endereço do terminal no layout.
  Com uma ocorrência local, `terminal.space`, `terminal.tab` e `terminal.pane`
  vêm dessa posição. Sem ela, espaço e aba podem vir dos rótulos. O ID do
  painel fica vazio quando não foi possível distinguir uma ocorrência.
- `where` é o rótulo legível "espaço / aba" escrito por quem mostra o
  terminal.
- `terminal.placement` resume os três casos de posição, descritos abaixo.
- `terminal.identity` repete o campo `identity` do `hc get`. No `hc`
  0.1.21, os terminais da janela trazem `ghostty` e um terminal aberto pelo
  celular, sem rótulos de aba, trouxe `herdr-mobile`; o mesmo valor aparece
  em `TERM_PROGRAM`. O manual do `hc` não descreve o campo: use-o como pista
  para o relato, não como regra.
- `neighbors` lista os outros terminais da mesma aba.
- `window.available` diz se o `herdr-app` existe nesta máquina. Quando a
  janela roda em outro computador, ele não existe aqui e a aba ou o painel
  sai pelos rótulos do `hc`.
- `found: false`: este processo não é um terminal do core. A lista
  `neighbors` traz todos os terminais vivos para você operar por endereço.

### Os três casos de `placement`

| `placement` | Rótulos do terminal | Como abrir um painel novo |
| --- | --- | --- |
| `tab` | `herdr.space` e `herdr.tab` presentes | repita os dois rótulos; o painel entra na sua aba |
| `unlabeled` | `where` presente, sem `herdr.space` e `herdr.tab` | não existe aba para repetir; siga [desktop.md](desktop.md#terminal-sem-rótulos-de-aba) |
| `none` | nenhum dos três | o terminal está fora da janela; siga a mesma seção |

O caso `unlabeled` foi visto num terminal com `identity: herdr-mobile`: ele
é mostrado com um nome de espaço e aba, mas não carrega os IDs que a janela
usa para encaixar painéis. Não invente os rótulos a partir do texto de
`where`.

### Resposta no TUI

```json
{
  "surface": "tui",
  "found": true,
  "cli": "herdr",
  "workspace": { "id": "w1", "label": "api" },
  "tab": { "id": "w1:t2", "label": "agentes", "panes": 2 },
  "pane": { "id": "w1:p5", "cwd": "/home/ana/api", "agent": "claude", "size": { "width": 200, "height": 50 } },
  "neighbors": [{ "id": "w1:p6", "agent": "codex", "status": "idle", "cwd": "/home/ana/api" }],
  "envCurrent": true,
  "method": "processes",
  "workspaces": [{ "id": "w1", "label": "api", "tabs": 2, "panes": 4 }],
  "detection": { "process": "tui", "env": "tui", "termProgram": "herdr", "inheritedEnv": [] }
}
```

- `pane.id` é o seu painel. Use-o como alvo explícito de `pane split` e
  `pane layout`.
- `method: "processes"` significa que o painel foi achado pelo shell do
  próprio processo. `method: "env"` significa que o script caiu nas
  variáveis de ambiente, sem conferir; trate a posição como provável e
  confirme com `herdr pane get <id>`. Quando `detection.process` for
  `desktop`, o script não usa essa queda para as variáveis: um terminal do
  core não roda num painel deste TUI, e as variáveis vêm de um TUI anterior.
- `mismatch: true` aparece só quando `--surface` contraria a árvore de
  processos. A posição continua sendo procurada na superfície pedida, e o
  texto abre com o aviso de que os comandos dela não chegam onde o agente
  roda.
- `envCurrent: false` avisa que `HERDR_PANE_ID` aponta para um ID antigo.
  Use o ID devolvido.
- `found: false`: este processo não roda num painel da sessão padrão. Opere
  só com IDs explícitos lidos de `workspaces`, `herdr pane list` e
  `herdr agent list`, sem `--current`, e diga isso à pessoa antes de abrir
  painéis.

- `pane.size` é a largura e a altura do seu painel, em colunas e linhas;
  `null` quando o servidor não informou. `tab.panes` conta os painéis da
  aba, e `neighbors` lista os outros painéis dela, com o agente e o estado.

## Campos comuns às duas superfícies

```json
"installed": { "herdr": true, "hc": true, "herdrApp": false },
"agent": { "name": "claude", "source": "process", "pid": 4120, "permissions": true },
"preference": { "open": "auto", "agents": null, "file": "/home/ana/.config/herdrfy/config.json", "exists": false },
"advice": { "open": "pane", "direction": "right", "reason": "the pane is 200x50; both halves stay readable", "source": "layout" }
```

- `installed` diz quais binários estão no PATH: `herdr`, `hc` e
  `herdr-app`.
- `install` só aparece quando falta o comando da superfície (com
  `missing: "hc"` ou `missing: "herdr"`) ou quando nenhum binário do Herdr
  existe. Traz os comandos oficiais para o sistema da pessoa, um por produto
  (`tui`, `desktop`, `core`). Mostre à pessoa e rode só com o aceite dela.
- `agent` é o agente que roda o localizador: o agente conhecido mais
  próximo na árvore de processos (`source: "process"`, reconhecendo também
  `muse-bin-<versão>` como `muse`), o programa que o
  Herdr informa para o terminal ou o painel (`"herdr"`, mapeando
  `antigravity` para `agy` e mantendo `muse`) ou as variáveis `CLAUDECODE=1` e
  `ANTIGRAVITY_AGENT` (`"env"`). `permissions: true` confirma a flag que
  dispensa aprovações na linha de comando dele (ou no processo cliente logo
  acima, como no OpenCode `--standalone`); `false` mostra que ele
  subiu sem a flag, e vale avisar a pessoa; `null`, que não deu para
  conferir (por exemplo, no serviço compartilhado `opencode serve --service`).
- `preference` é a preferência gravada pela pessoa (ver
  [configuracao.md](configuracao.md#preferência-de-painel-ou-aba-e-de-execução-dos-agentes)):
  `open` (`auto`, `pane` ou `tab`) e `agents` (`parallel`, `sequential` ou
  `null`, quando a pessoa ainda não escolheu e você precisa perguntar). Um
  valor inválido vira `auto` ou `null` com `error`, sem perder a outra chave
  válida. Na saída em texto, a escolha aparece na linha `Agents:`.
- `advice` diz onde abrir o próximo terminal quando a pessoa não disse.
  A palavra dela vale mais que o `advice`.

### Como o `advice` é calculado

| Situação | `advice.open` |
| --- | --- |
| Desktop sem terminal do core, ou com `placement` diferente de `tab` | `auxiliary` |
| Preferência `pane` ou `tab` gravada | o valor da preferência |
| TUI com 4 painéis ou mais na aba | `tab` |
| TUI com metade da largura em 80 colunas ou mais | `pane`, `direction: "right"` |
| TUI com metade da altura em 20 linhas ou mais | `pane`, `direction: "down"` |
| TUI com painel menor que isso | `tab` |
| Desktop com 3 terminais ou mais na aba | `tab` |
| Desktop com menos de 3 | `pane`; a janela escolhe a posição |
| TUI sem painel achado, fora do Herdr ou comando ausente | `null`: pergunte antes de abrir |

O Herdr TUI divide um painel em duas metades exatas: 120 colunas viram duas
de 60. Abaixo de 80 colunas ou de 20 linhas, a tela de um agente quebra em
linhas curtas e fica difícil de ler; por isso o `advice` troca o painel por
uma aba. `advice.source` diz de onde veio a recomendação: `preference`,
`layout` ou `placement`.

## Depois de mudar de lugar

Um painel do TUI movido para outro workspace recebe ID novo. Um terminal do
Desktop levado para outra aba troca o rótulo `herdr.tab`. Rode o localizador
de novo depois de `herdr pane move`, depois que a pessoa disser que moveu a
aba, e no começo de cada sessão retomada.

## Sessões e máquinas

- TUI: sessões nomeadas são servidores separados. `herdr session list` mostra
  quais rodam. Sem `--session`, os comandos falam com a sessão do painel.
  Máquinas salvas usam o prefixo `herdr --machine <rótulo> ...`, e os IDs
  valem só dentro daquela máquina.
- Desktop: `hc machine ls` lista as máquinas. Um terminal remoto tem endereço
  `maquina/t7`; use o endereço inteiro em todos os comandos.
