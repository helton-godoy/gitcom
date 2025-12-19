import { exec } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { promisify } from 'util';
import * as vscode from 'vscode';

const execAsync = promisify(exec);

/**
 * Interface para credenciais Git
 */
export interface GitCredentials {
    authMethod: 'https' | 'ssh' | 'token';
    username?: string;
    password?: string;
    personalAccessToken?: string;
    sshKeyPath?: string;
}

/**
 * Handler para autenticação Git
 * Gerencia salvamento, recuperação e teste de credenciais GitHub
 */
export class GitAuthHandler {
    private context: vscode.ExtensionContext;
    private readonly CREDENTIALS_KEY = 'gitcom.git.credentials';
    private readonly ENCRYPTION_KEY = 'gitcom.encryption.key';

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    /**
     * Salva credenciais de forma segura usando VS Code Secret Storage
     */
    async saveCredentials(credentials: GitCredentials): Promise<void> {
        try {
            // Validar credenciais antes de salvar
            this.validateCredentials(credentials);

            // Criptografar credenciais sensíveis
            const encryptedCredentials = this.encryptCredentials(credentials);

            // Salvar usando Secret Storage do VS Code
            await this.context.secrets.store(
                this.CREDENTIALS_KEY,
                JSON.stringify(encryptedCredentials)
            );

            vscode.window.showInformationMessage('Git credentials saved successfully!');
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            vscode.window.showErrorMessage(`Failed to save credentials: ${errorMessage}`);
            throw error;
        }
    }

    /**
     * Recupera credenciais salvas
     */
    async getCredentials(): Promise<GitCredentials | null> {
        try {
            const encryptedData = await this.context.secrets.get(this.CREDENTIALS_KEY);

            if (!encryptedData) {
                return null;
            }

            const encryptedCredentials = JSON.parse(encryptedData);
            return this.decryptCredentials(encryptedCredentials);
        } catch (error) {
            console.error('Error retrieving credentials:', error);
            return null;
        }
    }

    /**
     * Limpa credenciais salvas
     */
    async clearCredentials(): Promise<void> {
        try {
            await this.context.secrets.delete(this.CREDENTIALS_KEY);
            vscode.window.showInformationMessage('Git credentials cleared successfully!');
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            vscode.window.showErrorMessage(`Failed to clear credentials: ${errorMessage}`);
            throw error;
        }
    }

    /**
     * Testa conexão com GitHub usando as credenciais salvas
     */
    async testConnection(): Promise<boolean> {
        try {
            const credentials = await this.getCredentials();

            if (!credentials) {
                vscode.window.showWarningMessage('No credentials configured. Please save credentials first.');
                return false;
            }

            const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;

            if (!workspaceRoot) {
                vscode.window.showErrorMessage('No workspace folder open.');
                return false;
            }

            // Obter URL do remote
            const remoteUrl = await this.getRemoteUrl(workspaceRoot);

            if (!remoteUrl) {
                vscode.window.showErrorMessage('No Git remote configured.');
                return false;
            }

            // Testar conexão baseado no método de autenticação
            let testResult = false;

            if (credentials.authMethod === 'https' && credentials.username && credentials.password) {
                testResult = await this.testHttpsConnection(remoteUrl, credentials.username, credentials.password);
            } else if (credentials.authMethod === 'ssh' && credentials.sshKeyPath) {
                testResult = await this.testSshConnection(remoteUrl, credentials.sshKeyPath);
            } else if (credentials.authMethod === 'token' && credentials.personalAccessToken) {
                testResult = await this.testTokenConnection(remoteUrl, credentials.personalAccessToken);
            }

            if (testResult) {
                vscode.window.showInformationMessage('✅ Git connection successful!');
            } else {
                vscode.window.showErrorMessage('❌ Git connection failed. Please check your credentials.');
            }

            return testResult;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            vscode.window.showErrorMessage(`Connection test failed: ${errorMessage}`);
            return false;
        }
    }

