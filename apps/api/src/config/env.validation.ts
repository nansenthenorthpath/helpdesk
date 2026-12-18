import { plainToInstance } from 'class-transformer';
import {
  Min,
  Max,
  IsString,
  Length,
  validateSync,
  IsInt,
} from 'class-validator';

class EnvironmentVariables {
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number;

  @IsString()
  DATABASE_URL: string;

  @IsString()
  @Length(32, 256)
  JWT_SECRET: string;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    
    const lines = errors.map((e) => {
      const messages = Object.values(e.constraints ?? {}).join('; ');
      return `  - ${e.property}: ${messages}`;
    });
    throw new Error(`Environment validation failed:\n${lines.join('\n')}`);
  }
  return validatedConfig;
}
