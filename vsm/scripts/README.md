# Ferramentas auxiliares de desenvolvimento VSM

Estes scripts iniciam e encerram o ambiente local da VSM. São ferramentas de desenvolvimento e não alteram o escopo funcional do incremento.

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