    /**
     * Configura Git com as credenciais armazenadas
     */
    async configureGitWithCredentials(): Promise<void> {
        const credentials = await this.getCredentials();

        if (!credentials) {
            return;
        }

        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;

        if (!workspaceRoot) {
            return;
        }

        try {
            const remoteUrl = await this.getRemoteUrl(workspaceRoot);

            if (!remoteUrl) {
                return;
            }

            // Parse remote URL para extrair host e path
            const { host, repoPath } = this.parseRemoteUrl(remoteUrl);

            if (credentials.authMethod === 'https' && credentials.username && credentials.password) {
                const authenticatedUrl = `https://${credentials.username}:${encodeURIComponent(credentials.password)}@${host}/${repoPath}.git`;
                await execAsync(`git remote set-url origin "${authenticatedUrl}"`, { cwd: workspaceRoot });
            } else if (credentials.authMethod === 'ssh' && credentials.sshKeyPath) {
                const sshUrl = `git@${host}:${repoPath}.git`;
                await execAsync(`git remote set-url origin "${sshUrl}"`, { cwd: workspaceRoot });
            } else if (credentials.authMethod === 'token' && credentials.personalAccessToken) {
                const tokenUrl = `https://oauth2:${credentials.personalAccessToken}@${host}/${repoPath}.git`;
                await execAsync(`git remote set-url origin "${tokenUrl}"`, { cwd: workspaceRoot });
            }
        } catch (error) {
            console.error('Error configuring Git with credentials:', error);
        }
    }

    /**
     * Gera uma nova chave SSH
     */
    generateSSHKey(): void {
        const sshDir = path.join(os.homedir(), '.ssh');
        const keyPath = path.join(sshDir, 'id_gitcom');

        vscode.window.showInputBox({
            prompt: 'Enter your email for SSH key',
            placeHolder: 'your.email@example.com'
        }).then(async (email) => {
            if (!email) {
                return;
            }

            try {
                // Criar diretório .ssh se não existir
                if (!fs.existsSync(sshDir)) {
                    fs.mkdirSync(sshDir, { mode: 0o700 });
                }

                // Gerar chave SSH
                await execAsync(`ssh-keygen -t ed25519 -C "${email}" -f "${keyPath}" -N ""`);

                // Ler chave pública
                const publicKey = fs.readFileSync(`${keyPath}.pub`, 'utf8');

                // Mostrar chave pública ao usuário
                const action = await vscode.window.showInformationMessage(
                    `SSH key generated successfully at ${keyPath}`,
                    'Copy Public Key',
                    'Open GitHub SSH Settings'
                );

                if (action === 'Copy Public Key') {
                    await vscode.env.clipboard.writeText(publicKey);
                    vscode.window.showInformationMessage('Public key copied to clipboard!');
                } else if (action === 'Open GitHub SSH Settings') {
                    vscode.env.openExternal(vscode.Uri.parse('https://github.com/settings/keys'));
                }
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                vscode.window.showErrorMessage(`Failed to generate SSH key: ${errorMessage}`);
            }
        });
    }

    /**
     * Abre página do GitHub para criar Personal Access Token
     */
    createGitHubToken(): void {
        vscode.env.openExternal(
            vscode.Uri.parse('https://github.com/settings/tokens/new?scopes=repo&description=GitCom%20Extension')
        );
        vscode.window.showInformationMessage(
            'Opening GitHub to create a Personal Access Token. Make sure to select "repo" scope.'
        );
    }

    // ========================================
    // Métodos Privados
    // ========================================

    /**
     * Valida credenciais antes de salvar
     */
    private validateCredentials(credentials: GitCredentials): void {
        if (!credentials.authMethod) {
            throw new Error('Authentication method is required');
        }

        if (credentials.authMethod === 'https') {
            if (!credentials.username || !credentials.password) {
                throw new Error('Username and password are required for HTTPS authentication');
            }
        } else if (credentials.authMethod === 'ssh') {
            if (!credentials.sshKeyPath) {
                throw new Error('SSH key path is required for SSH authentication');
            }
            if (!fs.existsSync(credentials.sshKeyPath)) {
                throw new Error('SSH key file does not exist');
            }
        } else if (credentials.authMethod === 'token') {
            if (!credentials.personalAccessToken) {
                throw new Error('Personal access token is required for token authentication');
            }
        }
    }

    /**
     * Criptografa credenciais sensíveis
     */
    private encryptCredentials(credentials: GitCredentials): any {
        const encryptionKey = this.getOrCreateEncryptionKey();
        const result: any = { authMethod: credentials.authMethod };

        if (credentials.password) {
            result.password = this.encrypt(credentials.password, encryptionKey);
        }
        if (credentials.personalAccessToken) {
            result.personalAccessToken = this.encrypt(credentials.personalAccessToken, encryptionKey);
        }
        if (credentials.username) {
            result.username = credentials.username; // Username não é sensível
        }
        if (credentials.sshKeyPath) {
            result.sshKeyPath = credentials.sshKeyPath; // Path não é sensível
        }

        return result;
    }

