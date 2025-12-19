# Manual: Ocultando Diretórios no VS Code com `files.exclude`

## Visão Geral

O VS Code permite ocultar diretórios e arquivos da visualização do explorador de arquivos sem excluí-los fisicamente do projeto. Isso é extremamente útil para manter o workspace limpo e organizado, especialmente em projetos com muitos diretórios de compilação, dependências e arquivos gerados.

## Configuração Principal

### Arquivo de Configuração

A configuração é feita através do arquivo `.vscode/settings.json` no raiz do projeto:

```json
{
    "files.exclude": {
        "padrão1": booleano,
        "padrão2": booleano
    }
}
```

### Como Funciona

- **`true`**: Oculta os arquivos/diretórios que correspondem ao padrão
- **`false`**: Força a exibição (útil para sobrescrever configurações globais)
- **Padrões glob**: Usa padrões de arquivo do tipo glob (similar ao .gitignore)

## Padrões Comuns e Úteis

### Diretórios de Compilação e Build

```json
{
    "files.exclude": {
        "**/dist": true,           // Diretórios de distribuição
        "**/build": true,          // Diretórios de build
        "**/out": true,            // Saída do TypeScript
        "**/target": true,         // Build do Rust/Cargo
        "**/bin": true,            // Binários compilados
        "**/obj": true             // Objetos compilados
    }
}
```

### Dependências e Pacotes

```json
{
    "files.exclude": {
        "**/node_modules": true,   // Dependências Node.js
        "**/vendor": true,         // Dependências PHP/Composer
        "**/venv": true,          // Virtual environments Python
        "**/env": true,           // Ambientes virtuais Python
        "**/.bundle": true,        // Bundles Ruby
        "**/packages": true        // Monorepo packages
    }
}
```

### Arquivos de Configuração e Cache

```json
{
    "files.exclude": {
        "**/.git": true,           // Repositório Git
        "**/.svn": true,           // Repositório SVN
        "**/.hg": true,            // Repositório Mercurial
        "**/.cache": true,         // Cache geral
        "**/.tmp": true,           // Arquivos temporários
        "**/.log": true,           // Arquivos de log
        "**/.DS_Store": true,      // Arquivos macOS
        "**/Thumbs.db": true       // Arquivos Windows
    }
}
```

### IDE e Editor Files

```json
{
    "files.exclude": {
        "**/.vscode": true,        // Configurações VS Code (exceto settings.json)
        "**/.idea": true,          // IntelliJ/PyCharm
        "**/*.swp": true,          // Vim swap files
        "**/*.swo": true,          // Vim swap files
        "**/.vs": true,            // Visual Studio
        "**/.vscode/settings.json": false  // Forçar exibição do settings.json
    }
}
```

## Exemplo Completo para Projeto TypeScript/Node.js

```json
{
    "files.exclude": {
        "**/node_modules": true,
        "**/dist": true,
        "**/out": true,
        "**/build": true,
        "**/.git": true,
        "**/.cache": true,
        "**/.tmp": true,
        "**/.DS_Store": true,
        "**/Thumbs.db": true,
        "**/*.log": true,
        "**/.vscode": true,
        "**/.vscode/settings.json": false
    }
}
```

## Padrões Glob Avançados

### Caracteres Coringa

- `*`: Qualquer caractere exceto separador de caminho
- `**`: Qualquer caractere incluindo separadores de caminho
- `?`: Qualquer caractere único
- `[...]`: Qualquer caractere listado
- `{...}`: Qualquer padrão da lista

### Exemplos Avançados

```json
{
    "files.exclude": {
        "**/*.test.js": true,              // Todos os arquivos de teste
        "**/*.spec.ts": true,              // Specs TypeScript
        "**/coverage/**": true,            // Relatórios de cobertura
        "**/*.min.js": true,               // Arquivos minificados
        "**/*.map": true,                  // Source maps
        "**/temp*": true,                  // Diretórios começando com "temp"
        "**/backup[0-9]*": true,          // Backups numerados
        "**/*.{log,tmp,temp}": true       // Múltiplas extensões
    }
}
```

## Escopos de Configuração

### 1. Nível de Workspace (Projeto)

**Arquivo**: `.vscode/settings.json`

```json
{
    "files.exclude": {
        "**/dist": true
    }
}
```

**Vantagens**:

- Aplica apenas ao projeto atual
- Pode ser versionado no Git
- Configurações específicas por projeto

### 2. Nível de Usuário (Global)

**Arquivo**: `settings.json` global do VS Code

**Caminho**:

- Windows: `%APPDATA%\\Code\\User\\settings.json`
- macOS: `~/Library/Application Support/Code/User/settings.json`
- Linux: `~/.config/Code/User/settings.json`

```json
{
    "files.exclude": {
        "**/node_modules": true,
        "**/dist": true,
        "**/build": true
    }
}
```

**Vantagens**:

