#!/bin/bash

# Script de automação de compilação para extensão VS Code
# GitCom - AI Commit Assistant

set -e  # Encerra o script em caso de erro

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para imprimir mensagens coloridas
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Diretórios
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIST_DIR="$PROJECT_ROOT/dist"
BUILD_DIR="$PROJECT_ROOT/out"

print_status "Iniciando processo de compilação da extensão GitCom..."

# 1. Limpar cache e compilações anteriores
print_status "Limpando cache e compilações anteriores..."

# Remover diretório de compilação anterior
if [ -d "$BUILD_DIR" ]; then
    print_status "Removendo diretório de compilação anterior: $BUILD_DIR"
    rm -rf "$BUILD_DIR"
fi

# Limpar cache do npm
print_status "Limpando cache do npm..."
npm cache clean --force > /dev/null 2>&1 || true

# Limpar node_modules (opcional, descomentar se necessário)
# print_warning "Removendo node_modules (comentado por padrão)..."
# rm -rf "$PROJECT_ROOT/node_modules"

# 2. Instalar dependências
print_status "Instalando dependências..."
if npm install; then
    print_success "Dependências instaladas com sucesso"
else
    print_error "Falha ao instalar dependências"
    exit 1
fi

# 3. Compilar o projeto TypeScript
print_status "Compilando projeto TypeScript..."
if npm run build; then
    print_success "Compilação TypeScript concluída com sucesso"
else
    print_error "Falha na compilação TypeScript"
    exit 1
fi

# 4. Verificar se diretório dist existe
if [ ! -d "$DIST_DIR" ]; then
    print_status "Criando diretório dist: $DIST_DIR"
    mkdir -p "$DIST_DIR"
fi

# 5. Empacotar extensão em formato .vsix
print_status "Empacotando extensão em formato .vsix..."

# Obter versão do package.json
VERSION=$(node -p "require('./package.json').version" 2>/dev/null || echo "unknown")
EXTENSION_NAME="smart-gitcom"
VSIX_FILE="$EXTENSION_NAME-$VERSION.vsix"

if npx vsce package --out "$DIST_DIR/$VSIX_FILE"; then
    print_success "Extensão empacotada com sucesso: $VSIX_FILE"
    
    # Mover para diretório dist se o arquivo foi criado no projeto root
    if [ -f "$PROJECT_ROOT/$VSIX_FILE" ]; then
        mv "$PROJECT_ROOT/$VSIX_FILE" "$DIST_DIR/"
        print_status "Arquivo .vsix movido para diretório dist"
    fi
    
    # Exibir informações do arquivo gerado
    if [ -f "$DIST_DIR/$VSIX_FILE" ]; then
        FILE_SIZE=$(du -h "$DIST_DIR/$VSIX_FILE" | cut -f1)
        print_success "Arquivo final: $DIST_DIR/$VSIX_FILE ($FILE_SIZE)"
        
        # Listar arquivos no diretório dist
        print_status "Arquivos em $DIST_DIR:"
        ls -la "$DIST_DIR/"
    else
        print_error "Arquivo .vsix não encontrado após empacotamento"
        exit 1
    fi
else
    print_error "Falha ao empacotar extensão"
    exit 1
fi

# 6. Limpar arquivos .vsix temporários do projeto root
print_status "Limpando arquivos temporários..."
find "$PROJECT_ROOT" -maxdepth 1 -name "*.vsix" -delete 2>/dev/null || true

print_success "Processo de compilação concluído com sucesso!"
echo
print_status "Resumo:"
echo "  - Versão: $VERSION"
echo "  - Arquivo: $DIST_DIR/$VSIX_FILE"
echo "  - Para instalar: code --install-extension $DIST_DIR/$VSIX_FILE"
echo
