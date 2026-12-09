import { classifyRequest } from '@/features/scanner/server/classify-request';

export function POST(request: Request) {
  return classifyRequest(request);
}