    /**
     * Descriptografa credenciais
     */
    private decryptCredentials(encryptedCredentials: any): GitCredentials {
        const encryptionKey = this.getOrCreateEncryptionKey();
        const result: GitCredentials = { authMethod: encryptedCredentials.authMethod };

        if (encryptedCredentials.password) {
            result.password = this.decrypt(encryptedCredentials.password, encryptionKey);
        }
        if (encryptedCredentials.personalAccessToken) {
            result.personalAccessToken = this.decrypt(encryptedCredentials.personalAccessToken, encryptionKey);
        }
        if (encryptedCredentials.username) {
            result.username = encryptedCredentials.username;
        }
        if (encryptedCredentials.sshKeyPath) {
            result.sshKeyPath = encryptedCredentials.sshKeyPath;
        }

        return result;
    }

    /**
     * Obtém ou cria chave de criptografia
     */
    private getOrCreateEncryptionKey(): string {
        let key = this.context.globalState.get<string>(this.ENCRYPTION_KEY);

        if (!key) {
            key = crypto.randomBytes(32).toString('hex');
            this.context.globalState.update(this.ENCRYPTION_KEY, key);
        }

        return key;
    }

    /**
     * Criptografa texto usando AES-256-CBC
     */
    private encrypt(text: string, key: string): string {
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv);
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        return iv.toString('hex') + ':' + encrypted;
    }

    /**
     * Descriptografa texto usando AES-256-CBC
     */
    private decrypt(encryptedText: string, key: string): string {
        const parts = encryptedText.split(':');
        const iv = Buffer.from(parts[0], 'hex');
        const encrypted = parts[1];
        const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv);
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    }

    /**
     * Obtém URL do remote origin
     */
    private async getRemoteUrl(workspaceRoot: string): Promise<string | null> {
        try {
            const { stdout } = await execAsync('git remote get-url origin', { cwd: workspaceRoot });
            return stdout.trim();
        } catch (error) {
            return null;
        }
    }

    /**
     * Parse remote URL para extrair host e repository path
     */
    private parseRemoteUrl(url: string): { host: string; repoPath: string } {
        // Parse SSH URL (git@github.com:user/repo.git)
        const sshMatch = url.match(/git@([^:]+):(.+)\.git/);
        if (sshMatch) {
            return { host: sshMatch[1], repoPath: sshMatch[2] };
        }

        // Parse HTTPS URL (https://github.com/user/repo.git)
        const httpsMatch = url.match(/https?:\/\/(?:[^@]+@)?([^\/]+)\/(.+)\.git/);
        if (httpsMatch) {
            return { host: httpsMatch[1], repoPath: httpsMatch[2] };
        }

        // Fallback
        return { host: 'github.com', repoPath: '' };
    }

    /**
     * Testa conexão HTTPS
     */
    private async testHttpsConnection(remoteUrl: string, username: string, password: string): Promise<boolean> {
        try {
            const { host, repoPath } = this.parseRemoteUrl(remoteUrl);
            const testUrl = `https://${username}:${encodeURIComponent(password)}@${host}/${repoPath}.git`;

            const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
            if (!workspaceRoot) return false;

            await execAsync(`git ls-remote "${testUrl}" HEAD`, { cwd: workspaceRoot });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Testa conexão SSH
     */
    private async testSshConnection(remoteUrl: string, sshKeyPath: string): Promise<boolean> {
        try {
            const { host, repoPath } = this.parseRemoteUrl(remoteUrl);
            const testUrl = `git@${host}:${repoPath}.git`;

            const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
            if (!workspaceRoot) return false;

            await execAsync(`GIT_SSH_COMMAND="ssh -i ${sshKeyPath}" git ls-remote "${testUrl}" HEAD`, {
                cwd: workspaceRoot
            });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Testa conexão com Personal Access Token
     */
    private async testTokenConnection(remoteUrl: string, token: string): Promise<boolean> {
        try {
            const { host, repoPath } = this.parseRemoteUrl(remoteUrl);
            const testUrl = `https://oauth2:${token}@${host}/${repoPath}.git`;

            const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
            if (!workspaceRoot) return false;

            await execAsync(`git ls-remote "${testUrl}" HEAD`, { cwd: workspaceRoot });
            return true;
        } catch (error) {
            return false;
        }
    }
}
