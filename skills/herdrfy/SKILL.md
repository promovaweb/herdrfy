---
name: herdrfy
description: Orquestra o Herdr e os agentes de código nas duas superfícies, Herdr TUI (comando herdr) e Herdr Desktop com herdr-core (comandos hc e herdr-app). Use quando a pessoa citar Herdr, herdr-core, hc ou Herdr Desktop; quando pedir para abrir painel, aba, espaço ou workspace, dividir a tela, ou chamar, delegar ou rodar em paralelo outro agente (Claude Code, Codex, Antigravity CLI, OpenCode, Muse Code, subagente) num ambiente com HERDR_ENV ou HC_TERMINAL_ID; quando pedir para ler a tela de outro agente, enviar tarefa, esperar resultado, rodar comando demorado ou em outra máquina num terminal separado, ou limpar terminais; e quando pedir para instalar, atualizar ou configurar o Herdr, ou gravar as instruções do Herdr no AGENTS.md, no CLAUDE.md e no ~/.gemini/GEMINI.md. Também avisa quando o Herdr não está instalado e oferece os comandos oficiais de instalação.
---

# Herdrfy

Skill orquestradora do Herdr. Ela cobre as duas superfícies com um método só:
saber onde o agente está, abrir o que foi pedido no lugar certo, iniciar os
agentes com as permissões liberadas, acompanhar o trabalho deles pela tela e
limpar o que abriu.

| Superfície | O que a pessoa vê | Comandos |
| --- | --- | --- |
| Herdr TUI | workspaces, abas e painéis dentro de um terminal | `herdr` |
| Herdr Desktop | janela com espaços, abas e painéis; os terminais vivem no herdr-core | `hc` para terminais e agentes, `herdr-app` para a janela |

## Leitura prévia

Leia só o que a tarefa pede:

| Tarefa | Referência |
| --- | --- |
| Saber a superfície e a posição do agente | [references/superficies.md](references/superficies.md) |
| Iniciar agentes com as flags de permissão | [references/agentes.md](references/agentes.md) |
| Usar o `hc`: terminais, esperas, mensagens, comandos demorados, outras máquinas | [references/herdr-core.md](references/herdr-core.md) |
| Pôr painéis, abas e espaços na janela do Desktop | [references/desktop.md](references/desktop.md) |
| Trabalhar no Herdr TUI | [references/tui.md](references/tui.md) |
| Delegar, confirmar o início, acompanhar, coletar e limpar | [references/orquestracao.md](references/orquestracao.md) |
| Instalar e configurar Herdr, skills, integrações e templates | [references/configuracao.md](references/configuracao.md) |
| Gravar as instruções no `AGENTS.md`, no `CLAUDE.md` e no `~/.gemini/GEMINI.md` | [references/instrucoes.md](references/instrucoes.md) |

Uma vez por sessão, antes do primeiro comando, leia também o manual embutido
no binário da superfície: `hc --skill` no Desktop (e `herdr-app --skill`
quando ele existir), `herdr --skill` ou `herdr <grupo>` sem subcomando no
TUI. Eles acompanham a versão instalada e valem mais que esta skill quando
houver diferença de sintaxe.

Os scripts ficam em `scripts/`, ao lado deste arquivo, e rodam com Node.js 18
ou mais novo. Eles só leem o Herdr, aceitam `--help` e escrevem a saída e as
chaves do JSON em inglês. Nos exemplos, `<skill>` é a pasta desta skill. Numa
instalação feita pelo `npx skills`, `~/.agents/skills/herdrfy` e os links nas
pastas dos agentes, como `~/.claude/skills/herdrfy`, levam aos mesmos
arquivos; qualquer um serve.

| Script | Função |
| --- | --- |
| `where.mjs` | localizador: superfície e posição do agente |
| `doctor.mjs` | estado da instalação e pendências |
| `instructions.mjs` | bloco de instruções no `AGENTS.md`, no `CLAUDE.md` e no `~/.gemini/GEMINI.md` |

## Regras

