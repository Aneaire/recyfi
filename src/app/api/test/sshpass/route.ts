import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function GET(request: NextRequest) {
  try {
    // Test if sshpass is available
    const { stdout: sshpassVersion } = await execAsync('sshpass -V 2>&1');
    
    // Test basic sshpass command
    const testCommand = 'sshpass -p "ken" ssh -o StrictHostKeyChecking=no -o ConnectTimeout=10 admin@10.56.13.214 "/system resource print"';
    const { stdout, stderr } = await execAsync(testCommand);
    
    return NextResponse.json({
      success: true,
      data: {
        sshpassAvailable: !!sshpassVersion,
        sshpassVersion: sshpassVersion.trim(),
        connectionTest: {
          stdout: stdout.substring(0, 200) + '...',
          stderr: stderr.substring(0, 200),
          hasOutput: stdout.length > 0,
          hasError: stderr.length > 0
        }
      }
    });
    
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message,
      details: error.stderr || error.stdout
    });
  }
}