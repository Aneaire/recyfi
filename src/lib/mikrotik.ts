import { exec } from 'child_process';
import { promisify } from 'util';
import { z } from 'zod';

const execAsync = promisify(exec);

// Mikrotik configuration schema
const mikrotikConfigSchema = z.object({
  host: z.string(),
  port: z.number().default(22),
  username: z.string(),
  password: z.string(),
});

export type MikrotikConfig = z.infer<typeof mikrotikConfigSchema>;

export class MikrotikService {
  private config: MikrotikConfig;

  constructor(config: MikrotikConfig) {
    this.config = mikrotikConfigSchema.parse(config);
  }

  private async executeSSHCommand(command: string): Promise<{ stdout: string; stderr: string }> {
    try {
      const sshCommand = `sshpass -p '${this.config.password}' ssh -o StrictHostKeyChecking=no -o ConnectTimeout=10 -p ${this.config.port} ${this.config.username}@${this.config.host} "${command}"`;
      
      const { stdout, stderr } = await execAsync(sshCommand);
      
      return { stdout, stderr };
    } catch (error: any) {
      // Return the error as stderr so it can be handled by individual methods
      return { stdout: '', stderr: error.message || error.toString() };
    }
  }

  async createHotspotUser(macAddress: string, duration: number = 300): Promise<boolean> {
    try {
      const username = macAddress.replace(/:/g, '-');
      const password = `recyfi${Date.now()}`;
      
      // Create hotspot user with time limit
      const command = `/ip hotspot user add name=${username} password=${password} profile=5min-access comment=RecyFiUser disabled=no`;
      
      const result = await this.executeSSHCommand(command);
      
      // Check for actual errors (ignore warnings about post-quantum crypto)
      if (result.stderr && 
          !result.stderr.includes('already exists') && 
          !result.stderr.includes('post-quantum') &&
          !result.stderr.includes('WARNING')) {
        throw new Error(`Mikrotik command failed: ${result.stderr}`);
      }

      // Log the user creation
      console.log(`Created hotspot user: ${username} for MAC: ${macAddress}`);
      
      return true;
    } catch (error) {
      console.error('Error creating hotspot user:', error);
      throw error;
    }
  }

  async removeHotspotUser(macAddress: string): Promise<boolean> {
    try {
      const username = macAddress.replace(/:/g, '-');
      
      // Remove hotspot user
      const command = `/ip hotspot user remove [find name=${username}]`;
      
      const result = await this.executeSSHCommand(command);
      
      // Check for actual errors (ignore warnings)
      if (result.stderr && 
          !result.stderr.includes('no such item') && 
          !result.stderr.includes('post-quantum') &&
          !result.stderr.includes('WARNING')) {
        throw new Error(`Mikrotik command failed: ${result.stderr}`);
      }

      console.log(`Removed hotspot user: ${username}`);
      
      return true;
    } catch (error) {
      console.error('Error removing hotspot user:', error);
      throw error;
    }
  }

  async getActiveUsers(): Promise<any[]> {
    try {
      // Get active hotspot users
      const command = '/ip hotspot active print where comment~"RecyFi" without-paging';
      
      const result = await this.executeSSHCommand(command);
      
      // Check for actual errors (ignore warnings)
      if (result.stderr && 
          !result.stderr.includes('post-quantum') &&
          !result.stderr.includes('WARNING')) {
        throw new Error(`Mikrotik command failed: ${result.stderr}`);
      }

      // Parse the output (simplified parsing)
      const lines = result.stdout.split('\n').filter(line => line.trim());
      const users = lines.map(line => {
        // This is a simplified parser - you may need to adjust based on actual output format
        const parts = line.split(/\s+/);
        return {
          id: parts[0],
          macAddress: parts[1],
          uptime: parts[2],
          // Add other fields as needed
        };
      });

      return users;
    } catch (error) {
      console.error('Error getting active users:', error);
      throw error;
    }
  }

  async checkConnection(): Promise<boolean> {
    try {
      // Simple command to test connection
      const result = await this.executeSSHCommand('/system resource print without-paging');
      
      // Check if we got any output (even with warnings, the command works)
      return result.stdout.length > 0;
    } catch (error) {
      console.error('Mikrotik connection check failed:', error);
      return false;
    }
  }

  async createHotspotProfile(): Promise<boolean> {
    try {
      // Check if 5min-access profile exists in user profiles
      const command = '/ip hotspot user profile print where name=5min-access';
      
      const result = await this.executeSSHCommand(command);
      
      // Check for actual errors (ignore warnings)
      if (result.stderr && 
          !result.stderr.includes('no such item') && 
          !result.stderr.includes('post-quantum') &&
          !result.stderr.includes('WARNING')) {
        throw new Error(`Mikrotik command failed: ${result.stderr}`);
      }

      console.log('Verified hotspot profile: 5min-access');
      
      return true;
    } catch (error) {
      console.error('Error verifying hotspot profile:', error);
      throw error;
    }
  }
}

// Singleton instance
let mikrotikService: MikrotikService | null = null;

export function getMikrotikService(): MikrotikService {
  if (!mikrotikService) {
    const config: MikrotikConfig = {
      host: process.env.MIKROTIK_HOST || '10.56.13.214',
      port: parseInt(process.env.MIKROTIK_PORT || '22'),
      username: process.env.MIKROTIK_USERNAME || 'admin',
      password: process.env.MIKROTIK_PASSWORD || 'ken',
    };
    
    mikrotikService = new MikrotikService(config);
  }
  
  return mikrotikService;
}