1. **O localizador detecta, a pessoa confirma.** Rode o localizador sem
   opções: ele decide a superfície pela árvore de processos, do ancestral
   mais próximo para cima, e só usa as variáveis de ambiente quando a árvore
   não tem `herdr-core` nem `herdr` (no macOS, sem `/proc`, começa por
   `TERM_PROGRAM=herdr`, que marca painel do TUI). Quando a pessoa disser se está no TUI
   ou no Desktop, a palavra dela vale mais: passe com `--surface`, confira
   `detection` e `mismatch` na resposta e avise quando a superfície pedida
   não for onde o agente roda. Pergunte uma vez na sessão só quando a
   resposta for `Outside Herdr` ou contrariar o pedido, e guarde a resposta.
2. **Localize antes de agir.** Rode `node <skill>/scripts/where.mjs` antes
   do primeiro comando do Herdr e depois de qualquer mudança de lugar. Use
   os IDs que ele devolve. Não use `HERDR_WORKSPACE_ID`, `HERDR_TAB_ID` e
   `HERDR_PANE_ID` como endereço: elas envelhecem quando o painel é movido e
   aparecem herdadas em terminais do herdr-core.
3. **Um comando por superfície.** No Desktop use `hc` e `herdr-app`, nunca
   `herdr`. No TUI use `herdr`, nunca `hc`. Num terminal do herdr-core,
   `herdr` não serve mesmo com `HERDR_ENV=1` no ambiente: o comando chega ao
   servidor do TUI e cria a aba ou o painel lá, não na janela onde a pessoa
   está. A árvore de processos vale mais que as variáveis, e o localizador
   informa `detection.process`, `detection.env` e as variáveis herdadas em
   `detection.inheritedEnv`. Herança no Desktop ocorre em core anterior à
   0.1.23 ou ainda não reiniciado desde a atualização, quando subiu dentro
   do TUI: mostre à pessoa a linha `Fix:` do localizador, que sugere
   `hc server restart --fresh` num terminal fora do Herdr, e deixe que ela
   rode.
