# acervo.

Um arquivo visual pessoal para guardar imagens, ideias e referências.

## Tecnologias

- HTML, CSS e JavaScript sem framework.
- `localStorage` para manter os dados no navegador.
- Imagens locais comprimidas no próprio navegador antes de serem salvas.

## Executar localmente

Como o projeto usa módulos JavaScript, execute-o por um servidor local. No VS Code, abra a pasta e inicie **Live Server**; ou publique pelo GitHub Pages. Abrir `index.html` diretamente como arquivo pode bloquear os módulos no navegador.

## Publicar no GitHub Pages

1. Abra **Settings → Pages** neste repositório.
2. Em **Build and deployment**, selecione **Deploy from a branch**.
3. Escolha a branch `main` e a pasta `/ (root)).
4. Salve. O GitHub disponibilizará o endereço do site nas configurações de Pages.

## Armazenamento e privacidade

O ACERVO não possui servidor, banco de dados, cadastro ou login. As referências são guardadas no `localStorage` do navegador e ficam disponíveis apenas naquele navegador e dispositivo.

- Limpar os dados do navegador pode apagar o acervo.
- O modo anônimo não é adequado para guardar referências permanentemente.
- Faça backups JSON regularmente pelo menu lateral.
- Para levar o acervo a outro dispositivo, exporte o backup e restaure-o no outro navegador.
- Imagens adicionadas por upload são otimizadas no navegador, mas continuam ocupando o espaço local disponível.

## Compartilhar coleções

Uma coleção pode ser exportada como um arquivo HTML independente. Esse arquivo pode ser enviado a outra pessoa ou hospedado separadamente. Como não existe servidor, o ACERVO não cria links públicos dinâmicos nem sincroniza alterações entre pessoas.

## Observação sobre imagens de exemplo

A primeira abertura inclui referências demonstrativas carregadas do Unsplash. Você pode removê-las e adicionar suas próprias imagens.
