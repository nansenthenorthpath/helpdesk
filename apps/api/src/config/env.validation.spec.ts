import 'reflect-metadata';
import { validateEnv } from './env.validation.js';

const valid = {
  PORT: '3000',
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('accepts a valid environment and converts PORT to a number', () => {
    expect(validateEnv(valid).PORT).toBe(3000);
  });

  it.each([
    ['PORT', 'abc'],
    ['PORT', '70000'],
    ['JWT_SECRET', 'short'],
    ['DATABASE_URL', undefined],
  ])('rejects %s=%s and names the variable', (key, value) => {
    expect(() => validateEnv({ ...valid, [key]: value })).toThrow(new RegExp(`- ${key}:`));
  });
});
