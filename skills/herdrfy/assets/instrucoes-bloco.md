## Herdr (Herdrfy)

Este ambiente usa a skill `herdrfy` para trabalhar no Herdr. Carregue a skill
antes de controlar terminais, painéis, abas, espaços ou outros agentes.

1. **Localização.** Antes do primeiro comando do Herdr, rode o localizador e
   use os IDs que ele devolve:

   ```bash
   {{WHERE}}
   ```

   Ele detecta a superfície pela árvore de processos e só depois pelas
   variáveis. As variáveis `HERDR_WORKSPACE_ID`, `HERDR_TAB_ID` e
   `HERDR_PANE_ID` ficam velhas quando o painel muda de lugar. Quando ele
   responder `Not installed`, avise a pessoa e ofereça os comandos da lista
   de instalação; rode só com o aceite dela.
   Para localizar um destino, acrescente `--surface desktop --tree --json`
   ou `--surface tui --tree --json`. Leia espaço, aba, painel e terminal
   em `tree.spaces[].tabs[].panes[]`. No daemon compartilhado do Codex,
   `found: false` indica origem desconhecida. Confirme nomes repetidos
   pelos IDs antes de escolher. O foco da janela pertence à pessoa.
2. **Superfície.** No Herdr TUI o comando é `herdr`. No Herdr Desktop o
   comando é `hc` (herdr-core), com `herdr-app` para a janela quando ele
   existe na máquina. Num terminal do herdr-core, `herdr` não serve mesmo com
   `HERDR_ENV=1` no ambiente: o comando chega ao TUI, não a esta janela.
   Quando a pessoa informar a superfície, repasse com `--surface tui` ou
   `--surface desktop` e confira `mismatch` na resposta. Pergunte uma vez na
   sessão só quando o localizador responder `Outside Herdr` ou a resposta
   contrariar o pedido.
3. **Onde e como abrir agentes.** Respeite as preferências configuradas
   (`open` e `agents`). Com `agents` ainda sem valor e sem regra no
   projeto, pergunte à pessoa uma vez, antes do primeiro agente: em paralelo
   ou um agente por vez? Grave a resposta. Com `agents: sequential`, ou quando as instruções
   do projeto pedirem um agente por vez, abra o seguinte só depois de ler e
   aceitar o resultado anterior; a regra escrita do projeto e a palavra da
   pessoa valem mais. Com `open: tab`, cada agente ou subagente recebe uma
   aba nova no espaço ou workspace indicado (quando abrir mais de um ao
   mesmo tempo, crie uma aba distinta por agente). Confirme o ID do espaço
   se o nome da aba se repetir. No Desktop, use um ID novo de `herdr.tab`
   para cada lançamento e confira o destino com `hc get`. No TUI, use
   `herdr tab create --workspace <id> --no-focus`. Espaço ou workspace
   novo, só a pedido.
4. **Agentes com permissões liberadas.** Inicie todo agente pelo comando
   completo, com as flags abaixo, sem alias de shell:

   | Agente | Desktop (`hc`) | TUI (`herdr agent start ... --`) |
   | --- | --- | --- |
   | Claude Code | `claude --permission-mode=auto --dangerously-skip-permissions` | `--permission-mode=auto --dangerously-skip-permissions` |
   | Codex | `codex --yolo --no-daemon` | `--yolo --no-daemon` |
   | Antigravity CLI | `agy --dangerously-skip-permissions --no-server` | `--dangerously-skip-permissions --no-server` |
   | OpenCode | `opencode --standalone --auto` | `--standalone --auto` |
   | Muse Code | `muse --yolo` | `--yolo` |

   Para outro agente, leia o `--help` dele e use a flag que libera as
   permissões.
5. **Ler antes de agir.** Leia a tela do agente antes de reenviar uma tarefa,
   responder a um diálogo ou resumir um resultado.
6. **Perguntas.** Para perguntar, confirmar ou pedir algo à pessoa, use a
   ferramenta de perguntas do programa onde você roda, como a
   `AskUserQuestion` do Claude Code, uma pergunta por vez. Pergunte no
   texto só quando a sessão não tiver essa ferramenta.
7. **Limpeza.** Encerre só o que você abriu. Nunca pare o servidor do Herdr
   ou o core da pessoa.
