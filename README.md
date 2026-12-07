# Bizzu Admin

Painel administrativo em React e Vite, organizado em camadas inspiradas em MVC:

- `src/models`: formato e transformação dos dados.
- `src/services`: integração com a API de concursos e Firebase.
- `src/controllers`: estado e lógica das telas, expostos por hooks.
- `src/views`: telas e módulos exibidos pelo `App.jsx`.
- `src/components`: componentes compartilhados.

## Desenvolvimento

1. Execute `npm install`.
2. Execute `npm run dev`.

O painel usa `VITE_API_URL` para buscar editais e matérias. Para configurar outro ambiente, use `.env.example` como referência e preencha as variáveis `VITE_FIREBASE_*`.

## Acesso administrativo

1. Substitua o e-mail de exemplo em `.env` pelo e-mail do administrador. Separe os endereços por vírgula se houver mais de um. Reinicie o Vite após alterar o arquivo.
2. No Firebase Authentication, habilite E-mail/senha e Google. Use uma conta existente para entrar por senha. Para entrar com Google, adicione o domínio do painel aos domínios autorizados do Firebase.
3. Nas regras do Firestore, restrinja as listagens administrativas a contas com a custom claim `admin: true`, atribuída em ambiente confiável com o Firebase Admin SDK. `VITE_ADMIN_EMAILS` controla a entrada no painel e é visível no JavaScript compilado.

Dentro de `match /databases/{database}/documents`, acrescente as permissões de listagem abaixo às regras existentes. Revise regras sobrepostas que já concedam leitura geral. Mantenha as permissões de acesso do app para cada usuário consultar os seus próprios dados.

```text
function ehAdmin() {
  return request.auth != null && request.auth.token.admin == true;
}

match /usuarios/{uid} {
  allow list: if ehAdmin();

  match /concursos/{registroId} {
    allow list: if ehAdmin();
  }
  match /historico_estudos/{registroId} {
    allow list: if ehAdmin();
  }
}
```
