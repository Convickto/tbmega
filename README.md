# Bolão Mega da Virada

Checklist em **tempo real** hospedado no GitHub Pages com **Firebase (Firestore + Autenticação)**.

- **Visitantes:** veem a lista sempre atualizada em tempo real, pesquisam nomes, filtram por pagos/pendentes e podem baixar/compartilhar o PDF ou CSV — sem botões de edição.
- **Administrador:** entra pela **Área do Admin** (login seguro com Google, sem senha exposta no código público) para editar título, valor da cota, adicionar/remover participantes, alterar cotas, marcar **Pago/Pendente** e importar a lista inicial.

## Como publicar no GitHub Pages (sem GitHub Actions)

A versão pronta para publicação já está na pasta **`docs/`** na branch `main`:

1. Envie este projeto para o seu repositório no GitHub (branch `main`).
2. No repositório, abra **Settings** → **Pages**.
3. Em **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` e pasta **`/docs`**
4. Clique em **Save**.

### Liberar login de administrador no GitHub Pages
Para o botão **Entrar com Google (Admin)** funcionar no endereço do GitHub Pages:

1. Abra o [Firebase Console](https://console.firebase.google.com/) no projeto configurado.
2. Vá em **Authentication** → **Settings** → **Authorized domains**.
3. Adicione o seu domínio do GitHub Pages (ex.: `seu-usuario.github.io`).

> **Se editar o código depois:** rode `npm run build` e copie `dist/index.html`, `dist/.nojekyll` e `dist/assets/` para a pasta `docs/` antes de enviar ao GitHub.

## Rodar localmente

```bash
npm install
npm run dev
```
