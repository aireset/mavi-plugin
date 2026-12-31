# Abertura guiada da loja

Comece por aqui em cada nova conversa em que a pessoa invocar a habilidade, inclusive pela tela inicial do plugin. Não instale um processo que monitora outras conversas. A identidade do operador, o destino e as autorizações não passam de uma conversa para outra.

## Escolha do visual na implantação

“Você prefere uma loja tradicional, com visual clean e foco no catálogo, ou cinematográfica, com animação ao rolar a página? Se quiser, posso recomendar uma opção.”

Consulte o [guia de estilos](estilos.md). Registre a escolha em `movimento`. Se já houver uma escolha, confirme-a ao retomar.

## Escolha um único modo

| Situação | O que conferir primeiro |
|---|---|
| Foi pedido trabalho local, somente o prompt ou só uma explicação | Não acesse a conta. Responda ao pedido. Pergunte qual marca ou produto usar em uma eventual adaptação |
| Há mais de uma conexão possível | Pergunte qual loja e conexão a pessoa quer usar. Aguarde a escolha antes da leitura |
| O assistente oferece a ferramenta Mavi `identificar_loja` | Consulte somente essa ferramenta. Compare a empresa e a origem com o pedido. Uma autorização de consulta não serve para gravar |
| A pessoa indicou uma sessão autorizada do painel | Veja somente a identificação da empresa ativa, sem trocar a conta. Não leia cookies ou senhas. Se a tela estiver ocupada ou a identidade for ambígua, pare |
| Terminal autorizado com a habilidade instalada | Rode `node scripts/mavi.mjs comecar` a partir da pasta da habilidade. Com chave, faz uma consulta de identidade. Sem chave, funciona localmente. Não imprime o ambiente |
| Ambiente sem ferramentas | Diga que a conexão ainda não foi verificada. Peça somente a referência da loja e os materiais necessários para trabalhar localmente |

## Exemplos de primeira mensagem

Com conexão já identificada, substitua os exemplos por informação verificada e apresente somente o necessário para a pessoa confirmar.

> Encontrei a loja 42 no endereço papelaria.example. É essa a loja que vamos trabalhar? Você quer começar uma vitrine nova ou aproveitar o site atual?
>
> - Pode enviar o logo, o Instagram oficial e um site ou referência visual da marca?
> - Onde estão as informações da loja e dos produtos? Aceito catálogo, planilha, site ou uma pasta autorizada com fotos, banners e vídeos.
> - Qual produto devemos usar como piloto? Quer mostrar o uso, a montagem, uma campanha ou manter o visual estático?
>
> Pode responder com o que tiver. Vou separar o que faltar.

Sem conexão verificada

> Ainda não consegui confirmar o acesso à Mavi. A loja já existe? Se sim, qual é o nome e o endereço que você vê no painel? Se preferir, começamos pelos materiais locais.

Na mesma mensagem, junte as perguntas de identidade visual, base e movimento que faltam. Se precisar de acesso, indique o [painel oficial](https://mavi.grupomali.com.br/manager/entrar) e o [guia de conexão](conexao.md). A pessoa faz o login no ambiente dela. Não peça credenciais na conversa. Não presuma que a ausência de chave significa que a empresa não tem conta.

Ao retomar com briefing completo

> Já tenho a identidade visual, o catálogo e os vídeos que você anexou. Confirma que vamos continuar na loja indicada e validar primeiro o produto piloto?

Se o ID divergir da ficha, não mostre nome, domínio ou dados da outra empresa. Diga que o destino diverge e pergunte se a pessoa pode conferir a conexão. Não busque produtos nem tente outra conta. Se o ID coincidir e o domínio diferir, confirme se o endereço é o canônico da empresa, uma prévia ou uma troca em andamento.

## Ficha opcional, sem memória escondida

O [modelo local](../assets/exemplo/ficha.json) é uma ajuda para não repetir pedidos. Use uma cópia privada quando a pessoa quiser manter um registro. Cada resposta é um resumo curto, sem dados de acesso, valores confidenciais ou links temporários. Preencha `tenantId` e `origem` somente com o número da loja e a origem HTTPS verificados pela identificação da Mavi. Deixe-os nulos se desconhecidos. Use `dominio` para o endereço atual ou desejado. Aceite “não tenho” nos campos de material. Em nova conversa, use apenas uma ficha que a pessoa forneceu ou indicou explicitamente.

```sh
node scripts/mavi.mjs comecar /pasta-privada/ficha.json
node scripts/mavi.mjs comecar /pasta-privada/ficha.json --local
```

O comando mostra as perguntas correspondentes a campos vazios e sempre pede confirmação inicial. Não salva a ficha, não abre URLs e não lê o catálogo. A autorização para gravar ou gastar precisa vir da pessoa. Se ela tiver pressa, confirme o essencial para um piloto e colete os detalhes de domínio, entrega, pagamento, políticas e publicação quando chegar a essas etapas.

Depois da confirmação, execute o [roteiro](implantacao.md) ou o [prompt para a loja animada](loja-animada.md).
