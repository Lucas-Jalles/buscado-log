# Extensão de Busca de Logs - Zoho CRM v5.0

Esta é uma versão **aprimorada** da extensão de busca de logs do Zoho CRM, com diversas funcionalidades novas para aumentar a produtividade.

## 🆕 Novidades da Versão 5.0

### ✅ Funcionalidades Implementadas

1. **📁 Importar IDs de arquivo CSV/TXT**
   - Importe listas de IDs diretamente de arquivos
   - Suporta arquivos .txt e .csv
   - Detecta automaticamente o formato e extrai os IDs

2. **💾 Templates de busca salvos**
   - Salve combinações de função + IDs + período
   - Carregue templates com um clique
   - Gerencie e exclua templates salvos
   - Ideal para buscas recorrentes

3. **🔍 Busca por palavras-chave no conteúdo**
   - Filtre logs encontrados por palavras-chave
   - Busca em tempo real no conteúdo JSON
   - Atalho: Ctrl+F

4. **🌳 Visualização em árvore do JSON**
   - Alterne entre visualização JSON e árvore
   - Expanda/recolha nós da árvore
   - Navegação mais intuitiva em JSONs complexos
   - Syntax highlighting colorido

5. **⏯️ Busca incremental (continuar de onde parou)**
   - Pause e retome buscas longas
   - Mantém o progresso da busca
   - Economiza tempo em buscas extensas

6. **📜 Histórico de buscas**
   - Registra automaticamente todas as buscas realizadas
   - Reexecute buscas anteriores com um clique
   - Visualize data, hora e resultados de cada busca
   - Mantém as últimas 100 buscas

7. **📊 Exportar para CSV/Excel**
   - Exporte resultados para CSV ou Excel
   - Inclui ID, timestamp, status e JSON completo
   - Formato compatível com análise de dados

8. **🎨 Syntax highlighting melhorado para JSON**
   - Cores distintas para chaves, valores, tipos
   - Melhor legibilidade do código
   - Visualização profissional

9. **⌨️ Atalhos de teclado**
   - Ctrl+Enter: Realizar busca
   - Esc: Parar busca
   - Ctrl+L: Limpar resultados
   - Ctrl+F: Focar na busca de conteúdo
   - Ctrl+Shift+R: Resetar extensão
   - Ctrl+S: Salvar configurações (quando nas configurações)

## 📋 Funcionalidades Mantidas da Versão Anterior

✅ **Busca de Logs**
- Busca logs de funções do Zoho CRM por ID ou valores específicos
- Suporte a múltiplos IDs separados por vírgula ou linha
- Seleção de período (últimas 24h, hoje, ontem, última semana, último mês, personalizado)
- Notificações quando logs são encontrados
- Exibição de resultados com JSON formatado
- Botão para copiar JSON dos logs

✅ **Configurações**
- Configuração de campos de busca (chaves JSON diretas e aninhadas)
- Gerenciamento de funções do Zoho (adicionar, remover, importar)
- Importação automática de funções do Zoho CRM
- Exportar/importar configurações (backup)
- Persistência de últimas buscas realizadas

## 🚀 Como instalar

1. Descompacte o arquivo da extensão
2. Abra o Chrome e acesse `chrome://extensions/`
3. Ative o "Modo do desenvolvedor" no canto superior direito
4. Clique em "Carregar sem compactação"
5. Selecione a pasta `extensao-logs-melhorada`
6. A extensão estará pronta para uso

## 📖 Como usar

### Busca Básica

1. **Faça login no Zoho CRM** antes de usar a extensão
2. Clique no ícone da extensão na barra de ferramentas
3. Selecione uma função do Zoho (ou importe as funções primeiro)
4. Digite os IDs que deseja buscar (separados por vírgula ou linha)
5. Escolha o período de busca
6. Clique em "Realizar Busca de Logs" ou pressione Ctrl+Enter
7. Os resultados aparecerão abaixo com opção de copiar o JSON

### Importar IDs de Arquivo

1. Clique no botão "📁 Importar IDs"
2. Selecione um arquivo .txt ou .csv com os IDs
3. Os IDs serão automaticamente adicionados ao campo de busca
4. Para arquivos CSV, a primeira coluna será utilizada

### Salvar Template de Busca

1. Configure a função, IDs e período desejados
2. Clique em "💾 Salvar Template"
3. Digite um nome para o template
4. O template ficará disponível em "Configurações > Templates de Busca Salvos"

