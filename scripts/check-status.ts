import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const projectRootDirectory = process.cwd();
const statusFilePath = resolve(projectRootDirectory, 'one-off-dev/STATUS.md');

function printSeparator(): void {
	console.log('='.repeat(70));
}

function runStatusCheck(): void {
	printSeparator();
	console.log('🔍 UangKu Project Stage Validator (scripts/check-status.ts)');
	printSeparator();

	if (!existsSync(statusFilePath)) {
		console.error(`❌ STATUS.md tidak ditemukan pada path: ${statusFilePath}`);
		process.exit(1);
	}

	const statusDocumentContent = readFileSync(statusFilePath, 'utf-8');
	const requestedStageArgument = process.argv[2];
	const targetStageNumber = requestedStageArgument ? parseInt(requestedStageArgument, 10) : 2;

	console.log(`📋 Memeriksa kepatuhan hingga Stage: ${targetStageNumber}`);

	// Stage 1 Verification
	const isStageOneCompleted = statusDocumentContent.includes(
		'Stage 1: Discovery, Scope & Prisma Schema Contract — [x] SELESAI'
	);
	if (!isStageOneCompleted) {
		console.error('❌ Stage 1 belum ditandai SELESAI pada STATUS.md');
		process.exit(1);
	}
	console.log('✅ Stage 1: Discovery, Scope & Prisma Schema Contract terverifikasi SELESAI.');

	if (targetStageNumber >= 2) {
		// Stage 2 Verification
		const isStageTwoCompleted = statusDocumentContent.includes(
			'Stage 2: Scaffolding & UI/UX Prototyping — [x] SELESAI'
		);

		// Check artifact presence
		const schemaPath = resolve(projectRootDirectory, 'prisma/schema.prisma');
		const generatedDbPath = resolve(projectRootDirectory, 'src/lib/db/generated/client.js');
		const containerPath = resolve(projectRootDirectory, 'src/lib/container.ts');

		if (!existsSync(schemaPath)) {
			console.error('❌ File prisma/schema.prisma belum ditemukan.');
			process.exit(1);
		}
		console.log('✅ prisma/schema.prisma ditemukan.');

		if (!existsSync(generatedDbPath)) {
			console.error('❌ Prisma client generated files belum ditemukan di src/lib/db/generated.');
			process.exit(1);
		}
		console.log('✅ Prisma client types di src/lib/db/generated ditemukan.');

		if (!existsSync(containerPath)) {
			console.error('❌ src/lib/container.ts belum ditemukan.');
			process.exit(1);
		}

		if (!isStageTwoCompleted) {
			console.warn('⚠️ Catatan: Stage 2 pada STATUS.md belum ditandai [x] SELESAI.');
		} else {
			console.log(
				'✅ Stage 2: Scaffolding & UI/UX Prototyping terverifikasi [x] SELESAI di STATUS.md.'
			);
		}
	}

	if (targetStageNumber >= 3) {
		// Stage 3 Verification
		const isStageThreeCompleted = statusDocumentContent.includes(
			'Stage 3: Database Integration & Fullstack Wiring — [x] SELESAI'
		);

		const prismaAuthAdapterPath = resolve(
			projectRootDirectory,
			'src/lib/adapters/PrismaAuthAdapter.ts'
		);
		const prismaFinancialAdapterPath = resolve(
			projectRootDirectory,
			'src/lib/adapters/PrismaFinancialAdapter.ts'
		);
		const diskFileStorageAdapterPath = resolve(
			projectRootDirectory,
			'src/lib/adapters/DiskFileStorageAdapter.ts'
		);
		const dbTaskLifecycleAdapterPath = resolve(
			projectRootDirectory,
			'src/lib/adapters/DbTaskLifecycleAdapter.ts'
		);
		const productionAdaptersPath = resolve(projectRootDirectory, 'src/lib/adapters/production.ts');
		const hooksServerPath = resolve(projectRootDirectory, 'src/hooks.server.ts');
		const healthApiPath = resolve(projectRootDirectory, 'src/routes/api/health/+server.ts');
		const uploadsStreamingPath = resolve(
			projectRootDirectory,
			'src/routes/uploads/[...file]/+server.ts'
		);
		const seedScriptPath = resolve(projectRootDirectory, 'prisma/seed.ts');

		const requiredStageThreeArtifacts = [
			{ name: 'PrismaAuthAdapter', path: prismaAuthAdapterPath },
			{ name: 'PrismaFinancialAdapter', path: prismaFinancialAdapterPath },
			{ name: 'DiskFileStorageAdapter', path: diskFileStorageAdapterPath },
			{ name: 'DbTaskLifecycleAdapter', path: dbTaskLifecycleAdapterPath },
			{ name: 'productionAdapters bundle', path: productionAdaptersPath },
			{ name: 'src/hooks.server.ts', path: hooksServerPath },
			{ name: 'Healthcheck API (+server.ts)', path: healthApiPath },
			{ name: 'Uploads Streaming API (+server.ts)', path: uploadsStreamingPath },
			{ name: 'prisma/seed.ts', path: seedScriptPath }
		];

		for (const artifact of requiredStageThreeArtifacts) {
			if (!existsSync(artifact.path)) {
				console.error(`❌ Artefak Stage 3 belum ditemukan: ${artifact.name} (${artifact.path})`);
				process.exit(1);
			}
			console.log(`✅ Artefak Stage 3 terverifikasi: ${artifact.name}`);
		}

		// Verify 1-line swap in container.ts
		const containerContent = readFileSync(
			resolve(projectRootDirectory, 'src/lib/container.ts'),
			'utf-8'
		);
		if (!containerContent.includes('productionAdapters')) {
			console.error('❌ src/lib/container.ts belum melakukan swap ke productionAdapters.');
			process.exit(1);
		}
		console.log('✅ 1-Line Swap di src/lib/container.ts terverifikasi ke productionAdapters.');

		if (!isStageThreeCompleted) {
			console.warn(
				'⚠️ Catatan: Stage 3 pada STATUS.md belum ditandai [x] SELESAI (akan divalidasi penuh sebelum git commit).'
			);
		} else {
			console.log(
				'✅ Stage 3: Database Integration & Fullstack Wiring terverifikasi [x] SELESAI di STATUS.md.'
			);
		}
	}

	printSeparator();
	console.log(`🎉 Pemeriksaan Status Stage ${targetStageNumber} BERHASIL.`);
	printSeparator();
}

runStatusCheck();