4. **Painel, aba, auxiliar e sequência: a pessoa decide, depois as preferências e o `advice`.** Antes de
   abrir qualquer coisa, confira `detection` e `mismatch` no localizador.
   Com `preference.agents: null`, a pessoa ainda não escolheu: antes de
   abrir o primeiro agente, pergunte uma vez se ela quer agentes em paralelo
   ou um agente por vez e grave a resposta, como em
   [references/configuracao.md](references/configuracao.md#perguntar-paralelo-ou-um-por-vez).
   Não pergunte quando as instruções do projeto ou o pedido já disserem.
   Com `preference.agents: "sequential"`, ou quando as instruções do projeto
   pedirem um agente por vez, o agente seguinte só abre depois de o resultado
   anterior ser lido e aceito; a regra escrita do projeto e a palavra da
   pessoa valem mais.
   Com `open: tab`, cada agente recebe sua própria aba nova. O nome da aba
   de origem ajuda a encontrar o espaço. Confira o ID se houver nomes iguais. No Desktop, mantenha `herdr.space` e use um
   identificador novo para `herdr.tab` a cada lançamento. No TUI, crie uma
   aba por agente no workspace indicado.
   Quando a pessoa disser onde ("ao lado", "embaixo", "numa aba nova",
   "em outro espaço"), faça assim. Sem essa indicação, siga o campo
   `advice` da resposta: `pane` abre na aba de quem pediu, na direção de
   `advice.direction` no TUI; `tab` abre uma aba nova no mesmo espaço ou
   workspace, porque a aba atual não comporta outro painel legível ou
   porque a preferência da pessoa pede aba; `auxiliary` abre no Desktop um
   terminal sem painel. Ao abrir aba por causa do `advice`, diga o motivo
   (`advice.reason`) no relato. Espaço ou workspace novo, só a pedido. No
   Desktop, painel na sua aba repete os rótulos `herdr.space` e
   `herdr.tab` do seu terminal; no TUI, divida o seu painel.
5. **Sem aba, sem rótulo inventado.** Quando o localizador responder
   `placement` diferente de `tab`, o seu terminal não tem aba para repetir.
   Abra o terminal novo sem rótulos, como auxiliar, e diga isso à pessoa
   com o endereço dele. Não copie rótulos de outro terminal nem monte IDs a
   partir do texto de `where`.
6. **Agentes sempre com as permissões liberadas.** Inicie Claude Code, Codex,
   Antigravity CLI (`agy`), OpenCode, Muse Code (`muse`) e qualquer outro agente pelo comando
   completo com as flags da tabela de [references/agentes.md](references/agentes.md).
   Não use alias de shell (`cc`, `cx`, `oc`), não use `zsh -ic` e não inicie
   agente sem as flags. Se o `AGENTS.md`, o `CLAUDE.md` ou o `GEMINI.md` do
   ambiente mandar iniciar por alias, o pedido de usar esta skill vale para o
   lançamento: use o comando completo, que leva as mesmas flags, e avise a
   pessoa da diferença entre as duas regras no relato final.
7. **Agente interativo, em segundo plano.** Nada de modo de impressão única
   (`claude -p`, `codex exec`, `agy -p`, `opencode run`, `muse exec`): o agente precisa
   continuar visível, receber novas mensagens e aceitar que a pessoa assuma o
   terminal.
8. **Leia a tela antes de reenviar, responder ou resumir.** Um envio que
   falhou pode ter chegado. Um status vazio pode ser um diálogo de confiança
   da pasta. Um resultado só vale depois de lido na tela ou no arquivo.
9. **Espere com os comandos do Herdr.** Use `hc wait` e
   `herdr agent wait`/`herdr pane wait-output`. Não use `sleep` nem laço de
   consulta.
10. **Pergunta de permissão é da pessoa.** Quando um agente parar em
    `blocked` com uma pergunta ou pedido de aprovação, leia a tela e leve a
    pergunta à pessoa. A exceção é o diálogo de confiança da pasta que a
    própria pessoa indicou para o trabalho: aceite e siga.
11. **Encerre só o que você abriu.** Não feche painéis, abas, espaços,
    workspaces ou sessões de outra origem. Nunca rode `hc server stop`,
    `hc server restart` ou `herdr server stop` sem pedido explícito.
12. **Foco fica com a pessoa.** No TUI use `--no-focus`. No Desktop não mude
    o que a janela mostra sem pedido: `herdr-app do tab.new` e `space.new`
    levam `--focus false`, salvo quando a pessoa pedir para ir até a aba.
13. **Pergunta sai pela ferramenta de perguntas.** Sempre que esta skill
    mandar perguntar, confirmar ou pedir algo à pessoa, use a ferramenta de
    perguntas do programa onde você roda (`AskUserQuestion` no Claude Code,
    `request_user_input` no Muse Code, a equivalente da sua lista de
    ferramentas nos demais). Faça uma pergunta por vez, com opções curtas, a
    recomendada primeiro e o contexto dentro da própria pergunta. Escreva a
    pergunta no texto só quando a sessão não oferecer essa ferramenta.

## Passos

### 1. Localizar

Rode no início da sessão, antes de qualquer comando do Herdr, sempre que a
skill for acionada.

```bash
node <skill>/scripts/where.mjs                     # detecta a superfície
node <skill>/scripts/where.mjs --surface desktop   # ou tui, quando a pessoa informou
node <skill>/scripts/where.mjs --json              # para ler por script
```

Para descobrir os destinos citados pela pessoa, rode a árvore da superfície:

```bash
node <skill>/scripts/where.mjs --surface desktop --tree --json
node <skill>/scripts/where.mjs --surface tui --tree --json
```

Procure em `tree.spaces[].tabs[].panes[]`. No Desktop, `pane.id` identifica
o painel e `pane.terminal` fornece o endereço aceito pelo `hc`. Compare o
endereço inteiro, incluindo a máquina. Se dois caminhos tiverem o mesmo nome,
apresente os IDs e peça que a pessoa indique o destino antes de agir.
Com `detection.sharedDaemon`, o Codex está separado do painel que abriu a
conversa. Consulte a árvore mesmo com `found: false`. Para que os comandos
de uma nova sessão herdem o terminal, inicie com `codex --yolo --no-daemon`.

Guarde da resposta: no Desktop, o endereço do terminal (`t1s`), o espaço
(`sp...`), a aba (`tb...`), o `placement`, a pasta e se o `herdr-app` existe
na máquina; no TUI, o workspace (`w1`), a aba (`w1:t1`) e o painel
(`w1:p1`). Com `found: false`, o agente não roda dentro daquela superfície:
opere por IDs explícitos da lista devolvida e avise a pessoa antes de abrir
qualquer coisa. Guarde também `advice` (onde abrir o próximo terminal) e
`agent` (quem é você e se subiu com a flag de permissão). Detalhes em
[references/superficies.md](references/superficies.md).

Herdr ausente: a resposta traz `Not installed` e a lista `install` com os
comandos oficiais para o sistema da pessoa. Diga que o Herdr não está
instalado, mostre os comandos da superfície que ela quer usar e rode só com
o aceite dela. Depois da instalação, o agente precisa rodar dentro do Herdr
para usar painéis e abas: a pessoa abre o `herdr` ou o Herdr Desktop e
inicia o agente ali. Até lá, siga o pedido sem o Herdr, se ele não depender
disso.

### 2. Conferir a instalação, quando o pedido for configurar

```bash
node <skill>/scripts/doctor.mjs
```

A saída lista binários, servidores, integrações, skills, templates, agentes e
as pendências (`Pending`) com o comando de cada uma. Siga
[references/configuracao.md](references/configuracao.md) para resolver.
Instalação de binário e mudança em arquivo de configuração da pessoa pedem a
confirmação dela, salvo quando o pedido já for esse.

### 3. Abrir o lugar do trabalho

Abra onde a pessoa disse ou, sem indicação, onde `advice.open` aponta
(regra 4). Painel na aba de quem pediu, com um shell:

```bash
# Desktop, placement "tab": mesmos rótulos do seu terminal
hc run --bg --name <nome> --cwd "$PWD" \
  --label herdr.space=<seu-espaço> --label herdr.tab=<sua-aba>

# Desktop, placement "unlabeled" ou "none": auxiliar sem rótulos (regra 5)
hc run --bg --name <nome> --cwd "$PWD"

# TUI: divide o seu painel na direção de advice.direction, sem tirar o foco
herdr pane split <seu-painel> --direction <right|down> --cwd "$PWD" --no-focus
```

Com `advice.open: "tab"`, a aba nova fica no espaço ou workspace de quem
pediu: no Desktop, um `herdr.tab` novo com o seu `herdr.space`; no TUI,
`herdr tab create --workspace <seu-workspace> --no-focus`. Os comandos estão
em [references/desktop.md](references/desktop.md) e
[references/tui.md](references/tui.md).

### 4. Iniciar o agente com as permissões liberadas

| Agente | Desktop (`hc run --bg ...`) | TUI (`herdr agent start <nome> ...`) |
| --- | --- | --- |
| Claude Code | `claude --permission-mode=auto --dangerously-skip-permissions "<tarefa>"` | `--kind claude --pane <p> -- --permission-mode=auto --dangerously-skip-permissions` |
| Codex | `codex --yolo --no-daemon "<tarefa>"` | `--kind codex --pane <p> -- --yolo --no-daemon` |
| Antigravity CLI | `agy --dangerously-skip-permissions --no-server -i "<tarefa>"` | `--kind agy --pane <p> -- --dangerously-skip-permissions --no-server` |
| OpenCode | `opencode --standalone --auto --prompt "<tarefa>"` | `--kind opencode --pane <p> -- --standalone --auto` |
| Muse Code | `muse --yolo "<tarefa>"` | `--kind muse --pane <p> -- --yolo` |

```bash
# Desktop: painel na sua aba, agente e primeira tarefa no mesmo comando
hc run --bg --name revisor --cwd "$PWD" \
  --label herdr.space=<seu-espaço> --label herdr.tab=<sua-aba> \
  claude --permission-mode=auto --dangerously-skip-permissions \
  "Revise só src/x.ts, sem editar e sem abrir outros agentes. Ao terminar ou travar, avise com: hc send $HC_TERMINAL_ID '<resultado>'"

# TUI: painel novo, depois o agente, depois a tarefa
herdr pane split <seu-painel> --direction right --cwd "$PWD" --no-focus
herdr agent start revisor --kind claude --pane <painel-novo> -- \
  --permission-mode=auto --dangerously-skip-permissions
herdr agent prompt revisor "Revise só src/x.ts, sem editar." --wait --timeout 300000
```

Para Codex, Antigravity CLI (`agy`), OpenCode e Muse Code (`muse`) troque só o comando, conforme a
tabela acima e [references/agentes.md](references/agentes.md). No `agy`, passe
a primeira tarefa no Desktop com `-i` (`--prompt-interactive`). Dê a cada
agente um nome único, um escopo exato e a forma de avisar o fim.

### 5. Confirmar que a tarefa começou

```bash
hc wait revisor --timeout 30 && hc read revisor                    # Desktop
herdr agent read revisor --source recent-unwrapped --lines 120     # TUI
```

A tarefa começou quando ela aparece na tela com o agente em `working` ou já
com resposta. Um agente parado sem a tarefa na tela costuma estar subindo ou
num diálogo de confiança da pasta: espere e releia. Reenvie só depois de
duas esperas seguidas com o agente parado, o campo de entrada vazio e a tela
sem a tarefa nem a resposta. A leitura de cada retorno, nas duas superfícies,
está em
[references/orquestracao.md](references/orquestracao.md#confirmar-que-a-tarefa-começou).

### 6. Acompanhar, conversar e coletar

| Ação | Desktop | TUI |
| --- | --- | --- |
| Listar | `hc ls` | `herdr agent list`, `herdr pane list` |
| Ver um | `hc get <t>` | `herdr agent get <alvo>` |
| Ler a tela | `hc read <t> --lines 120` | `herdr agent read <alvo> --source recent-unwrapped --lines 120` |
| Enviar tarefa | `hc send <t> "..."` | `herdr agent prompt <alvo> "..."` |
| Enviar e esperar | `hc send --wait <t> "..."` | `herdr agent prompt <alvo> "..." --wait --timeout <ms>` |
| Esperar | `hc wait <t>`, `hc wait --children all` | `herdr agent wait <alvo> --timeout <ms>` |
| Teclas | `hc keys <t> esc` | `herdr agent send-keys <alvo> esc` |
| Parar o turno | `hc interrupt <t>` | `herdr agent send-keys <alvo> esc` |

Continue o seu trabalho enquanto os agentes trabalham. Peça respostas longas
em arquivo e leia o arquivo. No Desktop, `hc read` de um agente em `working`
devolve só a tela visível, mesmo com `--lines`; o histórico vem depois que
ele para. O aviso que o agente envia com `hc send` chega antes de o turno
dele acabar: a espera volta com `reason: message` e o agente ainda em
`working`. Espere mais uma vez até `idle` ou `done` antes de encerrar. Os
padrões de delegação estão em
[references/orquestracao.md](references/orquestracao.md).

### 7. Limpar

Depois de ler e aceitar o resultado, encerre o que você abriu:

```bash
hc kill <t> && hc rm <t>          # Desktop
herdr pane close <painel>          # TUI
```

Deixe aberto o que a pessoa pediu para manter visível.

### 8. Gravar as instruções, quando o pedido for configurar o projeto

```bash
node <skill>/scripts/instructions.mjs --check     # confere
node <skill>/scripts/instructions.mjs             # AGENTS.md e CLAUDE.md do projeto
node <skill>/scripts/instructions.mjs --global    # arquivos globais (inclui ~/.gemini/GEMINI.md)
```

O bloco fica entre marcadores e é trocado a cada execução, sem tocar no resto
do arquivo. Detalhes em [references/instrucoes.md](references/instrucoes.md).

## Marcos

- Superfície e posição confirmadas pelo localizador, com a palavra da pessoa
  quando ela informou.
- Cada terminal novo onde a pessoa disse ou onde `advice` apontou, com o
  motivo dito à pessoa quando virou aba nova.
- Cada agente iniciado pelo comando completo com as flags de permissão,
  conferido em `hc get <t>` (campos `argv` e `foreground.argv`) ou em
  `herdr pane process-info --pane <id>`.
- Tarefa de lançamento vista na tela do agente.
- Resultado lido na tela ou no arquivo antes de qualquer resumo.
- Terminais e painéis auxiliares encerrados; os da pessoa, intactos.

## Saída

Ao terminar, informe em poucas linhas:

- a superfície e a posição usadas (terminal, espaço e aba, ou workspace, aba
  e painel);
- quando o Herdr não estava instalado, os comandos oferecidos e o que a
  pessoa escolheu;
- o que foi aberto, com nome, endereço e comando de cada agente, e se ficou
  em painel ou como auxiliar sem painel;
- o resultado de cada agente, com o caminho do arquivo quando houver;
- o que ficou aberto de propósito e o que foi encerrado;
- o que ficou pendente de resposta da pessoa, como um agente parado em
  `blocked`.
