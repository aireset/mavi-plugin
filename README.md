# Mavi para lojistas

Monte uma vitrine estática ou animada, concilie seu catálogo e vincule fotos e vídeos aos produtos certos. O plugin combina uma habilidade para o assistente, um tema em Liquid e ferramentas de terminal para Codex e Claude Code.

**[Abrir o prompt completo para criar uma loja animada](plugins/mavi/skills/mavi/references/loja-animada.md)** · [Como funciona a primeira conversa](plugins/mavi/skills/mavi/references/abertura.md) · [Roteiro de vídeo e movimento](plugins/mavi/skills/mavi/references/movimento.md)

## Tradicional ou cinematográfica?

Na primeira conversa de criação, a Mavi pergunta qual experiência você prefere. Se ainda estiver em dúvida, peça uma recomendação com base no seu negócio, no público e nos materiais disponíveis.

- **Tradicional** com fotos em destaque, catálogo leve e compra direta.
- **Cinematográfica** com profundidade na capa e montagem que avança e volta com a rolagem. A foto final aparece quando as partes se encaixam.
- **Híbrida** com uma experiência especial para destaques e páginas simples para os outros produtos.

[Escolher um estilo e testar o exemplo do caderno](plugins/mavi/skills/mavi/references/estilos.md) · [Copiar o prompt cinematográfico](plugins/mavi/skills/mavi/references/cinema.md)

## Primeira conversa

> Quero criar uma loja na Mavi. Confira a conexão, conheça minha marca e me ajude a escolher o visual.

Sempre que você chamar a habilidade em uma nova conversa, ela deve conferir qual loja está conectada e perguntar pelo objetivo. Para uma implantação, ela também pede o logo, o Instagram oficial, a base de informações, o catálogo, fotos, vídeos e uma referência de movimento. Você pode enviar o que já tem e indicar o restante depois. Com tudo preenchido, basta confirmar o destino e o piloto.

O plugin funciona quando você o chama. A instalação não monitora conversas nem abre contas. Em outro assistente, copie o [prompt completo](plugins/mavi/skills/mavi/references/loja-animada.md) ou carregue a habilidade se houver suporte. A [ficha em branco](plugins/mavi/skills/mavi/assets/exemplo/ficha.json) é opcional e fica no seu ambiente. Para organizar fotos, capas e vídeos por produto, use o [controle de mídias](plugins/mavi/skills/mavi/assets/exemplo/midias.csv).

## Instalação

Use um dos blocos abaixo em um terminal com Git e seu assistente instalado. Feche e abra uma nova conversa após a instalação.

### Codex

```sh
codex plugin marketplace add aireset/mavi-plugin
codex plugin add mavi@mavi-lojas
```

Na nova conversa, use `$mavi` ou peça ajuda para montar uma loja Mavi.

### Claude Code

```sh
claude plugin marketplace add aireset/mavi-plugin
claude plugin install mavi@mavi-lojas
```

Na nova conversa, use `/mavi:mavi`. Em outro ambiente compatível com Agent Skills, a pasta independente é [skills/mavi](plugins/mavi/skills/mavi). O ambiente precisa permitir a execução de arquivos locais para usar os comandos. A instalação via GitHub não instala um aplicativo no ChatGPT ou no Claude pela web.

## Experimente sem conectar sua loja

> Use os dados de exemplo da Mavi. Mostre quais produtos seriam novos, quais já existem e o que falta conferir. Não envie nada.

> Prepare uma vitrine para minha marca. Antes de escrever o tema, confira as cores, as páginas, as fotos que posso usar e o que já existe na loja. Mantenha o carrinho e o checkout da Mavi.

> Confira o que falta para publicar. Separe cadastro, visual, pagamento, frete, domínio e a autorização para abrir vendas.

Se quiser executar o exemplo manualmente, use Node.js 22.18 ou posterior. Não há dependências para instalar. Comece na raiz de uma cópia do repositório.

```sh
cd plugins/mavi/skills/mavi
node scripts/mavi.mjs comecar --local
node scripts/mavi.mjs prompt
node scripts/mavi.mjs simular assets/exemplo/itens.json assets/exemplo/destino.json
node scripts/mavi.mjs iniciar ../../../../../minha-loja-v01
node scripts/mavi.mjs tema-local ../../../../../minha-loja-v01/tema
node scripts/mavi.mjs iniciar-animado ../../../../../minha-loja-animada-v01
node scripts/mavi.mjs prompt-cinema
node scripts/mavi.mjs iniciar-animado ../../../../../meu-caderno-v01 assets/exemplo/cinema.json
```

A simulação preserva o preço cadastrado do caderno, aponta o bloco como candidato a cadastro inativo e sinaliza as medidas ausentes do envelope. Cada modelo cria uma pasta nova ao lado do repositório. A verificação local não envia o tema. A versão animada acrescenta movimento em CSS com suporte à preferência de movimento reduzido. Vídeos específicos exigem a mídia cadastrada na Mavi e o [mapa de cenas](plugins/mavi/skills/mavi/assets/exemplo/cenas.json) da sua loja.

## Veja o tema Origem

Compare a mesma página inicial no [celular](exemplos/origem-celular.png) e no [computador](exemplos/origem-computador.png). As capturas usam uma papelaria fictícia, com produtos ilustrativos e controles de compra simulados. Na sua loja, a Mavi fornece os preços, o cabeçalho, o carrinho e o checkout.

## Use com uma loja

1. Acesse o [painel da Mavi](https://mavi.grupomali.com.br/manager/entrar) e confira a empresa e o domínio. Para usar a API, siga o [guia de conexão](plugins/mavi/skills/mavi/references/conexao.md). Sem conexão, você pode preparar arquivos e revisar os itens no painel.
2. Compare [produtos, variações e imagens](plugins/mavi/skills/mavi/references/catalogo.md). Faça primeiro um piloto. Uma proposta pode ser aplicada imediatamente, conforme a configuração da chave.
3. Siga o [guia de tema](plugins/mavi/skills/mavi/references/tema.md). Em uma loja existente, baixe a versão antes de editar. Use o tema inicial apenas em um projeto novo. Faça a validação remota, abra o rascunho e confira no celular e no computador.
4. Revise o [roteiro de abertura](plugins/mavi/skills/mavi/references/implantacao.md). Salvar, publicar o visual e permitir compras são decisões independentes. Uma prévia pode aceitar pedidos reais.

## Dados e permissões

O plugin não instala um processo em segundo plano. A simulação e a criação local do tema funcionam sem rede. Os comandos remotos usam a API e o MCP da Mavi em `https://mavi.grupomali.com.br`. A versão atual utiliza uma chave de loja, sem login OAuth integrado. Não envie a chave na conversa. A [orientação de segurança](SECURITY.md) explica as permissões, os dados enviados e os cuidados ao compartilhar arquivos.

## Verificação

Execute `npm test` na raiz do repositório. Os testes usam dados fictícios e simulam as respostas do serviço. Não exigem credenciais nem criam produtos reais. O uso do código e do tema está descrito na [permissão de uso](LICENSE).