### Buscar no Conteúdo dos Logs

1. Após realizar uma busca e obter resultados
2. Digite uma palavra-chave no campo "🔍 Buscar no Conteúdo dos Logs"
3. Os resultados serão filtrados em tempo real
4. Limpe o campo para ver todos os resultados novamente

### Visualização em Árvore

1. Nos resultados, clique no ícone de grade ao lado do botão de copiar
2. O JSON será exibido em formato de árvore
3. Clique nos ícones ▶ para expandir/recolher nós
4. Clique novamente no ícone para voltar à visualização JSON

### Busca Incremental

1. Inicie uma busca normalmente
2. Se quiser pausar, clique em "Parar Busca" ou pressione Esc
3. Se houver mais páginas para buscar, aparecerá a opção de continuar
4. A busca continuará de onde parou, mantendo os resultados anteriores

### Histórico de Buscas

1. Acesse "Configurações > Histórico de Buscas"
2. Veja a lista das últimas buscas realizadas
3. Clique em uma busca para carregar os parâmetros
4. Clique em "Reexecutar" para executar a busca novamente
5. Use "🗑️ Limpar Histórico" para apagar o histórico

### Exportar Resultados

1. Após obter resultados de uma busca
2. Clique em "📊 Exportar CSV" ou "📈 Exportar Excel"
3. O arquivo será baixado automaticamente
4. Abra no Excel, Google Sheets ou outro software de planilhas

## ⚙️ Configurações Importantes

### Chaves de valores (nível principal)
Defina os nomes dos campos JSON onde a busca irá procurar os valores. Por exemplo:
- `IdentificadorPedido`
- `CrmId`
- `IdExterno`

### Chaves de objetos
Defina os nomes dos campos JSON que contêm objetos aninhados. Por exemplo:
- `Data`
- `DetalhesDoPedido`

### Backup e Restauração
- **Exportar**: Salva todas as configurações, templates e histórico em um arquivo JSON
- **Importar**: Restaura configurações de um arquivo JSON exportado anteriormente

## 💡 Dicas e Boas Práticas

- Use templates para buscas recorrentes e economize tempo
- Importe IDs de arquivos quando precisar buscar muitos logs de uma vez
- Use a busca de conteúdo para encontrar logs específicos em grandes resultados
- Aproveite os atalhos de teclado para trabalhar mais rápido
- Exporte regularmente suas configurações para fazer backup
- Use a visualização em árvore para navegar em JSONs complexos
- Pause buscas longas e continue depois se necessário
- Consulte o histórico para revisar buscas anteriores

## 🔧 Solução de Problemas

**Erro de token CSRF:**
- Certifique-se de estar logado no Zoho CRM
- Atualize a página do Zoho CRM
- Tente novamente

**Nenhum resultado encontrado:**
- Verifique se os IDs estão corretos
- Confirme se a função selecionada está correta
- Ajuste o período de busca (pode ser necessário um período maior)
- Verifique as chaves de busca configuradas

**Importação de IDs não funciona:**
- Verifique se o arquivo está no formato .txt ou .csv
- Certifique-se de que os IDs estão separados por vírgula, linha ou espaço
- Para CSV, os IDs devem estar na primeira coluna

**Busca incremental não aparece:**
- A busca incremental só está disponível se a busca foi interrompida
- E se ainda houver mais páginas para buscar
- E se nem todos os IDs foram encontrados

## 📝 Notas de Versão

### v5.0.0 (Atual)
- ✅ Importação de IDs de arquivo CSV/TXT
- ✅ Templates de busca salvos
- ✅ Busca por palavras-chave no conteúdo
- ✅ Visualização em árvore do JSON
- ✅ Busca incremental (continuar de onde parou)
- ✅ Histórico de buscas completo
- ✅ Exportação para CSV/Excel
- ✅ Syntax highlighting melhorado
- ✅ Atalhos de teclado
- 🎨 Interface aprimorada
- ⚡ Melhorias de performance

### v4.0.0
- Versão simplificada focada em busca de logs
- Remoção de funcionalidades de módulos e workflows

## 🆘 Suporte

Esta é uma extensão de uso interno. Para dúvidas ou problemas:
1. Verifique a seção de Solução de Problemas acima
2. Consulte o histórico de buscas para entender padrões
3. Exporte suas configurações antes de fazer alterações importantes
4. Use a função de reset (Ctrl+Shift+R) apenas em último caso

## 📄 Licença

Uso interno - Todos os direitos reservados.
