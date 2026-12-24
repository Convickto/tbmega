# Prompt Reutilizável: Preparar Web App (Vite / React / TypeScript) para GitHub Pages

Copie e cole o texto abaixo em qualquer projeto futuro (no AI Studio ou em outro assistente de código) para adaptá-lo ao **GitHub Pages** sem erros de caminho, sem imagens quebradas e sem erro de permissão de workflow.

---

```markdown
Quero preparar este Web App para ser hospedado e executado perfeitamente no **GitHub Pages** a partir da branch `main`, usando a pasta **`/docs`** (sem depender de arquivos em `.github/workflows/`, para evitar erros de permissão do GitHub App).

Faça uma auditoria completa e aplique todas as correções necessárias:

### 1. Diagnóstico de compatibilidade estática
- Verifique se o app é 100% client-side (sem rotas de backend `/api/*`, sem `process.env`, sem chamadas que exijam chaves privadas como `GEMINI_API_KEY`).
- Se houver alguma dependência de servidor ou chave privada, me avise claramente o que não vai funcionar no GitHub Pages antes de prosseguir.
- Verifique se o app usa roteamento client-side (`react-router` / `BrowserRouter`). Se usar, ajuste para `HashRouter` (ou configure fallback compatível) para evitar erro 404 ao recarregar rotas internas.

### 2. Caminhos relativos para subpasta do GitHub Pages
- No `vite.config.ts` (ou configuração equivalente), defina `base: './'` para que os arquivos compilados funcionem em qualquer subpasta (ex.: `https://seu-usuario.github.io/nome-do-repositorio/`).
- Pesquise em `index.html` e em toda a pasta `src/` por qualquer caminho absoluto começando com `/` (como `"/src/assets/..."`, `"/assets/..."`, `src="/..."`, `href="/..."`).
- Substitua imagens e mídias em `src/assets/` por **ES imports estáticos** (ex.: `import banner from '../assets/imagem.jpg'`) para que o bundler inclua e resolva os caminhos automaticamente com `base: './'`.
- Para arquivos estáticos na pasta `public/`, garanta uso de caminhos relativos (ex.: `./arquivo.ext`).

### 3. Desativar Jekyll no GitHub Pages
- Crie o arquivo vazio `public/.nojekyll` para que o build copie `.nojekyll` para a saída e o GitHub Pages não ignore arquivos ou pastas iniciados por `_`.

### 4. Gerar a pasta pronta para publicação (`/docs`)
- Mantenha a configuração padrão de build gerando `dist/` (não quebre o `npm run build` local nem o ambiente de desenvolvimento).
- Não crie arquivos em `.github/workflows/` (evita o erro `"Insufficient permissions to push workflow files"` ao sincronizar pelo AI Studio GitHub App).
- Garanta que `docs/` **não** esteja no `.gitignore`.
- Execute o build (`npm run build`) e copie apenas os arquivos finais de produção para `docs/`:
  - `dist/index.html`
  - `dist/.nojekyll`
  - `dist/assets/` (e quaisquer outros arquivos públicos necessários)
  - Não copie a pasta `dist/src/` caso exista duplicação de assets não empacotados.
- Atualize o `README.md` em português com instruções curtas para publicar via **Settings → Pages → Deploy from a branch → `main` → `/docs`**, além de explicar como atualizar `docs/` quando o código mudar.

### 5. Verificação obrigatória antes de concluir
- Rode o build e a checagem de tipos (`npm run build` e `tsc --noEmit` / lint) e garanta zero erros.
- Inspecione `docs/index.html` e confirme que os scripts/CSS usam caminhos relativos (`./assets/...`).
- Confirme que não existe nenhuma pasta `.github/workflows/` residual.
- Sirva a pasta `docs/` localmente **dentro de uma subpasta simulada** (ex.: `http://localhost:4173/meu-app/`) e teste no navegador real confirmando:
  - Zero respostas HTTP 404 ou erros de rede.
  - Zero erros no console.
  - Todas as imagens renderizadas (`complete === true` e `naturalWidth > 0`).
  - Layout e principais interações funcionando normalmente.

### Regras importantes
- Não tente jogar arquivos `.tsx`, `.ts` ou CSS fonte em uma pasta só sem build — o navegador não executa isso diretamente no GitHub Pages.
- Não inclua segredos ou arquivos `.env` reais no repositório.
- Ao finalizar, me entregue apenas um resumo direto e o passo a passo para ativar no GitHub Pages.
```

---

## Como usar depois (opcional: GitHub Actions)

Se no futuro você quiser publicação automática via **GitHub Actions** (sem precisar commitar `docs/`), primeiro autorize a permissão de **workflows** no GitHub App (ou faça push via terminal/GitHub Desktop) e substitua a etapa 4 por: *"Crie `.github/workflows/deploy.yml` fazendo `npm install` (ou `npm ci` se existir `package-lock.json`), `npm run build` e publicando `dist/` com `actions/upload-pages-artifact` e `actions/deploy-pages`"*.
