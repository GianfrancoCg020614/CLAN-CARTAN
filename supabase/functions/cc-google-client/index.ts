import { publicClient } from './handler.mjs';

const project = Deno.env.get('SUPABASE_URL')!;
Deno.serve((request: Request) => publicClient(request, project));
