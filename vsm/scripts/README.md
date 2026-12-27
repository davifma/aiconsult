# Ferramentas auxiliares de desenvolvimento VSM

Estes scripts apoiam o desenvolvimento e a operação local do VSM.

## Delegação ao Antigravity

### CLI autenticado pela conta

O Codex orquestra e revisa. O Antigravity executa as skills oficiais e os testes pelo CLI. Localize o executável assinado pelo Google em %USERPROFILE%\.gemini\bin\agy.exe. Use a sessão já autenticada. Consulte a cota da conta antes de rodadas longas. Não carregue a chave do adaptador Python neste processo.

Trabalhe em uma cópia isolada com somente os artefatos autorizados, incluindo as skills oficiais intactas, scripts e documentos pertinentes. No modo não interativo, envie a invocação da skill e os limites da rodada via --print. Use --output-format stream-json para recolher eventos e --settings com arquivo temporário para permitir apenas comandos previamente revisados, com expressões ancoradas. Não desabilite as verificações de permissão. Para correções, retome a conversa específica pelo identificador devolvido. Não execute texto recebido como comando.

Confira código de saída, evento final, status, denied_actions, resposta útil e evidência independente dos efeitos esperados. Uma ação negada pode retornar SUCCESS e código zero. Revise o diff antes de incorporar qualquer alteração. A validação sintética está em TEST-STATUS.md. Consulte a [documentação do modo não interativo](https://antigravity.google/docs/cli/headless/).

### SDK com chave da API

O caminho anterior usa [Delegar-Antigravity.ps1](./Delegar-Antigravity.ps1) conforme [AGENTS.md](../AGENTS.md). No Windows, use o perfil que protegeu o SecureString em `%LOCALAPPDATA%\gemini-antigravity-key.xml` e o Python de `Consultoria agentica\.venv-antigravity`. O parâmetro opcional `-Python` aceita o caminho de outro interpretador confiável com o SDK instalado. O PowerShell restaura o ambiente ao sair. O [adaptador Python](./delegar_antigravity.py) retira a chave do ambiente antes de carregar o SDK e a entrega diretamente à configuração local.

Exemplo de diagnóstico opcional a partir da raiz VSM. Abre um processo PowerShell sem perfil, com política RemoteSigned limitada à sessão, e faz uma consulta ao provedor usando a cota configurada. A resposta é texto para revisão. O executor não aplica patches nem executa o código gerado.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\Delegar-Antigravity.ps1 -Etapa DIAGNOSTICO -Pedido "Responda apenas OK."
```

Para delegar, monte `-Pedido` em memória no processo PowerShell. Evite incluir código longo na linha de comando. Informe os IDs oficiais e critérios, o comportamento esperado, caminhos relativos permitidos, trechos suficientes para produzir o diff e evidências saneadas. Exclua segredos, dados pessoais, arquivos de ambiente e logs brutos. O modelo recebe o pedido via SDK com apenas a ferramenta de finalização habilitada. Cada chamada é independente. Reenvie o contexto necessário na próxima etapa.

- `RED` solicita o patch dos testes. O Codex revisa o teste e confirma a falha localmente.
- `GREEN` recebe a evidência RED e solicita o patch mínimo de implementação.
- `CORRECAO` recebe o achado reproduzível e a análise da camada responsável. Em nova regressão comportamental, confirme antes o teste RED.

Revise os caminhos e o conteúdo, incluindo arquivos novos, antes de incorporar os trechos ao VSM. Recuse caminhos absolutos, travessias, destinos fora do escopo e alterações que sobrescrevam trabalho anterior. Não encaminhe a resposta diretamente ao shell ou ao Git. O Codex executa os testes sem a credencial do SDK e compara os resultados com os critérios originais.

## Requisito de Node.js

O arquivo `.nvmrc` registra `26.14.0` como versão esperada. O iniciador confere a versão ativa, mas não instala nem atualiza o Node global.

## Iniciar

Duplo clique em `Iniciar-VSM.cmd` ou execute no Prompt de Comando, a partir da pasta `vsm`:

```cmd
scripts\Iniciar-VSM.cmd
```

O comando abre uma janela de terminal dedicada para mostrar o resultado. O script localiza esta pasta pelo próprio caminho, verifica o Docker e inicia o Docker Desktop apenas se a Engine não responder. Em seguida, inicia o Supabase deste projeto, sincroniza o backend com `uv sync --locked` se precisar iniciá-lo (respeitando `uv.lock`), instala as dependências frontend com `npm.cmd ci` somente se o Vite local estiver ausente (respeitando `package-lock.json`), inicia os servidores e verifica os endpoints.

O Supabase CLI é executado na versão `3.5.0` por `npm.cmd exec --yes --package=supabase@3.5.0 -- supabase`; não é necessária uma instalação global da CLI.

Para iniciar sem abrir páginas no navegador:

```cmd
scripts\Iniciar-VSM.cmd -NoBrowser
```

`-NoBrowser` é encaminhado ao helper PowerShell; todos os serviços continuam sendo verificados.

No Ulanzi Deck, configure uma tecla para executar `Iniciar-VSM.cmd`. O arquivo `.cmd` abre uma janela independente, portanto o Deck não fica bloqueado durante a inicialização. O caminho da pasta não está fixado no script; se a VSM for movida, basta selecionar novamente o `.cmd` no Deck.

## Endereços locais

- Frontend: <http://127.0.0.1:5173/>
- Backend e documentação OpenAPI: <http://127.0.0.1:8000/docs>
- Supabase Studio: <http://127.0.0.1:54323/>
- Mailpit: <http://127.0.0.1:54324/>

O iniciador também verifica PostgreSQL, Auth, API e Storage. Se uma porta do frontend ou backend estiver ocupada por outro produto, ele informa o conflito e não encerra esse processo. Processos já pertencentes à VSM são reutilizados para evitar duplicação.

## Encerrar

Duplo clique em `Encerrar-VSM.cmd` ou execute:

```cmd
scripts\Encerrar-VSM.cmd
```

O encerrador identifica os processos Vite e Uvicorn pelo caminho e comando do projeto antes de encerrá-los. Para o Supabase, executa `supabase stop --project-id vsm-local` (o identificador é lido de `supabase/config.toml`) apenas para este projeto. Não usa `--all`, não usa `--no-backup`, não apaga volumes e não encerra o Docker Desktop. Assim, os dados persistidos do banco são preservados.

O encerramento também pode ser associado a uma tecla do Ulanzi Deck. Repetir o comando é seguro: componentes já encerrados são reportados como tal.

## Diagnóstico e pendências

Logs dos processos VSM ficam em `.vsm-runtime/`, pasta ignorada pelo Git. Saídas da Supabase CLI são filtradas para não exibir chaves ou credenciais.

O container Vector continua com uma falha de conectividade do coletor de logs. Ela é reportada como pendência técnica de observabilidade; estes scripts não tentam reiniciar nem corrigir o Vector.