- Aplica a todos os projetos
- Configurações pessoais preferidas
- Não afeta outros desenvolvedores

### 3. Nível de Workspace (Multi-projeto)

**Arquivo**: `.vscode/settings.json` no workspace

```json
{
    "files.exclude": {
        "**/node_modules": true,
        "**/dist": true
    }
}
```

## Comandos Úteis do VS Code

### Alternar Exibição de Arquivos Ocultos

1. **Command Palette**: `Ctrl+Shift+P` (ou `Cmd+Shift+P` no Mac)
2. Digitar: `Files: Toggle Exclude Files`
3. Pressionar Enter

### Mostrar Arquivos Ocultos Temporariamente

1. **Command Palette**
2. Digitar: `Files: Show Exclude Files`
3. Os arquivos ocultos aparecerão com estilo diferente

### Reconfigurar Rapidamente

1. Clique com o botão direito em um arquivo/diretório oculto
2. Selecione "Reveal Files in Explorer"
3. Ou use o comando "Add to files.exclude"

## Boas Práticas

### 1. Não Ocultar Arquivos Importantes

```json
{
    "files.exclude": {
        "**/node_modules": true,
        "**/.vscode": true,
        "**/.vscode/settings.json": false,  // Manter visível
        "**/.vscode/launch.json": false,     // Manter visível
        "**/.vscode/tasks.json": false       // Manter visível
    }
}
```

### 2. Forçar Exibição de Arquivos Ocultos

Para mostrar arquivos que são ocultos por padrão (como `.git`), use `false`:

```json
{
    "files.exclude": {
        "**/dist": true,
        "**/out": true,
        "**/node_modules": true,
        "**/.git": false  // Força exibição do diretório Git
    }
}
```

**Nota**: O diretório `.git` é oculto por padrão pelo VS Code. Para torná-lo visível, adicione `"**/.git": false`.

### 3. Usar Padrões Específicos

Evite padrões muito amplos que possam ocultar arquivos importantes:

```json
{
    // Ruim: pode ocultar arquivos importantes
    "**/.*": true,
    
    // Bom: específico e controlado
    "**/.git": true,
    "**/.cache": true,
    "**/.tmp": true
}
```

### 4. Documentar Configurações

Adicione comentários ao arquivo settings.json explicando as escolhas:

```json
{
    // Build e distribuição
    "files.exclude": {
        "**/dist": true,           // Arquivos de distribuição
        "**/out": true,            // Compilação TypeScript
        
        // Dependências
        "**/node_modules": true,   // Pacotes npm
        
        // Cache e temporários
        "**/.cache": true,         // Cache geral
        "**/.tmp": true           // Arquivos temporários
    }
}
```

### 5. Compatibilidade com .gitignore

Mantenha consistência entre `.gitignore` e `files.exclude`:

**.gitignore**:

```gitignore
node_modules/
dist/
out/
*.log
.DS_Store
```

**settings.json**:

```json
{
    "files.exclude": {
        "**/node_modules": true,
        "**/dist": true,
        "**/out": true,
        "**/*.log": true,
        "**/.DS_Store": true
    }
}
```

## Solução de Problemas

### Arquivos Não Aparecem Mesmo Ocultos

1. Verifique se o padrão está correto
2. Use `Files: Toggle Exclude Files` para mostrar arquivos ocultos
3. Verifique se há configurações conflitantes

### Padrões Não Funcionam

1. Verifique a sintaxe do padrão glob
2. Use `**/` para correspondência recursiva
3. Teste com padrões mais simples primeiro

### Configurações Não Aplicam

1. Verifique se o arquivo `settings.json` é válido JSON
2. Reinicie o VS Code
3. Verifique o escopo (workspace vs usuário)

## Exemplos por Tipo de Projeto

### React/Vue Project

```json
{
    "files.exclude": {
        "**/node_modules": true,
        "**/dist": true,
        "**/build": true,
        "**/.nuxt": true,
        "**/.next": true,
        "**/.cache": true
    }
}
```

### Python Project

```json
{
    "files.exclude": {
        "**/venv": true,
        "**/env": true,
        "**/__pycache__": true,
        "**/*.pyc": true,
        "**/.pytest_cache": true,
        "**/htmlcov": true
    }
}
```

### Java/Maven Project

```json
{
    "files.exclude": {
        "**/target": true,
        "**/build": true,
        "**/.gradle": true,
        "**/.maven": true,
        "**/*.class": true,
        "**/*.jar": true
    }
}
```

## Conclusão

O recurso `files.exclude` do VS Code é essencial para manter um workspace limpo e produtivo. Com os padrões corretos e boas práticas, você pode focar nos arquivos importantes do projeto sem ser distraído por arquivos gerados, dependências e caches.

Lembre-se de ajustar as configurações conforme as necessidades específicas do seu projeto e manter consistência com outras configurações como `.gitignore`.
