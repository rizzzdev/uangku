import { defineConfig } from '@prisma/config';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

function getDatabaseUrl(): string {
	if (process.env.DATABASE_URL) {
		return process.env.DATABASE_URL;
	}
	const envFilePath = resolve(process.cwd(), '.env');
	if (existsSync(envFilePath)) {
		const envFileContent = readFileSync(envFilePath, 'utf-8');
		const databaseUrlMatch = envFileContent.match(/DATABASE_URL=["']?([^"'\r\n]+)["']?/);
		if (databaseUrlMatch && databaseUrlMatch[1]) {
			return databaseUrlMatch[1];
		}
	}
	return 'postgresql://user:pass@localhost:5432/app_uangku_db';
}

export default defineConfig({
	schema: 'prisma/schema.prisma',
	datasource: {
		url: getDatabaseUrl(),
		...(process.env.SHADOW_DATABASE_URL
			? { shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL }
			: {})
	}
});
