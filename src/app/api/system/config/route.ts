import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, configuration } from '@/lib/db';
import { eq } from 'drizzle-orm';

const configUpdateSchema = z.object({
  sessionDuration: z.number().int().positive().max(3600).optional(),
  idleTimeout: z.number().int().positive().max(1800).optional(),
  maxConcurrentUsers: z.number().int().positive().max(1000).optional(),
  maintenanceMode: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    // In a real implementation, you'd add authentication here
    // For now, we'll assume admin access based on IP or token
    
    const body = await request.json();
    const validatedData = configUpdateSchema.parse(body);
    
    const updatedFields = [];
    const previousConfig: Record<string, any> = {};
    const newConfig: Record<string, any> = {};

    // Update each configuration value
    for (const [key, value] of Object.entries(validatedData)) {
      if (value !== undefined) {
        // Get current value
        const currentConfig = await db
          .select()
          .from(configuration)
          .where(eq(configuration.key, key))
          .limit(1);

        // Store previous value
        if (currentConfig.length > 0) {
          previousConfig[key] = currentConfig[0].value;
        } else {
          previousConfig[key] = null;
        }

        // Update or insert configuration
        if (currentConfig.length > 0) {
          await db
            .update(configuration)
            .set({
              value: value.toString(),
              updatedAt: new Date().toISOString(),
            })
            .where(eq(configuration.key, key));
        } else {
          await db.insert(configuration).values({
            key,
            value: value.toString(),
            description: getConfigDescription(key),
          });
        }

        newConfig[key] = value;
        updatedFields.push(key);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        updatedFields,
        previousConfig,
        newConfig,
      },
      message: 'Configuration updated successfully',
    });

  } catch (error) {
    console.error('Configuration update error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        success: false,
        error: 'Invalid configuration values',
        code: 'INVALID_CONFIG',
        details: error.issues,
      }, { status: 400 });
    }

    return NextResponse.json({
      success: false,
      error: 'Failed to update configuration',
      code: 'CONFIG_UPDATE_FAILED',
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const allConfig = await db.select().from(configuration);
    
    const configObject = allConfig.reduce((acc, item) => {
      // Convert string values back to appropriate types
      let value: any = item.value;
      if (item.key === 'sessionDuration' || item.key === 'idleTimeout' || item.key === 'maxConcurrentUsers') {
        value = parseInt(value);
      } else if (item.key === 'maintenanceMode') {
        value = value === 'true';
      }
      
      acc[item.key] = value;
      return acc;
    }, {} as Record<string, any>);

    return NextResponse.json({
      success: true,
      data: configObject,
      message: 'Configuration retrieved successfully',
    });

  } catch (error) {
    console.error('Configuration retrieval error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to retrieve configuration',
      code: 'CONFIG_RETRIEVAL_FAILED',
    }, { status: 500 });
  }
}

function getConfigDescription(key: string): string {
  const descriptions: Record<string, string> = {
    sessionDuration: 'Duration of WiFi session in seconds',
    idleTimeout: 'Idle timeout before session ends in seconds',
    maxConcurrentUsers: 'Maximum number of concurrent users',
    maintenanceMode: 'Enable/disable maintenance mode',
  };
  
  return descriptions[key] || 'Configuration parameter';
}