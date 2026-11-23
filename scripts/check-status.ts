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
  const isStageOneCompleted = statusDocumentContent.includes('Stage 1: Discovery, Scope & Prisma Schema Contract — [x] SELESAI');
  if (!isStageOneCompleted) {
    console.error('❌ Stage 1 belum ditandai SELESAI pada STATUS.md');
    process.exit(1);
  }
  console.log('✅ Stage 1: Discovery, Scope & Prisma Schema Contract terverifikasi SELESAI.');

  if (targetStageNumber >= 2) {
    // Stage 2 Verification
    const isStageTwoCompleted = statusDocumentContent.includes('Stage 2: Scaffolding & UI/UX Prototyping — [x] SELESAI');
    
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

    if (!isStageTwoCompleted) {
      console.warn('⚠️ Catatan: Stage 2 pada STATUS.md belum ditandai [x] SELESAI (akan divalidasi penuh sebelum git commit).');
    } else {
      console.log('✅ Stage 2: Scaffolding & UI/UX Prototyping terverifikasi [x] SELESAI di STATUS.md.');
    }
  }

  printSeparator();
  console.log(`🎉 Pemeriksaan Status Stage ${targetStageNumber} BERHASIL.`);
  printSeparator();
}

runStatusCheck();
