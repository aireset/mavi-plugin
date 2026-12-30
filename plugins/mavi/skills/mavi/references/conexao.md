# Conexão e comandos

Em toda conversa iniciada pelo plugin, consulte a [abertura guiada](abertura.md). Uma verificação de identidade não libera alterações no catálogo. Se a pessoa pedir trabalho local, use `comecar --local`. Se a conexão configurada for ambígua, pergunte qual deseja usar antes de acessá-la.

## Conta existente

O responsável entra no [painel da Mavi](https://mavi.grupomali.com.br/manager/entrar), seleciona a empresa e confere seu acesso. Se faltar um recurso, indique a operação bloqueada e a permissão a verificar. Continue as etapas locais. Não tente configurar a cobrança da plataforma.

Se o ambiente já tiver uma conexão autorizada à Mavi, consulte as ferramentas disponíveis e use somente as operações da loja confirmada. Sem confirmação da identidade, prepare alterações localmente. Em um chat sem execução de arquivos locais nem conexão autenticada, entregue a ficha e as instruções de painel. Não alegue execução.

Se o assistente oferecer `identificar_loja`, comece por essa ferramenta. Confira a empresa, o identificador e o domínio no painel. Uma autorização de consulta e proposta permite preparar mudanças para revisão. Ela não dá permissão para substituir arquivos ou publicar um tema. Para desconectar uma autorização pelo navegador, use **Integrações → MCP**. Se ainda não houver essa opção, verifique o tipo de conexão com o responsável.

## Terminal do responsável

Em Codex ou Claude Code, localize esta pasta pelo caminho do SKILL.md instalado. Use o executável Node.js 22.18 ou superior e o caminho absoluto de `scripts/mavi.mjs`. Os exemplos partem dessa pasta e usam dados fictícios. A CLI não procura credenciais em arquivos do usuário.

Para usar os recursos remotos, o responsável cria uma chave dedicada da loja em **Integrações → API pública**, sem restringi-la ao catálogo WooCommerce. O painel pode exigir habilitação da API pública, MCP ou tema por código. Mantenha **Aplicar na hora** desligado por padrão. Uma chave comum pode ter mais permissões que o plugin. Use um terminal de confiança exclusivo da tarefa e revogue a chave ao terminar. Evite conceder o segredo a um ambiente compartilhado com outras extensões.

A própria pessoa pode fornecer a chave por meio do gerenciador de segredos do ambiente, usando a variável `MAVI_CHAVE`. Para rodar manualmente, no PowerShell 7, use no terminal privado

```powershell
$env:MAVI_CHAVE = Read-Host -MaskInput 'Chave desta loja'
node ./scripts/mavi.mjs identidade
# Após a última operação
Remove-Item Env:MAVI_CHAVE
```

No Bash, o equivalente é

```bash
read -rs -p 'Chave desta loja ' MAVI_CHAVE
export MAVI_CHAVE
node ./scripts/mavi.mjs identidade
# Após a última operação
unset MAVI_CHAVE
```

A variável existe só nesse terminal e nos processos filhos. Não imprima o ambiente. O agente não deve digitar a chave nem copiá-la para um arquivo. Nunca passe o valor em argumento, URL, prompt ou repositório.

## Escopo e falhas

A CLI acessa somente a origem HTTPS fixa da Mavi. A chave determina o estabelecimento. O número em cada comando remoto é uma segunda conferência e não troca a loja. Com o ID correto no lugar de 42, use

```bash
node ./scripts/mavi.mjs ferramentas 42
node ./scripts/mavi.mjs ler 42 listar_categorias
node ./scripts/mavi.mjs ler 42 ver_produto ./sku.json
node ./scripts/mavi.mjs versoes 42
```

O arquivo `sku.json` contém, por exemplo, `{"sku":"EX-01"}`. Confira o esquema retornado por `ferramentas` antes de preencher parâmetros. A CLI usa a API de identidade e o servidor MCP de catálogo da loja. Respeita as ferramentas que a plataforma liberou e restringe o conjunto à implantação. Não há operação genérica de rede, de infraestrutura ou de cobrança.

- 401 pode indicar chave inválida ou restrita. 403 pode indicar função desabilitada ou permissão ausente. Confira no painel.
- 409 exige nova leitura e comparação. 413 ou 422 exigem corrigir o material. Em 429, respeite o limite.
- Após timeout, verifique o SKU, a ficha ou o histórico de versões. Não trate a ausência de resposta como ausência de gravação. Não compartilhe dados de diagnóstico sem remover dados da empresa e segredos.
