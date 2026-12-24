# Security Specification — Bolão Mega da Virada

## 1. Data Invariants
1. **Default Deny:** Qualquer caminho não listado explicitamente em `firestore.rules` é bloqueado para leitura e escrita.
2. **Escopo Público Seguro (Sem PII):** Apenas `/pools/main` e `/pools/main/participants/*` permitem leitura pública (`get` e `list`), contendo apenas `title`, `drawYear`, `quotaValue`, `name`, `shares`, `status`, `sortOrder`, `createdAt`, `updatedAt` e `updatedBy`. Nenhum e-mail, telefone ou endereço é salvo nessas coleções.
3. **Escrita Exclusiva do Admin:** Todas as operações de escrita (`create`, `update`, `delete`) em `/pools/main` e `/pools/main/participants/{participantId}` exigem `isAdmin()` (usuário autenticado com `email == 'daniel.cj.melo@gmail.com'` e `email_verified == true`, ou UID presente em `/admins/{uid}`).
4. **Integridade de ID e Chaves:** IDs de documentos respeitam `^[a-zA-Z0-9_\-]+$` com tamanho máximo 128. Documentos rejeitam qualquer campo extra ("shadow field") usando `hasAll` + `hasOnly` em `create` e `affectedKeys().hasOnly(...)` em `update`.
5. **Integridade Temporal e Imutabilidade:** `createdAt` e `updatedAt` devem ser iguais a `request.time`; `createdAt` é imutável após criação. `updatedBy` deve sempre ser igual a `request.auth.uid`.
6. **Prevenção de Escalação de Privilégio:** `/admins/{adminId}` proíbe qualquer escrita pelo cliente (`create`, `update`, `delete: false`) e restringe `get` ao próprio dono ou admin.

## 2. "Dirty Dozen" Payloads (Todos devem retornar `PERMISSION_DENIED`)
1. Visitante anônimo tenta `create` em `/pools/main/participants/p1` → negado por `!isAdmin()`.
2. Usuário logado com conta comum (`outro@gmail.com`, `email_verified: true`) tenta `update` em `/pools/main/participants/p1` → negado por `!isAdmin()`.
3. Ataque de email spoof (`email: 'daniel.cj.melo@gmail.com'`, `email_verified: false`) tenta `write` → negado por exigir `email_verified == true`.
4. Admin tenta `create` em `/pools/main/participants/p1` com campo fantasma `isVerified: true` → negado por `keys().hasOnly(...)`.
5. Admin tenta `update` alterando `createdAt` → negado por imutabilidade (`incoming().createdAt == existing().createdAt`) e `affectedKeys().hasOnly(...)`.
6. Admin tenta `create` com `updatedBy` falsificado (diferente de `request.auth.uid`) → negado por `updatedBy == request.auth.uid`.
7. Admin tenta `create` com `updatedAt` forjado no passado em vez de `request.time` → negado por `updatedAt == request.time`.
8. Admin tenta `create` com `name` de 10.000 caracteres → negado por `name.size() <= 60`.
9. Admin tenta `create` com `shares: 0`, `shares: 100` ou `shares: "1"` → negado por `shares is int && shares >= 1 && shares <= 99`.
10. Admin tenta `create` com `status: 'free'` → negado por `status in ['paid', 'pending']`.
11. Admin tenta `update` em `/pools/main` com `quotaValue: -10` ou `drawYear: '26'` → negado por `isValidPool(incoming())`.
12. Qualquer usuário (mesmo admin) tenta `create` em `/admins/evil-uid` ou ler `/admins` por `list` → negado por `allow write: if false; allow list: if false;`.
