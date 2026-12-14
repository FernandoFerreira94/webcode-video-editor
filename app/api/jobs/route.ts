import { NextResponse } from 'next/server';
import { listJobs } from '../../../src/project/jobs';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ jobs: listJobs(process.cwd()) });
}
