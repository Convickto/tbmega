# Bolão Mega da Virada

Aplicação estática (funciona totalmente no navegador, salvando os dados em `localStorage`) para controlar participantes, cotas e pagamentos do bolão da empresa.

## Como publicar no GitHub Pages (sem GitHub Actions)

A versão pronta para publicação já está na pasta **`docs/`** na branch `main`:

1. Envie este projeto para o seu repositório no GitHub (branch `main`).
2. No repositório, abra **Settings** → **Pages**.
3. Em **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` e pasta **`/docs`**
4. Clique em **Save**. Em cerca de 1 minuto o site estará no ar!

> **Se editar o código depois:** rode `npm run build` e copie `dist/index.html`, `dist/.nojekyll` e `dist/assets/` para a pasta `docs/` antes de enviar ao GitHub.

## Rodar localmente

```bash
npm install
npm run dev
```
